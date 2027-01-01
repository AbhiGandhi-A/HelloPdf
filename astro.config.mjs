import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import tailwind from "@tailwindcss/vite";

const fallbackSite = "https://example.com";
const configuredSite = process.env.SITE_URL?.trim();
let site = fallbackSite;

if (configuredSite) {
  try {
    site = new URL(configuredSite).toString();
  } catch {
    console.warn(
      `[config] Invalid SITE_URL "${configuredSite}". Falling back to ${fallbackSite}.`,
    );
  }
}

export default defineConfig({
  site,
  integrations: [react()],
  vite: { plugins: [tailwind()] },
});
