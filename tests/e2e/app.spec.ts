import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const LIMITS = "A design sketch, not a permit. Joints, wind, uplift and snow drift are not checked. Take it to your plan reviewer or an engineer.";
const go = (p: Page) => p.getByRole("button", { name: "Build a roof from this pile" });
const truss = (p: Page) => p.locator(".screen").getByTestId("truss");

test("page load to a finished truss in under 10 seconds, one tap", async ({ page }) => {
  const t0 = Date.now();
  await page.goto("/");
  await expect(go(page)).toBeInViewport({ ratio: 1 });
  await go(page).click();
  await expect(truss(page)).toBeInViewport({ ratio: 1 });
  await expect(page.getByTestId("need")).toContainText(/\d+\.\d ft of new wood still needed/);
  await expect(page.getByTestId("limits")).toHaveText(LIMITS);
  await expect(page.getByTestId("limits")).toBeInViewport({ ratio: 1 });
  // The last piece has landed.
  await page.waitForFunction(() => { const g = document.querySelector('.screen [data-testid="truss"] g'); if (!g) return false; const w = window as unknown as { last?: string; same?: number }; const now = [...document.querySelectorAll('.screen [data-testid="truss"] g')].map((e) => e.getAttribute("transform")).join(); w.same = now === w.last ? (w.same ?? 0) + 1 : 0; w.last = now; return w.same > 10; });
  const ms = Date.now() - t0;
  test.info().annotations.push({ type: "ms", description: String(ms) });
  console.log(`${test.info().project.name}: ${ms} ms`);
  expect(ms).toBeLessThan(10_000);
});

test("taking a board out changes the roof, and it can go back", async ({ page }) => {
  await page.goto("/");
  await go(page).click();
  const first = await truss(page).getAttribute("data-shape");
  const need = await page.getByTestId("need").innerText();
  await page.getByRole("button", { name: /^Take out board A/ }).click();
  await expect(truss(page)).not.toHaveAttribute("data-shape", first!);
  expect(await page.getByTestId("need").innerText()).not.toBe(need);
  await page.getByRole("button", { name: "Put it back" }).click();
  await expect(truss(page)).toHaveAttribute("data-shape", first!);
});

test("a pile that can't: says so, names the board, draws nothing", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Empty the pile" }).click();
  await page.getByLabel(/Lengths of your old/).fill("1, 1.5, 10 in");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await go(page).click();
  await expect(page.getByTestId("cant")).toContainText("This pile can’t make a 16 ft truss.");
  await expect(page.getByTestId("cant")).toContainText(/Missing boards: \d+ ft/);
  await expect(page.getByTestId("truss")).toHaveCount(0);
});

test("old wood only names the missing board, and adding it makes the roof", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Old wood only, nothing new").check();
  await go(page).click();
  await expect(page.getByTestId("cant")).toContainText(/Missing board/);
  await expect(page.getByTestId("truss")).toHaveCount(0);
  await page.getByRole("button", { name: /I found/ }).click();
  await expect(page.getByTestId("need")).toContainText("No new wood");
  await page.reload();
  await expect(page.getByRole("heading", { name: "Your pile", exact: true })).toBeVisible();
});

test("a stranger's own pile, all the way to print", async ({ page }) => {
  await page.addInitScript(() => { window.print = () => { document.title = "printed"; }; });
  await page.goto("/");
  await page.getByRole("button", { name: "Empty the pile" }).click();
  await page.getByLabel(/Lengths of your old/).fill("9, 9, 8.5, 6, 5 ft 2, 5, 4.5, plank");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.locator("#note")).toContainText("plank");
  await go(page).click();
  await page.getByRole("button", { name: "Print the cut list" }).click();
  await expect(page).toHaveTitle("printed");
  await page.emulateMedia({ media: "print" });
  const kit = page.getByTestId("kit");
  await expect(kit).toBeVisible();
  await expect(page.locator(".screen")).toBeHidden();
  await expect(kit).toContainText(LIMITS);
  await expect(kit.getByText("SALVAGED").first()).toBeVisible();
  await expect(kit.getByRole("table")).toHaveCount(2);
  expect(await kit.innerText()).not.toMatch(/\bsafe/i);
});

for (const path of ["/", "/maths/"]) test(`${path} is readable, has no side scroll and no axe problems`, async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(path);
  if (path === "/") await go(page).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
  expect(await page.locator("body").innerText()).not.toMatch(/\bsafe/i);
  expect(errors).toEqual([]);
});
