export const languages = {
  en: "English",
  hi: "हिन्दी",
  es: "Español",
  pt: "Português",
  fr: "Français",
  de: "Deutsch",
  id: "Bahasa Indonesia",
  ar: "العربية",
  bn: "বাংলা",
  ta: "தமிழ்",
  te: "తెలుగు",
  mr: "मराठी",
  gu: "ગુજરાતી",
  ml: "മലയാളം",
  kn: "ಕನ್ನಡ",
};
export const fallback = (catalog, locale, key, original) =>
  catalog[locale]?.[key] || original;
export const direction = (locale) => (locale === "ar" ? "rtl" : "ltr");
