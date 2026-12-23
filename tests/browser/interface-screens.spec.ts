import { expect, type Page, test } from "@playwright/test";
import type { DualMediaInterfaceModel } from "../../src/common/model/DualMediaInterfaceModel.js";
import type { MaterialPresetId } from "../../src/common/model/MaterialPresets.js";

type Setup = {
  medium1?: MaterialPresetId;
  medium2?: MaterialPresetId;
  freeSource?: number;
  angle?: number;
  showBox?: boolean;
};

type SimulationWindow = {
  phet: {
    joist: {
      sim: {
        isConstructionCompleteProperty: { value: boolean };
        selectedScreenProperty: { value: { model: DualMediaInterfaceModel<unknown>; view: { visible: boolean } } };
      };
    };
  };
  heard: string[];
};

/** Opens one screen and records every live-region announcement. */
async function open(page: Page, query: string): Promise<() => Promise<string>> {
  await page.goto(`/?ea&${query}`);
  // Nothing is announced until the screen is displayed, which is after the splash screen goes.
  await page.waitForFunction(() => {
    const sim = (window as unknown as Partial<SimulationWindow>).phet?.joist?.sim;
    return sim?.isConstructionCompleteProperty.value && sim.selectedScreenProperty.value.view.visible;
  });
  await page.evaluate(() => {
    const heard: string[] = [];
    (window as unknown as SimulationWindow).heard = heard;
    for (const region of document.querySelectorAll("[aria-live]")) {
      new MutationObserver(() => {
        if (region.textContent) {
          heard.push(region.textContent);
        }
      }).observe(region, { childList: true, characterData: true, subtree: true });
    }
  });
  return () =>
    page.evaluate(() => (window as unknown as SimulationWindow).heard.join("|").replace(/[\u202a-\u202e]/g, ""));
}

async function configure(page: Page, setup: Setup): Promise<void> {
  await page.evaluate((s) => {
    const { model } = (window as unknown as SimulationWindow).phet.joist.sim.selectedScreenProperty.value;
    model.primaryAngleProperty.value = s.angle ?? model.primaryAngleProperty.value;
    model.freeSourceProperty.value = s.freeSource ?? model.freeSourceProperty.value;
    model.medium1PresetProperty.value = s.medium1 ?? model.medium1PresetProperty.value;
    model.medium2PresetProperty.value = s.medium2 ?? model.medium2PresetProperty.value;
    model.shared.fluxBox.showProperty.value = s.showBox ?? false;
  }, setup);
}

const angle = (page: Page) =>
  page.evaluate(
    () =>
      (window as unknown as SimulationWindow).phet.joist.sim.selectedScreenProperty.value.model.primaryAngleProperty
        .value,
  );

test("releasing the field tip announces both angles", async ({ page }) => {
  const heard = await open(page, "screens=1");
  await page.getByText("Incident electric field E₁ direction", { exact: true }).focus();
  await page.keyboard.press("ArrowRight", { delay: 200 });
  await expect.poll(heard).toMatch(/E₁ is [\d.]+ degrees from the normal; E₂ is [\d.]+ degrees\./);
});

test("arrow keys still turn a strongly shrunken arrow by a small angle", async ({ page }) => {
  await open(page, "screens=1");
  await configure(page, { medium1: "conductor", medium2: "vacuum" });
  const before = await angle(page);
  await page.getByText("Incident electric field E₁ direction", { exact: true }).focus();
  await page.keyboard.press("ArrowRight", { delay: 100 });
  await expect.poll(() => angle(page)).toBeGreaterThan(before);
  expect((await angle(page)) - before).toBeLessThan(0.4);
});

for (const [screen, box, height] of [
  [1, "Gaussian pillbox; move it along the interface", "Pillbox height; collapse it toward the interface"],
  [2, "Amperian loop; move it along the interface", "Loop height; collapse it toward the interface"],
] as const) {
  test(`releasing the box or its height handle announces the tally on screen ${screen}`, async ({ page }) => {
    for (const [name, key] of [
      [box, "ArrowRight"],
      [height, "ArrowDown"],
    ] as const) {
      const heard = await open(page, `screens=${screen}`);
      await configure(page, { showBox: true });
      await page.getByText(name, { exact: true }).focus();
      await page.keyboard.press(key, { delay: 200 });
      await expect.poll(heard).toMatch(/contribute plus and minus [\d.]+, which cancel\./);
    }
  });
}

test("a limiting-case caption is announced, readable, and withdrawn when it stops holding", async ({ page }) => {
  const heard = await open(page, "screens=1");
  await configure(page, { medium2: "vacuum" });
  await expect.poll(heard).toContain("no kink at all");
  await expect(page.locator("p", { hasText: "no kink at all" }).first()).toBeVisible();
  await configure(page, { freeSource: 1.5 });
  await expect(page.locator("p", { hasText: "no kink at all" }).first()).toBeHidden();
});

test("a limiting-case caption is silent when the preference is off", async ({ page }) => {
  const heard = await open(page, "screens=1&showLimitingCaseCallouts=false");
  await configure(page, { medium2: "vacuum" });
  await page.getByText("Incident electric field E₁ direction", { exact: true }).focus();
  await page.keyboard.press("ArrowRight", { delay: 200 });
  await expect.poll(heard).toContain("degrees from the normal");
  expect(await heard()).not.toContain("no kink");
});

test("the equation strip says = where the current values are equal", async ({ page }) => {
  await open(page, "screens=1");
  await expect(page.getByText(/E₁ₙ ≠ E₂ₙ; D₁ₜ ≠ D₂ₜ/)).toBeAttached();
  await configure(page, { medium2: "vacuum" });
  await expect(page.getByText(/E₁ₙ = E₂ₙ; D₁ₜ = D₂ₜ/)).toBeAttached();
  await configure(page, { medium2: "glass", angle: 0 });
  await expect(page.getByText(/E₁ₙ ≠ E₂ₙ; D₁ₜ = D₂ₜ/)).toBeAttached();
});
