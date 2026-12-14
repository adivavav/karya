"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
} from "react";

export type ThemeMode = "light" | "dark";
export type AppLang = "id" | "en";

interface PreferencesContextValue {
  theme: ThemeMode;
  lang: AppLang;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setLang: (lang: AppLang) => void;
  toggleLang: () => void;
}

const PREFS_EVENT = "karya-prefs-change";

function subscribePreferences(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(PREFS_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(PREFS_EVENT, handler);
  };
}

function getThemeSnapshot(): ThemeMode {
  try {
    const saved = window.localStorage.getItem("karya_theme");
    return saved === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

function getLangSnapshot(): AppLang {
  try {
    const saved = window.localStorage.getItem("karya_lang");
    return saved === "en" ? "en" : "id";
  } catch {
    return "id";
  }
}

const getServerTheme = (): ThemeMode => "light";
const getServerLang = (): AppLang => "id";

const PreferencesContext = createContext<PreferencesContextValue>({
  theme: "light",
  lang: "id",
  setTheme: () => {},
  toggleTheme: () => {},
  setLang: () => {},
  toggleLang: () => {},
});

export function PreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const theme = useSyncExternalStore(
    subscribePreferences,
    getThemeSnapshot,
    getServerTheme
  );
  const lang = useSyncExternalStore(
    subscribePreferences,
    getLangSnapshot,
    getServerLang
  );

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dataset.theme = theme;
  }, [theme, lang]);

  const setTheme = useCallback((next: ThemeMode) => {
    try {
      window.localStorage.setItem("karya_theme", next);
      window.dispatchEvent(new Event(PREFS_EVENT));
    } catch {
      // Ignore storage errors in restricted browsers
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(getThemeSnapshot() === "dark" ? "light" : "dark");
  }, [setTheme]);

  const setLang = useCallback((next: AppLang) => {
    try {
      window.localStorage.setItem("karya_lang", next);
      window.dispatchEvent(new Event(PREFS_EVENT));
    } catch {
      // Ignore storage errors in restricted browsers
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(getLangSnapshot() === "id" ? "en" : "id");
  }, [setLang]);

  return (
    <PreferencesContext.Provider
      value={{ theme, lang, setTheme, toggleTheme, setLang, toggleLang }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  return useContext(PreferencesContext);
}
