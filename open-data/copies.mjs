// Proves that every file here is the same as in the benchmark repo it was copied from.
//   node open-data/copies.mjs                    checks this folder against COPIES.json
//   node open-data/copies.mjs <benchmark repo>   also compares byte by byte with that repo, at the commit in COPIES.json
//   node open-data/copies.mjs <benchmark repo> --write   makes COPIES.json again from its latest commit
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url)), list = join(here, "COPIES.json");
const [repo, write] = process.argv.slice(2);
const PARTS = ["data", "results", "check", "docs", "scripts", "engine", "package.json", "package-lock.json", ".gitignore"];
const OURS = ["README.md", "LICENSE-CODE.txt", "LICENSE-DATA.txt", "copies.mjs", "COPIES.json"];
// The only change made on purpose. The original line was written before a licence was picked.
const CHANGED = {
  "docs/DATASET.md": [
    "**Licence:** not chosen yet. The repo is private until Vedhanth decides.",
    "**Licence:** code MIT, data and results CC BY 4.0. See `README.md`.",
  ],
};
const sha = (b) => createHash("sha256").update(b).digest("hex");
const git = (...a) => execFileSync("git", ["-C", repo, ...a], { maxBuffer: 1 << 28 });

/** Our copy, with the change on purpose turned back, so it can be compared with the original. */
function asOriginal(file) {
  const bytes = readFileSync(join(here, file)), swap = CHANGED[file];
  if (!swap) return bytes;
  const text = bytes.toString("utf8");
  if (text.split(swap[1]).length !== 2) throw new Error(`${file}: the new licence line should be there exactly once`);
  return Buffer.from(text.replace(swap[1], () => swap[0]));
}

if (repo && write === "--write") {
  const commit = git("rev-parse", "HEAD").toString().trim();
  const files = git("ls-tree", "-r", "-z", "--name-only", commit, "--", ...PARTS).toString().split("\0").filter(Boolean);
  writeFileSync(list, JSON.stringify({ commit, files: Object.fromEntries(files.map((f) => [f, sha(git("show", `${commit}:${f}`))])) }, null, 1) + "\n");
}

const { commit, files } = JSON.parse(readFileSync(list, "utf8")), bad = [];
for (const [file, want] of Object.entries(files)) {
  try {
    const mine = asOriginal(file);
    if (sha(mine) !== want) bad.push(`different: ${file}`);
    if (repo && !mine.equals(git("show", `${commit}:${file}`))) bad.push(`not equal to the original: ${file}`);
  } catch (e) { bad.push(`${file}: ${e.message}`); }
}
// Nothing extra may sit here unnoticed. Folders the scripts make while running are skipped.
const made = /(^|\/)(node_modules|__pycache__|\.venv|\.DS_Store)(\/|$)|^results\/parts\/|^check\/match\.so$/;
for (const e of readdirSync(here, { recursive: true, withFileTypes: true })) {
  const file = join(e.parentPath, e.name).slice(here.length + 1);
  if (e.isFile() && !made.test(file) && !files[file] && !OURS.includes(file)) bad.push(`not in the original: ${file}`);
}
console.log(bad.length ? bad.join("\n") : `${Object.keys(files).length} files are the same as benchmark commit ${commit.slice(0, 7)}${repo ? ", byte by byte" : " (by SHA-256)"}. ${Object.keys(CHANGED).length} line changed on purpose: the licence in docs/DATASET.md.`);
process.exit(bad.length ? 1 : 0);
