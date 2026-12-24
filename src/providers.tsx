import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

export type Theme = 'light' | 'dark';

/**
 * Shared with the pre-paint script in `index.html`, which reads the same key
 * so the first frame already carries the persisted theme.
 */
const THEME_STORAGE_KEY = 'theme';
const THEME_ATTRIBUTE = 'data-theme';
const DEFAULT_THEME: Theme = 'dark';

const isTheme = (value: unknown): value is Theme =>
  value === 'light' || value === 'dark';

const themeFromUrl = (): Theme | null => {
  const theme = new URLSearchParams(window.location.search).get('theme');
  return isTheme(theme) ? theme : null;
};

/**
 * Intlayer Studio and the website frame the IDE with `?theme=` and have their
 * own switch, so a second one inside the frame would only disagree with it.
 */
const IS_HOST_CONTROLLED =
  window.self !== window.top && themeFromUrl() !== null;

const readStoredTheme = (): Theme => {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return isTheme(stored) ? stored : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
};

/**
 * Swaps the theme with every CSS transition disabled for one frame, so
 * elements that animate their colors do not each fade at their own pace.
 */
const applyTheme = (theme: Theme): void => {
  const style = document.createElement('style');
  style.appendChild(
    document.createTextNode('*,*::before,*::after{transition:none!important}')
  );
  document.head.appendChild(style);

  document.documentElement.setAttribute(THEME_ATTRIBUTE, theme);
  document.documentElement.style.colorScheme = theme;

  // Forces a style recalculation before the override is lifted.
  window.getComputedStyle(document.body);
  setTimeout(() => document.head.removeChild(style), 1);
};

type ThemeContextValue = {
  theme: Theme;
  /** The page framing the IDE chooses the theme: hide the switch. */
  isHostControlled: boolean;
  setTheme: (theme: Theme) => void;
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

/**
 * Light/dark theme state persisted in `localStorage` and mirrored onto the
 * `data-theme` attribute of `<html>`.
 */
export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [theme, setThemeState] = useState<Theme>(
    () => themeFromUrl() ?? readStoredTheme()
  );

  const setTheme = useCallback((nextTheme: Theme) => {
    setThemeState(nextTheme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Storage may be unavailable (private mode, blocked site data).
    }
  }, []);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  // Follows theme changes made from another tab of the IDE.
  useEffect(() => {
    if (IS_HOST_CONTROLLED) return;
    const onStorage = (event: StorageEvent) => {
      if (event.key !== THEME_STORAGE_KEY) return;
      setThemeState(isTheme(event.newValue) ? event.newValue : DEFAULT_THEME);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({ isHostControlled: IS_HOST_CONTROLLED, theme, setTheme }),
    [theme, setTheme]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextValue => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within <ThemeProvider>');
  }
  return context;
};
