import { readdirSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const SITE = "https://pile-to-peak.vercel.app";
/** Every page in app/, so a new one cannot be forgotten here. The "not found" page is not a page.tsx. */
const PAGES = readdirSync("app", { recursive: true, encoding: "utf8" }).filter((f) => /(^|\/)page\.tsx$/.test(f)).map((f) => `/${f.replace(/page\.tsx$/, "")}`).sort();

for (const path of PAGES) test(`${path} names its one full address, and has a title, a description and a share card`, async ({ page, request }) => {
  const html = await (await request.get(path)).text();
  expect(html.match(/<link rel="canonical"/g)).toHaveLength(1);
  // The address stays clean when a pile is in it.
  await page.goto(`${path}?span=16&b=A96_B80`);
  const canonical = page.locator('link[rel="canonical"]');
  await expect(canonical).toHaveCount(1);
  expect(await canonical.getAttribute("href")).toBe(SITE + path);
  expect(await page.title()).toContain("Pile to Peak");
  for (const tag of ['name="description"', 'property="og:title"', 'property="og:description"', 'property="og:type"', 'property="og:image"']) {
    await expect(page.locator(`meta[${tag}]`), tag).toHaveCount(1);
    expect(await page.locator(`meta[${tag}]`).getAttribute("content"), tag).toBeTruthy();
  }
});

test("a page that does not exist gives no address and asks not to be listed", async ({ page }) => {
  expect((await page.goto("/no-such-page/"))!.status()).toBe(404);
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
});

test("robots.txt names the sitemap and lists no paths to hide", async ({ request }) => {
  const res = await request.get("/robots.txt"), text = await res.text();
  expect(res.status()).toBe(200);
  expect(text).toContain(`Sitemap: ${SITE}/sitemap.xml`);
  expect(text).not.toMatch(/disallow/i);
});

test("the sitemap lists every public page and nothing else", async ({ request }) => {
  const res = await request.get("/sitemap.xml");
  expect(res.status()).toBe(200);
  const listed = [...(await res.text()).matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]!);
  expect([...listed].sort()).toEqual(PAGES.map((p) => SITE + p));
  for (const url of listed) expect((await request.get(new URL(url).pathname, { maxRedirects: 0 })).status(), url).toBe(200);
});

test("no link inside the site is broken", async ({ page, request, baseURL }) => {
  const links = new Set<string>();
  for (const path of [...PAGES, "/no-such-page/"]) {
    await page.goto(path);
    for (const a of await page.locator("a[href]").evaluateAll((all) => all.map((x) => (x as HTMLAnchorElement).href))) if (new URL(a).origin === new URL(baseURL!).origin && new URL(a).pathname !== "/no-such-page/") links.add(a);
  }
  expect(links.size).toBeGreaterThanOrEqual(PAGES.length);
  for (const link of links) {
    expect((await request.get(link, { maxRedirects: 0 })).status(), link).toBe(200);
    const { hash } = new URL(link);
    if (hash) { await page.goto(link); await expect(page.locator(hash), link).toHaveCount(1); }
  }
});

test("the page for a wrong address has no axe problems", async ({ page }) => {
  await page.goto("/no-such-page/");
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
});
