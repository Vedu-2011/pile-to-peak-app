import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("open-data/ holds the benchmark's own files, and the results page reads the same summary", () => {
  expect(execFileSync("node", ["open-data/copies.mjs"]).toString()).toContain("files are the same as benchmark commit");
  expect(readFileSync("data/impact.json", "utf8")).toBe(readFileSync("open-data/impact/results.json", "utf8"));
  expect(readFileSync("data/summary.json", "utf8")).toBe(readFileSync("open-data/results/summary.json", "utf8"));
});
