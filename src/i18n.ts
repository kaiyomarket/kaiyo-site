// Langues du site Kaiyo. Le français est la langue par défaut.
export const locales = ["fr", "es", "it", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "fr";

export const localeNames: Record<Locale, string> = {
  fr: "Français",
  es: "Español",
  it: "Italiano",
  en: "English",
};

export const hasLocale = (value: string): value is Locale =>
  (locales as readonly string[]).includes(value);
