import { useEffect, useState } from "react";
import { dict } from "./dictionary";
import { SiteCtx } from "./useSite";

const LANG_STORAGE_KEY = "maanaksetu-lang";
const SCALE_STORAGE_KEY = "maanaksetu-scale";

function clampScale(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) return 100;
  return Math.min(125, Math.max(87.5, num));
}

export function SiteProvider({ children }) {
  const [lang, setLangState] = useState("en");
  const [scale, setScaleState] = useState(100);

  // Restore saved preferences on client after hydration
  useEffect(() => {
    try {
      const savedLang = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (savedLang && dict[savedLang]) setLangState(savedLang);
      const savedScale = window.localStorage.getItem(SCALE_STORAGE_KEY);
      if (savedScale !== null) setScaleState(clampScale(savedScale));
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const setScale = (n) => {
    const next = clampScale(n);
    setScaleState(next);
    try {
      window.localStorage.setItem(SCALE_STORAGE_KEY, String(next));
    } catch {
      // Ignore storage restrictions
    }
  };

  const setLang = (code) => {
    setLangState(code);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, code);
    } catch {
      // Ignore storage restrictions
    }
  };

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    document.documentElement.style.fontSize = `${scale}%`;
  }, [scale]);

  return (
    <SiteCtx.Provider value={{ lang, setLang, t: dict[lang] ?? dict.en, scale, setScale }}>
      {children}
    </SiteCtx.Provider>
  );
}
