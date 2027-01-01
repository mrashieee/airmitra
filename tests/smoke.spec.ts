import { expect, seedProfile, test, waitForReading } from "./fixtures";

test.describe("AirMitra smoke", () => {
  test("Today shows the AQI headline and source details", async ({ page }) => {
    await seedProfile(page);
    await page.goto("/");

    await expect(page).toHaveTitle(/AirMitra/);
    await waitForReading(page);

    const hero = page.locator("section.weather-hero").first();
    const headline = hero.locator("span.tabular").first();
    await expect(headline).toHaveText(/^\d{1,3}$/);

    await expect(hero).toContainText(/Median of|Single official station|CAMS model estimate/);
    await expect(hero).toContainText(/CPCB descriptor:/);
    await expect(hero).toContainText(/Source reports:/);

    // The reading-basis link resolves to an official/model source.
    const sourceLink = hero.locator("a", {
      hasText: /CPCB NAQI|Open-Meteo CAMS/,
    });
    await expect(sourceLink).toHaveAttribute(
      "href",
      /airquality\.cpcb\.gov\.in|open-meteo\.com/,
    );
  });

  test("switching language in Settings updates the interface", async ({
    page,
  }) => {
    await seedProfile(page);
    await page.goto("/");
    await waitForReading(page);

    await page.getByRole("button", { name: "Settings", exact: true }).click();

    const languageSelect = page
      .locator('select:has(option[value="Hindi"])')
      .first();
    await expect(languageSelect).toHaveValue("English");
    await languageSelect.selectOption("Hindi");

    await expect(languageSelect).toHaveValue("Hindi");
    await expect(
      page.getByRole("heading", { name: "पसंदीदा भाषा" }),
    ).toBeVisible();
    await expect(page.locator("footer")).toContainText(
      "हिन्दी · किसी व्यक्ति द्वारा समीक्षित",
    );
  });

  test("Ask submits a question and renders an answer", async ({ page }) => {
    await seedProfile(page);
    await page.goto("/");
    await waitForReading(page);

    await page.getByRole("button", { name: "Ask", exact: true }).click();

    const input = page.locator("form input").last();
    await expect(input).toBeVisible();
    await input.fill("Is it safe to open the windows today?");

    const askResponse = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/ask") &&
        response.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Send", exact: true }).click();
    const response = await askResponse;
    expect(response.status()).toBe(200);

    const payload = (await response.json()) as {
      answer?: string;
      source?: string;
    };
    expect(payload.answer?.length ?? 0).toBeGreaterThan(10);
    expect(["ai", "template"]).toContain(payload.source);

    await expect(
      page.getByText("Is it safe to open the windows today?"),
    ).toBeVisible();
    const answerBubble = page
      .locator("div.max-w-\\[92\\%\\]")
      .filter({ hasText: payload.answer! })
      .last();
    await expect(answerBubble).toBeVisible();
  });
});
