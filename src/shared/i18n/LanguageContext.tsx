import createCache from "@emotion/cache";
import { CacheProvider } from "@emotion/react";
import { createTheme, CssBaseline, ThemeProvider } from "@mui/material";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from "react";
import { prefixer } from "stylis";
import rtlPlugin from "stylis-plugin-rtl";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { setLanguage } from "../../features/settings/store/settingsSlice";
import i18n, {
  applyDocumentDirection,
  isRtlLanguage,
  LANGUAGE_STORAGE_KEY,
  type AppLanguage,
} from "./index";

const ltrCache = createCache({
  key: "muiltr",
});

const rtlCache = createCache({
  key: "muirtl",
  stylisPlugins: [prefixer, rtlPlugin],
});

interface LanguageContextValue {
  language: AppLanguage;
  isRtl: boolean;
  switchLanguage: (nextLang: AppLanguage) => void;
  toggleLanguage: () => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return ctx;
}

function buildTheme(isRtl: boolean) {
  const fontFamily = isRtl
    ? '"Vazirmatn", system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif'
    : 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';

  return createTheme({
    direction: isRtl ? "rtl" : "ltr",
    typography: {
      fontFamily,
    },
    palette: {
      mode: "dark",
      background: {
        default: "#0f1113",
        paper: "#1d1f20",
      },
      primary: {
        main: "#1976d2",
        light: "#42a5f5",
      },
      divider: "rgba(255, 255, 255, 0.08)",
      text: {
        primary: "rgba(255, 255, 255, 0.92)",
        secondary: "rgba(255, 255, 255, 0.55)",
      },
      grey: { A100: "#2a2d30" },
    },
    shape: {
      borderRadius: 10,
    },
    transitions: {
      easing: {
        easeInOut: "cubic-bezier(0.4, 0, 0.2, 1)",
      },
    },
  });
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const language = useAppSelector((state) => state.settings.language) ?? "en";

  useEffect(() => {
    applyDocumentDirection(language);
    if (i18n.language !== language) {
      void i18n.changeLanguage(language);
    }
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      // Ignore storage errors
    }
  }, [language]);

  const switchLanguage = useCallback(
    (nextLang: AppLanguage) => {
      if (nextLang === language) return;
      applyDocumentDirection(nextLang);
      void i18n.changeLanguage(nextLang);
      dispatch(setLanguage(nextLang));

      requestAnimationFrame(() => {
        window.dispatchEvent(new Event("resize"));
      });
    },
    [dispatch, language]
  );

  const toggleLanguage = useCallback(() => {
    switchLanguage(language === "fa" ? "en" : "fa");
  }, [language, switchLanguage]);

  const isRtl = isRtlLanguage(language);
  const theme = useMemo(() => buildTheme(isRtl), [isRtl]);
  const emotionCache = isRtl ? rtlCache : ltrCache;

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      isRtl,
      switchLanguage,
      toggleLanguage,
    }),
    [language, isRtl, switchLanguage, toggleLanguage]
  );

  return (
    <LanguageContext.Provider value={value}>
      <CacheProvider value={emotionCache}>
        <ThemeProvider theme={theme}>
          <CssBaseline />
          {children}
        </ThemeProvider>
      </CacheProvider>
    </LanguageContext.Provider>
  );
}
