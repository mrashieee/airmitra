import { test as base, expect, type Page } from "@playwright/test";

export type ConsoleCapture = {
  messages: string[];
};

/**
 * Collects console messages and uncaught page errors for every test and
 * attaches them to the test result so CI can upload them on failure.
 */
export const test = base.extend<{ consoleCapture: ConsoleCapture }>({
  consoleCapture: async ({ page }, runTest, testInfo) => {
    const messages: string[] = [];
    page.on("console", (message) => {
      messages.push(`[${message.type()}] ${message.text()}`);
    });
    page.on("pageerror", (error) => {
      messages.push(`[pageerror] ${error.message}`);
    });

    await runTest({ messages });

    await testInfo.attach("console-log", {
      body: messages.join("\n"),
      contentType: "text/plain",
    });
  },
});

export { expect };

const PROFILE_KEY = "airmitra.profile.v1";

/**
 * Seeds a completed household profile so tests start on Today instead of the
 * onboarding flow. Mirrors createDefaultProfile() with a stable language.
 */
export async function seedProfile(
  page: Page,
  overrides: { language?: string } = {},
): Promise<void> {
  const profile = {
    version: 1,
    location: {
      stateCode: "DL",
      city: "New Delhi",
      lat: 28.6139,
      lon: 77.209,
    },
    family: [
      {
        id: "you",
        relation: "You",
        ageBand: "19-29",
        conditions: [],
        severity: "None",
      },
    ],
    home: {
      type: "Independent",
      cooking: ["LPG"],
      windows: "Mixed",
      cooling: ["Fans"],
      purifiers: "None",
      indoorSmoke: ["No smoking"],
      cleaning: ["Dry sweeping", "Wet mopping"],
      cleaningFrequency: "Daily",
      pets: false,
      plants: true,
      carpet: false,
      damp: false,
    },
    routine: {
      wake: "6:00 AM",
      sleep: "10:00 PM",
      work: "Office",
      commute: ["Bus"],
      exercise: "Morning walk",
      cookingTimes: ["Morning", "Evening"],
    },
    language: overrides.language ?? "English",
    largeText: false,
    completedAt: "2027-01-01T00:00:00.000Z",
  };

  await page.addInitScript(
    ([key, value]) => {
      try {
        window.localStorage.setItem(key, value);
      } catch {
        // Storage can be unavailable in restricted contexts.
      }
    },
    [PROFILE_KEY, JSON.stringify(profile)],
  );
}

export async function waitForReading(page: Page): Promise<void> {
  const hero = page.locator("section.weather-hero").first();
  await expect(hero).toBeVisible({ timeout: 30_000 });
  await expect(hero.getByText(/CPCB descriptor|Minimal impact/).first()).toBeVisible();
}
