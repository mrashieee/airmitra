import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AirMitra — Household Air Coach",
    short_name: "AirMitra",
    description:
      "What your family should do about the air today — for your people, your home, and your routine.",
    id: "/",
    start_url: "/",
    scope: "/",
    lang: "en",
    dir: "ltr",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f5f2e9",
    theme_color: "#0B3B36",
    categories: ["health", "weather", "lifestyle"],
    shortcuts: [
      {
        name: "Today",
        short_name: "Today",
        description: "Today's AQI, ventilation cue, forecast and household brief",
        url: "/?tab=today",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
        ],
      },
      {
        name: "Ask",
        short_name: "Ask",
        description: "Ask AirMitra about your household, rooms or times",
        url: "/?tab=ask",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
        ],
      },
      {
        name: "Settings",
        short_name: "Settings",
        description: "Home location, language, household profile and appearance",
        url: "/?tab=settings",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
        ],
      },
    ],
    screenshots: [
      {
        src: "/screenshots/today.jpg",
        sizes: "780x1688",
        type: "image/jpeg",
        form_factor: "narrow",
        label: "Today: AQI headline, reading basis, CPCB descriptor and source",
      },
      {
        src: "/screenshots/ask.jpg",
        sizes: "780x1688",
        type: "image/jpeg",
        form_factor: "narrow",
        label: "Ask AirMitra: grounded answers about your household",
      },
    ],
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
