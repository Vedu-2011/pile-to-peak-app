import { execFileSync } from "node:child_process";
import { linkSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, test } from "vitest";

const PAGE = `<html><head><meta charSet="utf-8"/><script src="/a.js"></script></head><body><script>hello()</script></body></html>`;
const RULE = `<meta charSet="utf-8"/><meta http-equiv="Content-Security-Policy" content="script-src 'self' 'sha256-`;

/** Runs the script on a made-up build. Returns a reader for its pages. */
function lock(files: string[], links: [from: string, to: string][] = []) {
  const dir = mkdtempSync(join(tmpdir(), "lock-"));
  for (const f of files) { mkdirSync(join(dir, f, ".."), { recursive: true }); writeFileSync(join(dir, f), PAGE); }
  for (const [from, to] of links) { mkdirSync(join(dir, to, ".."), { recursive: true }); linkSync(join(dir, from), join(dir, to)); }
  execFileSync(process.execPath, [resolve("scripts/lock-scripts.mjs")], { cwd: dir, stdio: "pipe" });
  return (f: string) => readFileSync(join(dir, f), "utf8");
}

test("every page is locked, and so is the copy Vercel makes during the build", () => {
  const files = ["out/index.html", "out/maths/index.html", ".next/output/static/index.html", ".next/output/static/maths/index.html"], read = lock(files);
  for (const f of files) expect(read(f), f).toContain(RULE);
});

test("a copy that is only a link to the same file is locked once", () => {
  const read = lock(["out/index.html"], [["out/index.html", ".next/output/static/index.html"]]);
  expect(read(".next/output/static/index.html").split("http-equiv").length).toBe(2);
});

test("a build without that copy still works", () => {
  expect(lock(["out/index.html"])("out/index.html")).toContain(RULE);
});

test("a copy with a page missing stops the build", () => {
  expect(() => lock(["out/index.html", "out/maths/index.html", ".next/output/static/index.html"])).toThrow(/has 1 pages/);
});

test("the headers in vercel.json cover every address", () => {
  const { headers } = JSON.parse(readFileSync("vercel.json", "utf8"));
  expect(headers.map((h: { source: string }) => h.source)).toEqual(["/(.*)"]);
});
