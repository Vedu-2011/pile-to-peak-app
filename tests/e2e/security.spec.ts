import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

const PAGES = ["/", "/results/", "/maths/", "/privacy/", "/no-such-page/"];
const PILE = "/?span=16&b=A96_B80";

/** Everything the browser complains about. A page that does not exist is allowed to say so. */
function complaints(page: Page) {
  const out: string[] = [];
  page.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/status of 404/.test(m.text())) out.push(m.text()); });
  page.on("pageerror", (e) => out.push(e.message));
  return out;
}

for (const path of PAGES) test(`${path} has the headers, one privacy link, and a quiet console`, async ({ page }) => {
  const said = complaints(page), res = (await page.goto(path))!;
  for (const { key, value } of JSON.parse(readFileSync("vercel.json", "utf8")).headers[0].headers) expect(res.headers()[key.toLowerCase()], key).toBe(value);
  const rules = res.headers()["content-security-policy"];
  for (const rule of ["default-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'"]) expect(rules).toContain(rule);
  await page.waitForLoadState("networkidle");
  const link = page.locator("footer, main").getByRole("link", { name: "Privacy", exact: true });
  await expect(link).toHaveCount(1);
  await link.click();
  await expect(page).toHaveURL(/\/privacy\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Privacy");
  expect(said).toEqual([]);
});

test("a script that was not in the page when it was built does not run", async ({ page }) => {
  // Someone finds a way to write into the page: try the three usual tricks.
  await page.route("**/*", async (route) => {
    if (route.request().resourceType() !== "document") return route.continue();
    const res = await route.fetch();
    await route.fulfill({ response: res, body: (await res.text()).replace("</body>", `<script>window.got="inline"</script><img src="data:," onerror="window.got='onerror'"><script src="https://example.com/x.js"></script></body>`) });
  });
  const blocked: string[] = [];
  page.on("console", (m) => { if (/Content Security Policy/.test(m.text())) blocked.push(m.text()); });
  await page.goto("/");
  await expect.poll(() => blocked.length).toBeGreaterThanOrEqual(3);
  expect(await page.evaluate(() => (window as { got?: string }).got)).toBeUndefined();
});

test("no page can put the app in a frame", async ({ page }) => {
  await page.route("**/framer.html", (r) => r.fulfill({ contentType: "text/html", body: `<iframe src="/"></iframe>` }));
  const refused = page.waitForEvent("console", (m) => /frame-ancestors/.test(m.text()));
  await page.goto("/framer.html");
  await refused;
  expect(await page.frames()[1]!.getByRole("heading").count()).toBe(0);
});

test("what the privacy page says: nothing is stored, nothing goes to another site, and links out leave the pile behind", async ({ page, context, baseURL }) => {
  const away: string[] = [];
  let from: string | undefined;
  await context.route((url) => url.origin !== new URL(baseURL!).origin, async (r) => { away.push(r.request().url()); from = (await r.request().allHeaders()).referer; await r.fulfill({ contentType: "text/html", body: "ok" }); });
  await page.goto(PILE);
  await page.getByRole("button", { name: /^Build a roof/ }).click();
  await page.getByLabel(/Lengths of your old 2x4s/).fill("7");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page).toHaveURL(/b=A96_B80_C84$/);
  await page.waitForLoadState("networkidle");
  expect(away).toEqual([]);
  expect(await context.cookies()).toEqual([]);
  expect(await page.evaluate(async () => [localStorage.length, sessionStorage.length, (await indexedDB.databases()).length, (await caches.keys()).length, (await navigator.serviceWorker.getRegistrations()).length])).toEqual([0, 0, 0, 0, 0]);
  await page.getByRole("link", { name: "PyNite" }).click();
  await expect.poll(() => from).toBe(`${new URL(baseURL!).origin}/`);
});

test("a made-up link cannot put its own words, markup or a huge pile on the page", async ({ page }) => {
  const said = complaints(page), bad = encodeURIComponent(`"><img src=x onerror=window.got=1><script>window.got=1</script>`);
  const many = Array.from({ length: 2500 }, (_, i) => `${String.fromCharCode(65 + (i % 26))}96`).join("_");
  for (const q of [`?span=${bad}&b=${bad}&old=${bad}`, `?span=1e9&b=A1e9_B-5_C999999_A96${bad}_D96`, `?span=NaN&b=__proto___constructor_D96#${bad}`]) {
    await page.goto(`/${q}`);
    await expect(page.locator(".pile li")).toHaveCount(q.includes("_D96") ? 1 : 0);
    await expect(page.getByLabel("Truss width")).toHaveValue("192");
    expect(await page.locator("body").innerText()).not.toMatch(/onerror|<img|__proto__/);
  }
  await page.goto(`/?span=20&b=${many}`);
  await expect(page.locator(".pile li")).toHaveCount(26);
  await expect(page.getByTestId("need")).toBeVisible();
  expect(await page.evaluate(() => (window as { got?: number }).got)).toBeUndefined();
  expect(said).toEqual([]);
});

test("only the start of a very long link is read, and all 26 boards still fit in it", async ({ page }) => {
  await page.goto(`/?span=16&b=${"A1_".repeat(700)}B96`);
  await expect(page.getByLabel("Truss width")).toHaveValue("192");
  await expect(page).toHaveURL(/b=$/);
  await expect(page.locator(".pile li")).toHaveCount(0);
  const all = Array.from({ length: 26 }, (_, i) => `${String.fromCharCode(65 + i)}${96 + i}.33333333333333`).join("_");
  await page.goto(`/?span=16&b=${all}`);
  await expect(page.locator(".pile li")).toHaveCount(26);
});

test("the privacy page names every way the host sees the pile, going to another page included", async ({ page }) => {
  await page.goto(PILE);
  await expect(page.locator(".pile li")).toHaveCount(2);
  const next = page.waitForRequest((r) => /\/privacy\//.test(r.url()) && r.isNavigationRequest());
  await page.evaluate(() => { const a = document.createElement("a"); a.href = "/privacy/"; document.body.append(a); a.click(); });
  expect((await (await next).allHeaders()).referer).toContain("b=A96_B80");
  await expect(page.getByText(/hosts this site can see the address when you reload it, open it as a link or go to another page here, and while the page loads its own files/)).toBeVisible();
});
