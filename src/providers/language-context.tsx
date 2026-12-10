'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Lang, TRANSLATIONS } from '../lib/translations';

interface LanguageContextType {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  t: (key: keyof typeof TRANSLATIONS.en) => string;
}

const LanguageContext = createContext<LanguageContextType>({
  lang: 'en',
  setLang: () => {},
  toggleLang: () => {},
  t: (key) => TRANSLATIONS.en[key] || String(key),
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>('en');
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    const saved = localStorage.getItem('bir_lang') as Lang | null;
    if (saved === 'bn' || saved === 'en') {
      setLangState(saved);
      document.documentElement.lang = saved;
    }
  }, []);

  const setLang = (nextLang: Lang) => {
    setLangState(nextLang);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bir_lang', nextLang);
      document.documentElement.lang = nextLang;
    }
  };

  const toggleLang = () => {
    setLang(lang === 'en' ? 'bn' : 'en');
  };

  // The interface is always English. The language toggle only switches article
  // content and AI chat replies, so `lang` is deliberately not used here.
  const t = (key: keyof typeof TRANSLATIONS.en): string => {
    return TRANSLATIONS.en[key] || String(key);
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
