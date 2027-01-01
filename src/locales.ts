import { languages } from "../server/languages.js";
import { publication } from "./publication";
export { languages };
export const entries = (publication.translations || []).filter(
  (t) =>
    Object.hasOwn(languages, t.locale) && t.locale !== "en" && t.value.trim(),
);
const required = [
  "title",
  "intro",
  "instructions",
  "privacy",
  "home",
  "open",
  "heading",
  "tools",
];
export function reviewed(slug: string) {
  return Object.keys(languages).filter((locale) =>
    required.every((k) =>
      entries.some((t) => t.locale === locale && t.key === slug + "." + k),
    ),
  );
}
export function alternateLinks(slug: string) {
  return ["en", ...reviewed(slug)].map((locale) => ({
    locale,
    path: "/" + (locale === "en" ? "" : locale + "/") + slug + "/",
  }));
}
