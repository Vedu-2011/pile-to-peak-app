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
const PARTS = ["data", "results", "check", "docs", "scripts", "engine", "second-solver", "package.json", "package-lock.json", ".gitignore"];
const OURS = ["README.md", "LICENSE-CODE.txt", "LICENSE-DATA.txt", "copies.mjs", "COPIES.json"];
// The only changes made on purpose: the licence line, written before a licence was picked, and two dated notes: one under the test plan,
// one in the PyNite and anaStruct check.
const CHANGED = {
  "docs/DATASET.md": [
    "**Licence:** not chosen yet. The repo is private until Vedhanth decides.",
    "**Licence:** code MIT, data and results CC BY 4.0. See `README.md`.",
  ],
  "docs/PREREG.md": [
    "- Dec 23, 2026, after the main run: one side check added, `scripts/slope.py`. It counts the ten-board piles again with every roof at the normal plan's 5-in-12 slope. The plan, the methods and the main numbers did not change.",
    "- Dec 23, 2026, after the main run: one side check added, `scripts/slope.py`. It counts the ten-board piles again with every roof at the normal plan's 5-in-12 slope. The plan, the methods and the main numbers did not change.\n\n## Note, added Dec 23, 2026\nThis is a note about the files. The plan above is not changed.\n- `AUTOPLAN.md`, named under \"What I already knew\", is a private planning note. It is not in the public copy.\n- This plan and the full results reached the public copy together, in one commit. The averages were already on the results page by then. So the public history can't show that the plan came first. Its dates come from my private benchmark repo, where the plan was saved on Dec 23, 2026 at 4:10 AM PT and the results at 4:25 AM PT.",
  ],
  "second-solver/README.md": [
    "2. **A piece that carries nothing gets a random \"Closest limit\" on the printed page.** To repeat: print a plain king post. The middle post says \"pulling\" or \"pushing or bowing\" at 0%, from rounding dust. \"Pushing\" shows in 17 of the 78 cases.",
    "2. **A piece that carries nothing gets a random \"Closest limit\" on the printed page.** To repeat: print a plain king post. The middle post says \"pulling\" or \"pushing or bowing\" at 0%, from rounding dust. \"Pushing\" shows in 17 of the 78 cases.\n\n**Note, added later on Dec 23, 2026:** both gaps are fixed in the app code in this repo. `8½` is read as 8 1/2 ft, and a piece that carries nothing says \"none\". The files here were made before that, from commit 852708e, so `edges.json` still shows the old answers for `8½` and for `8 ft, 3 in`, which the app now asks about: one board or two?",
  ],
};
const sha = (b) => createHash("sha256").update(b).digest("hex");
const git = (...a) => execFileSync("git", ["-C", repo, ...a], { maxBuffer: 1 << 28 });

/** Our copy, with the change on purpose turned back, so it can be compared with the original. */
function asOriginal(file) {
  const bytes = readFileSync(join(here, file)), swap = CHANGED[file];
  if (!swap) return bytes;
  const text = bytes.toString("utf8");
  if (text.split(swap[1]).length !== 2) throw new Error(`${file}: the text changed on purpose should be there exactly once`);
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
// impact/ is a later study made in this repo, so it has no original to compare with.
const made = /^impact\/|(^|\/)(node_modules|__pycache__|\.venv|\.DS_Store)(\/|$)|^results\/parts\/|^check\/match\.so$|^second-solver\/(parts\/|app-lib\.mjs$)/;
for (const e of readdirSync(here, { recursive: true, withFileTypes: true })) {
  const file = join(e.parentPath, e.name).slice(here.length + 1);
  if (e.isFile() && !made.test(file) && !files[file] && !OURS.includes(file)) bad.push(`not in the original: ${file}`);
}
console.log(bad.length ? bad.join("\n") : `${Object.keys(files).length} files are the same as benchmark commit ${commit.slice(0, 7)}${repo ? ", byte by byte" : " (by SHA-256)"}. ${Object.keys(CHANGED).length} changes made on purpose: the licence line in docs/DATASET.md and the dated notes in docs/PREREG.md and second-solver/README.md.`);
process.exit(bad.length ? 1 : 0);
