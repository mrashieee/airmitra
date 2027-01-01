import AxeBuilder from "@axe-core/playwright";
import { expect, seedProfile, test, waitForReading } from "./fixtures";

// Audit the settled UI: entrance animations use opacity and would otherwise
// be sampled mid-fade on slower CI machines.
test.use({ reducedMotion: "reduce" });

async function blockingViolations(page: import("@playwright/test").Page) {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations
    .filter(
      (violation) =>
        violation.impact === "serious" || violation.impact === "critical",
    )
    .map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      nodes: violation.nodes.map((node) => node.target.join(" ")),
    }));
}

async function activeElementInfo(
  page: import("@playwright/test").Page,
): Promise<{
  tag: string;
  text: string;
  pressed: string | null;
  outline: string;
} | null> {
  return page.evaluate(() => {
    const element = document.activeElement;
    if (!(element instanceof HTMLElement)) return null;
    const style = getComputedStyle(element);
    return {
      tag: element.tagName,
      text: (
        element.innerText ||
        element.getAttribute("aria-label") ||
        ""
      )
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 80),
      pressed: element.getAttribute("aria-pressed"),
      outline: `${style.outlineStyle} ${style.outlineWidth}`,
    };
  });
}

async function tabUntil(
  page: import("@playwright/test").Page,
  match: (info: NonNullable<Awaited<ReturnType<typeof activeElementInfo>>>) => boolean,
  maxTabs = 300,
) {
  for (let index = 0; index < maxTabs; index += 1) {
    await page.keyboard.press("Tab");
    const info = await activeElementInfo(page);
    if (info && match(info)) return info;
  }
  throw new Error(`No matching focused element after ${maxTabs} Tab presses`);
}

test.describe("AirMitra accessibility", () => {
  test("Today has no serious or critical violations in light, dark and large text", async ({
    page,
  }) => {
    await seedProfile(page);
    await page.goto("/");
    await waitForReading(page);

    const html = page.locator("html");
    await expect(html).not.toHaveClass(/\bdark\b/);
    await expect(html).not.toHaveClass(/large-text/);
    expect(await blockingViolations(page)).toEqual([]);

    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await page.getByRole("button", { name: "Dark", exact: true }).click();
    await expect(html).toHaveClass(/\bdark\b/);
    await page.getByRole("button", { name: "Today", exact: true }).first().click();
    await waitForReading(page);
    expect(await blockingViolations(page)).toEqual([]);

    await page.getByRole("button", { name: "Settings", exact: true }).first().click();
    await page.getByRole("button", { name: "Larger text", exact: true }).click();
    await expect(html).toHaveClass(/large-text/);
    await page.getByRole("button", { name: "Today", exact: true }).first().click();
    await waitForReading(page);
    expect(await blockingViolations(page)).toEqual([]);
  });

  test("setup flow is completable with the keyboard only and visible focus", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByText("Choose your language")).toBeVisible();

    let focused = await tabUntil(
      page,
      (info) => info.tag === "BUTTON" && info.pressed !== null,
    );
    expect(focused.outline).not.toBe("none 0px");
    await page.keyboard.press("Enter");

    focused = await tabUntil(
      page,
      (info) => info.tag === "BUTTON" && /^Continue$/.test(info.text),
    );
    expect(focused.outline).not.toBe("none 0px");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(400);

    for (let step = 0; step < 10; step += 1) {
      if ((await page.locator("nav").count()) > 0) break;
      focused = await tabUntil(
        page,
        (info) =>
          info.tag === "BUTTON" && /^(Next|Finish)$/.test(info.text),
      );
      expect(focused.outline).not.toBe("none 0px");
      await page.keyboard.press("Enter");
      await page.waitForTimeout(400);
    }

    await expect(page.locator("nav:visible").first()).toBeVisible();
    await expect(page.locator("section.weather-hero").first()).toBeVisible();
    await expect(page.getByText("Choose your language")).toHaveCount(0);
  });
});
