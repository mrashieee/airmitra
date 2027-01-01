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

  test("PWA manifest declares screenshots and working shortcuts", async ({
    page,
    request,
    consoleCapture,
  }) => {
    await seedProfile(page);

    const manifestResponse = await request.get("/manifest.webmanifest");
    expect(manifestResponse.ok()).toBeTruthy();
    const manifest = (await manifestResponse.json()) as {
      shortcuts?: Array<{ name: string; url: string }>;
      screenshots?: Array<{
        src: string;
        sizes: string;
        type: string;
        form_factor?: string;
      }>;
    };

    expect(manifest.shortcuts?.map((shortcut) => shortcut.name)).toEqual([
      "Today",
      "Ask",
      "Settings",
    ]);
    expect(manifest.screenshots?.length).toBeGreaterThanOrEqual(1);
    for (const screenshot of manifest.screenshots ?? []) {
      expect(screenshot.form_factor).toBe("narrow");
      expect(screenshot.type).toBe("image/jpeg");
      expect(screenshot.sizes).toBe("780x1688");
      const imageResponse = await request.get(screenshot.src);
      expect(imageResponse.ok()).toBeTruthy();
      expect(imageResponse.headers()["content-type"]).toContain("image/jpeg");
    }

    for (const shortcut of manifest.shortcuts ?? []) {
      await page.goto(shortcut.url);
      // Tab headings differ by viewport (mobile h1 is sr-only app title), so
      // assert the tab's own content below instead of a heading name.
      if (shortcut.name === "Today") {
        await expect(page.locator("section.weather-hero").first()).toBeVisible();
      } else if (shortcut.name === "Ask") {
        await expect(page.locator("form input").last()).toBeVisible();
      } else if (shortcut.name === "Settings") {
        await expect(page.locator('select:has(option[value="Hindi"])').first()).toBeVisible();
      }
    }
    expect(consoleCapture.messages).toEqual([]);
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
