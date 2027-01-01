import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import tailwind from "@tailwindcss/vite";
export default defineConfig({
  site: process.env.SITE_URL || "https://example.com",
  integrations: [react()],
  vite: { plugins: [tailwind()] },
});
