import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./locales/en.json";
import fa from "./locales/fa.json";

export type AppLanguage = "en" | "fa";

export const LANGUAGE_STORAGE_KEY = "ase:language";

export function isRtlLanguage(lang: AppLanguage): boolean {
  return lang === "fa";
}

export function getStoredLanguage(): AppLanguage {
  try {
    // Prefer redux-persist stored settings first so reload matches persisted state immediately.
    const persisted = window.localStorage.getItem("persist:ase-settings");
    if (persisted) {
      const parsed = JSON.parse(persisted) as { language?: string };
      if (parsed.language) {
        const lang = JSON.parse(parsed.language);
        if (lang === "fa" || lang === "en") {
          return lang;
        }
      }
    }
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved === "fa" || saved === "en") {
      return saved;
    }
  } catch {
    // Ignore storage access errors in restricted browsing modes.
  }
  return "en";
}

export function applyDocumentDirection(lang: AppLanguage): void {
  if (typeof document === "undefined") return;
  const dir = isRtlLanguage(lang) ? "rtl" : "ltr";
  document.documentElement.lang = lang;
  document.documentElement.dir = dir;
}

const initialLanguage = getStoredLanguage();
applyDocumentDirection(initialLanguage);

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    fa: { translation: fa },
  },
  lng: initialLanguage,
  fallbackLng: "en",
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
