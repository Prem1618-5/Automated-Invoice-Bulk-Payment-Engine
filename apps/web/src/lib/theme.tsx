import { Moon, Sun } from "lucide-react";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useT } from "../i18n";

export type Theme = "light" | "dark";
const KEY = "arad.theme";

interface ThemeCtx {
  theme: Theme;
  setTheme: (t: Theme) => void;
  toggle: () => void;
}

const Ctx = createContext<ThemeCtx>({ theme: "light", setTheme: () => {}, toggle: () => {} });

function readTheme(): Theme {
  try {
    return localStorage.getItem(KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(readTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (meta) meta.content = theme === "dark" ? "#0B0D0C" : "#F6F7F4";
    try {
      localStorage.setItem(KEY, theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  const setTheme = (t: Theme) => setThemeState(t);
  const toggle = () => setThemeState((p) => (p === "light" ? "dark" : "light"));

  return <Ctx.Provider value={{ theme, setTheme, toggle }}>{children}</Ctx.Provider>;
}

export const useTheme = () => useContext(Ctx);

/** Compact pill toggle (Light / Dark) for Login and Dashboard headers. */
export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, toggle } = useTheme();
  const t = useT();
  const isLight = theme === "light";
  if (compact) {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-label={t(isLight ? "theme.switchToDark" : "theme.switchToLight")}
        title={t(isLight ? "theme.switchToDark" : "theme.switchToLight")}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-text shadow-[var(--shadow-card)] transition-colors hover:bg-surface-2"
      >
        {isLight ? <Moon size={18} strokeWidth={1.85} /> : <Sun size={18} strokeWidth={1.85} />}
      </button>
    );
  }
  return (
    <div className="inline-flex rounded-full border border-line bg-surface p-1 shadow-[var(--shadow-card)]" role="group" aria-label={t("theme.label")}>
      <button
        type="button"
        aria-pressed={isLight}
        onClick={() => !isLight && toggle()}
        className={`flex min-h-9 items-center gap-1.5 rounded-full px-3 text-cap font-semibold transition-colors ${isLight ? "bg-text text-bg" : "text-muted"}`}
      >
        <Sun size={15} strokeWidth={2} />
        {t("theme.light")}
      </button>
      <button
        type="button"
        aria-pressed={!isLight}
        onClick={() => isLight && toggle()}
        className={`flex min-h-9 items-center gap-1.5 rounded-full px-3 text-cap font-semibold transition-colors ${!isLight ? "bg-text text-bg" : "text-muted"}`}
      >
        <Moon size={15} strokeWidth={2} />
        {t("theme.dark")}
      </button>
    </div>
  );
}
