import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const LIMITS = "A design sketch, not a permit. Joints, wind, uplift and snow drift are not checked. Take it to your plan reviewer or an engineer.";
const go = (p: Page) => p.getByRole("button", { name: /^Build a roof/ });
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

// Holds back all the page's code until the returned function is called.
async function holdCode(page: Page) {
  let open = () => {};
  const gate = new Promise<void>((r) => { open = r; });
  await page.route("**/*.js", async (route) => { await gate; await route.continue(); });
  return () => open();
}

test("a tap before the page's code has loaded still builds the roof, and only that once", async ({ page }) => {
  const open = await holdCode(page);
  await page.goto("/", { waitUntil: "commit" });
  await go(page).click();
  await page.waitForTimeout(500);
  await expect(truss(page)).toHaveCount(0);
  // Every time the boards start to fly, the result stops being "up".
  await page.evaluate(() => {
    const w = window as unknown as { flights: number }; w.flights = 0;
    new MutationObserver((all) => { for (const m of all) if ((m.target as Element).getAttribute("data-up") === "false" && m.oldValue === "true") w.flights++; })
      .observe(document.body, { subtree: true, attributes: true, attributeFilter: ["data-up"], attributeOldValue: true });
  });
  const flights = () => page.evaluate(() => (window as unknown as { flights: number }).flights);
  open();
  await expect(truss(page)).toBeInViewport({ ratio: 1 });
  await expect(page.locator("#result")).toHaveAttribute("data-up", "true");
  await expect(page.getByTestId("need")).toContainText("5.3 ft of new wood");
  expect(await flights()).toBe(1);
  // Coming back later shows the first screen again: the old tap is used up.
  await page.getByRole("link", { name: "Results" }).click();
  await expect(page.getByTestId("three")).toBeVisible();
  await page.getByRole("link", { name: "Pile to Peak" }).click();
  await expect(go(page)).toBeInViewport({ ratio: 1 });
  await page.waitForTimeout(500);
  expect(await flights()).toBe(1);
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test("a width, tick or length entered before the page's code has loaded is kept", async ({ page }) => {
  const open = await holdCode(page);
  await page.goto("/", { waitUntil: "commit" });
  await page.getByLabel("Truss width").selectOption("240");
  await page.getByLabel(/Old wood only/).check();
  await page.getByLabel(/Lengths of your old/).fill("7 ft");
  open();
  await expect(page).toHaveURL(/span=20.*old=1/);
  await expect(page.getByLabel("Truss width")).toHaveValue("240");
  await expect(page.getByLabel(/Old wood only/)).toBeChecked();
  await expect(page.locator("#read")).toHaveText("I read 1 board: 7 ft.");
});

test("an early tap on a shared pile builds that pile", async ({ page }) => {
  const open = await holdCode(page);
  await page.goto("/?span=12&b=A96_B80", { waitUntil: "commit" });
  await go(page).click();
  open();
  await expect(page.getByTestId("need")).toContainText("12 ft truss");
  await expect(page.locator(".pile li")).toHaveCount(2);
});

test("the printed sheet says none for a piece that carries nothing, and a typed 8½ is read", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Empty the pile" }).click();
  await page.getByLabel(/Lengths of your old/).fill("8½, 7 ft 6¾ in");
  await expect(page.locator("#read")).toHaveText("I read 2 boards: 8 ft 6 in, 7 ft 6 3/4 in.");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByLabel("Truss width").selectOption("96");
  await go(page).click();
  await expect(truss(page)).toHaveAttribute("data-shape", /^king-p/);
  await page.emulateMedia({ media: "print" });
  const idle = page.getByTestId("kit").getByRole("row").filter({ hasText: "Idle under an even load" });
  await expect(idle).toHaveCount(1);
  await expect(idle.getByRole("cell").nth(2)).toHaveText("none");
  await expect(page.getByTestId("kit").getByRole("cell", { name: "none", exact: true })).toHaveCount(1);
});

test("the first screen is the headline and one button, with the pile below it", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeInViewport({ ratio: 1 });
  await expect(go(page)).toBeInViewport({ ratio: 1 });
  // Only the edge of the workbench shows: no roof, no form, no second red button.
  for (const below of [page.locator("#result h2"), truss(page), page.getByLabel(/Lengths of your old/), page.getByRole("button", { name: "Print the cut list" })]) await expect(below).not.toBeInViewport();
  // The story runs in one order.
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(["An example pile", "The roof it picks", "Cut list for a 4-in-12 roof (18°)", "Buy one 8 ft 2x4", "How a pile becomes a roof", "New wood you still have to buy", "Two other programs get the same forces", "765 old buildings"]);
});

test("the first screen picture is the example's real answer, and fits small screens", async ({ page }) => {
  if (page.viewportSize()!.width < 960) await page.setViewportSize({ width: 375, height: 667 });
  await page.goto("/");
  const picture = page.getByRole("img", { name: /^The example’s roof truss/ });
  for (const part of [page.getByRole("heading", { level: 1 }), page.locator(".what"), go(page), picture, page.getByText("Example truss. A sketch, not a permit.")]) await expect(part).toBeInViewport({ ratio: 1 });
  const shape = await picture.getAttribute("data-shape"), old = /from (\d+) of/.exec((await picture.getAttribute("aria-label"))!)![1];
  const boards = await picture.locator("svg.wide rect[fill^=rgb]").evaluateAll((all) => all.map((r) => r.getAttribute("fill")));
  // The picture is always the example's, and says so, also when the pile below is another one.
  await page.getByLabel("Truss width").selectOption("240");
  await expect(page.getByTestId("need")).toContainText("20 ft truss");
  await expect(picture).toHaveAttribute("data-shape", shape!);
  await expect(page.getByText("Example truss. A sketch, not a permit.")).toBeVisible();
  await page.getByLabel("Truss width").selectOption("192");
  await page.evaluate(() => scrollTo(0, 0));
  await go(page).click();
  await expect(truss(page)).toHaveAttribute("data-shape", shape!);
  await expect(page.locator(".pile li:has(.piece)")).toHaveCount(Number(old));
  expect(await truss(page).locator("rect[fill^=rgb]").evaluateAll((all) => all.map((r) => r.getAttribute("fill")))).toEqual(boards);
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

test("the roof slope is named with the answer, on the cut list and on the printed sheet", async ({ page }) => {
  await page.goto("/");
  await go(page).click();
  await expect(page.locator(".key")).toContainText("This is a king post with struts shape at a 4-in-12 roof slope (18°), picked from 288 I tried.");
  await expect(page.getByRole("heading", { name: "Cut list for a 4-in-12 roof (18°)", exact: true })).toBeVisible();
  await page.goto("/?span=9&b=A64_B111_C92");
  await go(page).click();
  await expect(page.locator(".key")).toContainText("at an 8-in-12 roof slope (34°)");
  await expect(page.getByRole("heading", { name: "Cut list for an 8-in-12 roof (34°)", exact: true })).toBeVisible();
  // Another pile and width, another slope: 4 ft 8 in tall over half of 16 ft is 7 in 12.
  await page.goto("/?span=16&b=A107_B88_C27_D114_E70_F129_G60_H89_I78");
  await go(page).click();
  await expect(page.locator(".key")).toContainText("at a 7-in-12 roof slope (30°)");
  await expect(page.getByRole("region", { name: "Cut list" }).getByRole("cell", { name: "roof edge, 30° from level" }).first()).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByTestId("kit")).toContainText("4 ft 8 in tall. Roof slope: 7-in-12, so it rises 7 in for every 12 in across, 30° from level.");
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

test("typing a pile: reads it back, takes a pasted list, and explains each mistake", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Empty the pile" }).click();
  const box = page.getByLabel(/Lengths of your old/), note = page.locator("#note");
  await box.fill("8\n6 ft 6 in\n40 in");
  await expect(page.locator("#read")).toHaveText("I read 3 boards: 8 ft, 6 ft 6 in, 3 ft 4 in.");
  await box.press("Enter");
  await expect(page.locator(".pile li")).toHaveCount(3);
  await expect(box).toHaveValue("");
  await expect(note).toHaveText("");
  await box.fill("7, 96, 5 ft 14 in");
  await box.press("Enter");
  await expect(page.locator(".pile li")).toHaveCount(4);
  await expect(note).toContainText("For inches, write 96 in.");
  await expect(note).toContainText("Did you mean 6 ft 2 in?");
  await expect(box).toHaveValue("96, 5 ft 14 in");
  await expect(box).toHaveAttribute("aria-invalid", "true");
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
});

test("8 ft, 6 in is asked about, and both ways it offers work", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Empty the pile" }).click();
  const box = page.getByLabel(/Lengths of your old/), note = page.locator("#note"), boards = page.locator(".pile li .len");
  await box.fill("8 ft, 6 in");
  await expect(page.locator("#read")).toHaveText("");
  await box.press("Enter");
  await expect(note).toHaveText("“8 ft, 6 in” could be one board or two. For one board, write 8 ft 6 in. For two, write 8 ft; 6 in.");
  await expect(box).toHaveValue("8 ft, 6 in");
  await expect(boards).toHaveCount(0);
  await box.fill("8 ft 6 in");
  await box.press("Enter");
  await expect(boards).toHaveText(["8 ft 6 in"]);
  await box.fill("8 ft; 6 in");
  await box.press("Enter");
  await expect(boards).toHaveText(["8 ft 6 in", "8 ft", "6 in"]);
});

test("an 8 ft truss, with and without an answer", async ({ page }) => {
  await page.goto("/?span=8&b=A48");
  await go(page).click();
  await expect(page.getByTestId("need")).toContainText("needed for an 8 ft truss");
  await page.goto("/?span=8&b=A12");
  await go(page).click();
  await expect(page.getByTestId("cant")).toContainText("This pile can’t make an 8 ft truss.");
});

test("the keyboard stays in place when boards go out and back", async ({ page }) => {
  test.skip(page.viewportSize()!.width < 960, "on a phone the page moves to the roof, tested below");
  await page.goto("/");
  await go(page).click();
  await page.getByRole("button", { name: /^Take out board B/ }).press("Enter");
  await expect(page.getByRole("button", { name: "Put it back" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: /^Take out board B/ })).toBeFocused();
  await expect(page.getByRole("heading", { name: "An example pile" })).toBeVisible();
});

test("the address follows the pile, and is clean for the example", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Truss width").selectOption("240");
  await expect(page).toHaveURL(/span=20/);
  await page.getByLabel("Truss width").selectOption("192");
  await expect(page).toHaveURL(/\/$/);
});

test("an error goes away once the entry is changed, and the name keeps the pile and its address", async ({ page }) => {
  await page.goto("/?span=16&b=A96_B80");
  const box = page.getByLabel(/Lengths of your old/), note = page.locator("#note");
  await box.fill("96");
  await box.press("Enter");
  await expect(note).toContainText("96 feet");
  await box.fill("96 in");
  await expect(note).toHaveText("");
  await expect(box).toHaveAttribute("aria-invalid", "false");
  await page.getByRole("link", { name: "Pile to Peak" }).click();
  await expect(page.locator(".pile li")).toHaveCount(2);
  await expect(page).toHaveURL(/b=A96_B80/);
});

test("a pile that can't still prints its missing boards and the limits", async ({ page }) => {
  await page.goto("/?span=16&b=A20");
  await go(page).click();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByTestId("cant")).toBeVisible();
  await expect(page.getByText(LIMITS)).toBeVisible();
  // The pile itself is on the paper, and the rest of the page is not.
  await expect(page.locator(".pile .len")).toHaveText("1 ft 8 in");
  await expect(page.locator(".pile .len")).toBeVisible();
  await expect(page.locator(".proof")).toBeHidden();
  await expect(page.locator(".why")).toBeHidden();
});

test("going back to the example's width shows its cuts again", async ({ page }) => {
  await page.goto("/");
  const cuts = await page.locator(".pile .piece").allTextContents();
  expect(cuts.length).toBeGreaterThan(0);
  await page.getByLabel("Truss width").selectOption("240");
  await expect(page).toHaveURL(/span=20/);
  await page.reload();
  await expect(page.locator(".result")).toHaveAttribute("aria-busy", "false");
  await page.getByLabel("Truss width").selectOption("192");
  await expect(page).not.toHaveURL(/span/);
  await expect(page.locator(".pile .piece")).toHaveText(cuts);
});

test("short boards and long fractions keep their letters and lengths apart on a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const q of ["?span=16&b=A240_B12_C6", "?span=16&b=A238.875_B12", "?span=8&b=A238.875_B230.125_C40"]) {
    await page.goto(`/${q}`);
    await expect(page.locator(".result")).toHaveAttribute("aria-busy", "false");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), q).toBe(true);
    const bad = await page.locator(".pile .lane").evaluateAll((all) => all.filter((lane) => {
      const len = lane.querySelector(".len")!.getBoundingClientRect(), tags = [...lane.querySelectorAll("i")].map((i) => i.getBoundingClientRect().right);
      return Math.max(...tags) > len.left + 5 || len.right > innerWidth;
    }).length);
    expect(bad, q).toBe(0);
  }
});

test("tags never cover each other", async ({ page }) => {
  for (const q of ["", "?span=20&b=A96", "?span=16&b=A96", "?span=20&b=A60_B60_C60_D60_E60_F60_G60_H60", "?span=8&b=A60"]) {
    await page.goto(`/${q}`);
    await go(page).click();
    await expect(truss(page)).toBeVisible();
    expect(await page.locator(".screen .tag rect").count(), q).toBeGreaterThan(0);
    const hits = await page.locator(".screen .tag rect").evaluateAll((els) => {
      const r = els.map((e) => e.getBoundingClientRect());
      return r.flatMap((a, i) => r.slice(i + 1).filter((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)).length;
    });
    expect(hits, q).toBe(0);
  }
});

test("the result names the shop boards to buy, and the usual truss next to them", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByLabel("What it saves")).toContainText("1.6 ft on average, for one 16 ft truss from ten old boards. The usual truss, cut longest boards first, takes 11.2 ft.");
  await expect(page.getByLabel("What it saves")).toContainText("One good fixed shape already gets to 2.4 ft. Letting each pile pick saves the last 0.8 ft, and on 860 of 1,000 piles it saves nothing more.");
  for (const [way, ft] of [["longest", "11.2 ft"], ["fixed", "2.4 ft"], ["app", "1.6 ft"]]) await expect(page.locator(`[data-way="${way}"]`)).toContainText(ft!);
  await expect(page.locator("[data-way]").filter({ hasText: "Closest fit" })).toContainText("8.1 ft");
  await go(page).click();
  await expect(page.getByTestId("need")).toContainText(/At the shop, that is one \d+ ft 2x4\./);
  const shop = page.getByTestId("shop"), tags = await page.locator(".list tr[data-new] th").allInnerTexts();
  expect(tags.length).toBeGreaterThan(0);
  for (const tag of tags) await expect(shop.getByRole("listitem").filter({ hasText: tag })).toHaveCount(1);
  await expect(shop).toContainText(/The usual truss from this pile, cut longest boards first, would take \d+ ft/);
  await expect(page.getByTestId("kit")).toContainText("At the shop, that is one");
});

test("results: feet bought, with the best fixed shape beside it and the piles it doesn't help", async ({ page }) => {
  await page.goto("/results/");
  const bought = page.getByTestId("bought");
  for (const v of ["11.2 ft", "8.1 ft", "2.4 ft", "1.6 ft"]) await expect(bought).toContainText(v);
  await expect(page.getByTestId("bought-kinds").getByText("No real help")).toHaveCount(3);
});

test("results: three methods together, no-gain piles in plain sight, and a test pile opens", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Results" }).click();
  const three = page.getByTestId("three");
  for (const v of ["8.32 ft", "1.71 ft", "1.04 ft"]) await expect(three).toContainText(v);
  await expect(page.getByTestId("kinds").getByText("No gain", { exact: true })).toHaveCount(5);
  // The easy comparison (7.28 ft) is never printed on its own.
  expect(await page.locator("main").innerText()).not.toContain("7.28");
  await page.getByRole("link", { name: "A pile where picking helps" }).click();
  await go(page).click();
  await expect(page.getByTestId("need")).toContainText("No new wood");
});

for (const path of ["/", "/maths/", "/results/", "/privacy/"]) test(`${path} is readable, has no side scroll and no axe problems`, async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(path);
  if (path === "/") { await go(page).click(); await expect(truss(page)).toBeVisible(); }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
  expect(await page.locator("body").innerText()).not.toMatch(/\bsafe/i);
  expect(errors).toEqual([]);
});

test("with reduced motion the pieces are simply in place", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await go(page).click();
  await expect(truss(page)).toBeVisible();
  const spots = () => truss(page).locator("g").evaluateAll((all) => all.map((g) => g.getAttribute("transform")).join());
  const first = await spots();
  await page.waitForTimeout(400);
  expect(await spots()).toBe(first);
  expect(await truss(page).locator("g.tag").first().evaluate((g) => getComputedStyle(g).animationName)).toBe("none");
});

test("the hint is true: without the longest board the example gets another shape", async ({ page }) => {
  await page.goto("/");
  await go(page).click();
  const hint = page.getByText("Take out the longest board and the roof changes shape.");
  await expect(hint).toBeVisible();
  const first = await truss(page).getAttribute("data-shape");
  await page.getByRole("button", { name: /^Take out board A, 8 ft 11 in/ }).click();
  await expect(truss(page)).not.toHaveAttribute("data-shape", first!);
  // It is only promised for the example at 16 ft.
  await expect(hint).toHaveCount(0);
});

test("without a worker the answer is the same", async ({ page, context }) => {
  // The example's answer is built into the page, so this takes a pile that has to be searched.
  const pile = "/?span=9&b=A64_B111_C92";
  await page.goto(pile);
  await go(page).click();
  const want = [await truss(page).getAttribute("data-shape"), await page.getByTestId("need").innerText()];
  for (const broken of ["throws", "fails", "says nothing"]) {
    const other = await context.newPage();
    await other.addInitScript((how) => {
      const Real = window.Worker;
      window.Worker = (how === "throws" ? function () { throw new Error("no worker"); } : how === "says nothing" ? function () { return { postMessage() {}, terminate() {} }; } : function () { return new Real("/not-there.js"); }) as unknown as typeof Worker;
    }, broken);
    await other.goto(pile);
    await go(other).click();
    await expect(truss(other)).toHaveAttribute("data-shape", want[0]!, { timeout: 15_000 });
    expect(await other.getByTestId("need").innerText()).toBe(want[1]);
  }
});

// Every answer comes 1.5 seconds late.
const slow = (page: Page) => page.addInitScript(() => {
  const Real = window.Worker;
  window.Worker = class extends Real { postMessage(m: unknown) { setTimeout(() => super.postMessage(m), 1500); } } as typeof Worker;
});

test("a late first answer doesn't take the keyboard away", async ({ page }) => {
  await slow(page);
  await page.goto("/?span=9&b=A64_B111_C92");
  await go(page).press("Enter");
  const box = page.getByLabel(/Lengths of your old/);
  await box.focus();
  await expect(truss(page)).toBeVisible();
  await expect(box).toBeFocused();
  await page.reload();
  await go(page).press("Enter");
  await expect(page.locator("#result")).toBeFocused();
});

test("a new pile never shows the old pile's cuts", async ({ page }) => {
  await slow(page);
  await page.goto("/?span=16&b=A240_B200");
  await go(page).click();
  await expect(page.locator(".pile .piece").first()).toBeVisible();
  const cuts = page.locator(".pile .piece"), result = page.locator("#result");
  // The same letters on new boards, with an answer that is 1.5 seconds away.
  await page.getByRole("button", { name: "Empty the pile" }).click();
  await page.getByLabel(/Lengths of your old/).fill("9, 8, 7");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.locator(".pile .len")).toHaveText(["9 ft", "8 ft", "7 ft"]);
  await expect(result).toHaveAttribute("aria-busy", "true");
  expect(await cuts.count()).toBe(0);
  await expect(cuts.first()).toBeVisible();
  // The example's answer is already known, so it is there at once, with its own cuts.
  await page.getByRole("button", { name: "Example pile" }).click();
  await expect(page.getByRole("heading", { name: "An example pile" })).toBeVisible();
  await expect(result).toHaveAttribute("aria-busy", "false", { timeout: 1000 });
  await expect(page.getByTestId("need")).toContainText("5.3 ft");
  await expect(cuts).toHaveText(["A", "B", "C1", "C2", "D", "E", "F", "H"]);
});

test("while a slow search runs, the old answer stays whole and can't be printed", async ({ page }) => {
  await slow(page);
  await page.goto("/");
  await go(page).click();
  await expect(truss(page)).toBeVisible();
  const list = page.getByRole("region", { name: "Cut list" }), print = page.getByRole("button", { name: "Print the cut list" });
  const before = await list.innerText();
  await page.getByRole("button", { name: /^Take out board A/ }).click();
  await expect(print).toBeDisabled();
  expect(await list.innerText()).toBe(before);
  // Two quick changes: only the last one counts.
  await page.getByRole("button", { name: /^Take out board B/ }).click();
  await page.getByLabel("Truss width").selectOption("144");
  await expect(print).toBeEnabled();
  await expect(page.getByTestId("need")).toContainText("12 ft truss");
  await expect(list).not.toContainText(/Board [AB],/);
});

test("printing while the pieces are still flying breaks nothing", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await go(page).click();
  for (const wait of [30, 100, 250, 400]) {
    await expect(truss(page)).toBeVisible();
    await page.waitForTimeout(wait);
    await page.emulateMedia({ media: "print" });
    await expect(page.getByTestId("kit")).toBeVisible();
    await page.waitForTimeout(100);
    await page.emulateMedia({ media: "screen" });
  }
  await expect(truss(page)).toBeVisible();
  expect(errors).toEqual([]);
});

test("a pile that needs no new wood says so on the printed list", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Old wood only, nothing new").check();
  await go(page).click();
  await page.getByRole("button", { name: /I found/ }).click();
  await expect(page.getByTestId("need")).toContainText("No new wood");
  await expect(page.getByTestId("kit")).toContainText("No new wood needed.");
  await expect(page.getByTestId("kit")).not.toContainText("Dashed");
});

test("the answer is read out once the roof is standing, and a change shows its own at once", async ({ page }) => {
  await page.goto("/");
  await go(page).click();
  const need = page.getByTestId("need");
  await expect(page.locator("#result")).toHaveAttribute("data-up", "true");
  await expect(need).toHaveCSS("opacity", "1");
  await page.getByRole("button", { name: /^Take out board A/ }).click();
  await expect(need).toContainText("13.3 ft");
  await expect(need).toHaveCSS("opacity", "1");
});

test("on a small phone nothing scrolls sideways, new pieces keep clear of their lengths, and the roof follows the pile", async ({ page }) => {
  test.skip(page.viewportSize()!.width >= 960, "phones only");
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/");
  await go(page).click();
  const now = page.locator(".now:not(.back) > div");
  await expect(now).toBeHidden();
  await page.getByRole("button", { name: /^Take out board A/ }).click();
  await expect(page.getByTestId("need")).toContainText("13.3 ft");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  const gaps = await page.locator(".list tbody tr").evaluateAll((rows) => rows.map((r) => {
    const edge = (el: Element) => { const g = document.createRange(); g.selectNodeContents(el); return g.getBoundingClientRect(); };
    return edge(r.children[1]!).left - edge(r.children[0]!).right;
  }));
  expect(Math.min(...gaps)).toBeGreaterThan(6);
  await page.getByLabel(/Lengths of your old/).scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 300);
  await expect(now).toBeVisible();
  await expect(now).toContainText("13.3 ft");
});

test("no new wood fits the screen at every width", async ({ page }) => {
  await page.goto("/?span=8&b=A120_B120_C120_D120_E120_F120_G120_H120");
  await go(page).click();
  await expect(page.getByTestId("need")).toContainText("No new wood");
  await expect(page.locator("#result")).toHaveAttribute("data-up", "true");
  for (const width of [320, 375, 600, 960, 1280, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    // The drawing is measured again one frame after a resize.
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth), `${width} px`).toBe(width);
    expect((await page.getByTestId("need").locator("span").boundingBox())!.width, `${width} px`).toBeGreaterThan(250);
  }
});

test("an answer that changes off the screen still shows", async ({ page }) => {
  await page.goto("/");
  await go(page).click();
  await expect(page.locator("#result")).toHaveAttribute("data-up", "true");
  const now = page.locator(".now:not(.back) > div");
  await expect(now).toBeHidden();
  await page.getByText("Old wood only").evaluate((el) => scrollTo(0, el.getBoundingClientRect().top + scrollY - 200));
  await expect(now).toBeVisible();
  await expect(now).toContainText("5.3 ft");
  await page.getByLabel(/Old wood only/).check();
  await expect(now).toContainText("Can’t build it yet");
});

test("the line under the roof names every board that works hardest", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".key")).toContainText("NEW 1 works hardest, at 74%.");
  await page.getByLabel("Truss width").selectOption("144");
  await expect(page.locator(".key")).toContainText("D and E work hardest, at 35%.", { timeout: 20000 });
});

// The roof and its number, both whole and clear of the bar at the top.
const roofShows = (page: Page) => expect.poll(() => page.evaluate(() => {
  const bar = [...document.querySelectorAll(".now > div")].find((el) => getComputedStyle(el).visibility === "visible")?.getBoundingClientRect().bottom ?? 0;
  return ["#result .need", "#result .truss"].map((q) => { const r = document.querySelector(q)!.getBoundingClientRect(); return r.top >= bar && r.bottom <= innerHeight; }).join();
})).toBe("true,true");

for (const motion of ["no-preference", "reduce"] as const) test(`on a phone, a board out or back brings the roof into view, with a way back to the pile (motion: ${motion})`, async ({ page }) => {
  test.skip(page.viewportSize()!.width >= 960, "phones only");
  await page.emulateMedia({ reducedMotion: motion });
  await page.goto("/");
  await go(page).click();
  await expect(page.locator("#result")).toHaveAttribute("data-up", "true");
  const back = page.getByRole("button", { name: "Back to the pile" });
  await expect(back).toBeHidden();
  await page.getByRole("button", { name: /^Take out board A/ }).click();
  await expect(page.getByTestId("need")).toContainText("13.3 ft");
  await roofShows(page);
  await expect(back).toBeInViewport({ ratio: 1 });
  await expect(page.locator(".back")).toContainText("Board A is out");
  // Still there further down, at the limits.
  await page.getByTestId("limits").scrollIntoViewIfNeeded();
  await expect(back).toBeInViewport({ ratio: 1 });
  await back.click();
  const put = page.getByRole("button", { name: "Put it back" });
  await expect(put).toBeInViewport({ ratio: 1 });
  await expect(back).toBeHidden();
  await put.click();
  await expect(page.getByTestId("need")).toContainText("5.3 ft");
  await roofShows(page);
  await expect(page.locator(".back")).toContainText("Board A is back in");
  await back.click();
  await expect(page.getByRole("button", { name: /^Take out board A/ })).toBeInViewport({ ratio: 1 });
});

test("on a phone the keyboard goes to the roof and back to the pile", async ({ page }) => {
  test.skip(page.viewportSize()!.width >= 960, "phones only");
  await page.goto("/");
  await page.getByRole("button", { name: /^Take out board B/ }).press("Enter");
  await expect(page.locator("#result")).toBeFocused();
  await roofShows(page);
  const back = page.getByRole("button", { name: "Back to the pile" });
  await expect(back).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(back).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Put it back" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#result")).toBeFocused();
  await expect(back).toBeVisible();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: /^Take out board B/ })).toBeFocused();
});

test("on a phone the way back finds the last board of a long pile", async ({ page }) => {
  test.skip(page.viewportSize()!.width >= 960, "phones only");
  await page.emulateMedia({ reducedMotion: "reduce" }); // No slide, so the check sees where the page ends up.
  await page.goto("/");
  await page.getByLabel(/Lengths of your old/).fill(Array(16).fill("4").join(", "));
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByRole("button", { name: /^Take out board Z/ }).click();
  await page.getByRole("button", { name: "Put it back" }).click();
  const back = page.getByRole("button", { name: "Back to the pile" });
  await expect(page.locator(".back")).toContainText("Board Z is back in");
  await back.focus();
  await back.press("Enter");
  const last = page.getByRole("button", { name: /^Take out board Z/ });
  await expect(last).toBeFocused();
  await expect(last).toBeInViewport({ ratio: 1 });
  await expect(back).toBeHidden();
});

test("on a phone the way back stays while the keyboard is on it", async ({ page }) => {
  test.skip(page.viewportSize()!.width >= 960, "phones only");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: /^Take out board A/ }).click();
  const back = page.getByRole("button", { name: "Back to the pile" });
  await roofShows(page);
  await back.focus();
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await expect(page.locator(".back")).toHaveAttribute("data-on", "false");
  await expect(back).toBeFocused();
  await expect(back).toBeInViewport({ ratio: 1 });
});

test("the page stays put when the roof is already on the screen", async ({ page }) => {
  // Tall enough on a phone to hold the last boards and the whole roof together. A laptop shows both side by side.
  if (page.viewportSize()!.width < 960) await page.setViewportSize({ width: 375, height: 1400 });
  await page.goto("/");
  await expect(page.locator(".key")).toBeVisible();
  await page.locator("#bench").evaluate((el) => scrollTo(0, el.getBoundingClientRect().top + scrollY));
  await roofShows(page);
  await page.getByRole("button", { name: /^Take out board J/ }).evaluate((el) => (el as HTMLElement).focus({ preventScroll: true }));
  const y = await page.evaluate(() => scrollY);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Put it back" })).toBeFocused();
  await page.waitForTimeout(600);
  // The line above the boards gets shorter, which moves the page a little by itself.
  expect(Math.abs(await page.evaluate(() => scrollY) - y)).toBeLessThan(60);
  await expect(page.getByRole("button", { name: "Back to the pile" })).toBeHidden();
});

test("typed lengths on two or more lines stay clear of the dashed edge", async ({ page }) => {
  await page.goto("/");
  const box = page.getByLabel(/Lengths of your old/), tall = () => box.evaluate((el) => el.getBoundingClientRect().height);
  await expect(page.locator(".key")).toBeVisible();
  const one = await tall();
  await box.fill(Array(14).fill("3 ft 4 in").join(", "));
  // Nothing is cut off or scrolled away, so the padding holds on every side.
  await expect.poll(() => box.evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0);
  expect(await tall()).toBeGreaterThan(one);
  await box.fill("8");
  await expect.poll(tall).toBe(one);
});
