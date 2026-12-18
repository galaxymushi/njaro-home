import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import type { Lang } from '../lib/i18n';

interface AppContextType {
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  lang: Lang;
  setLang: (l: Lang) => void;
}

const AppContext = createContext<AppContextType>({ theme: 'light', toggleTheme: () => {}, lang: 'sw', setLang: () => {} });

export function AppProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => (localStorage.getItem('njaro-theme') as 'dark' | 'light') || 'light');
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem('njaro-lang') as Lang) || 'sw');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('njaro-theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('njaro-lang', lang);
  }, [lang]);

  const toggleTheme = () => setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  const setLang = (l: Lang) => setLangState(l);

  return (
    <AppContext.Provider value={{ theme, toggleTheme, lang, setLang }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
