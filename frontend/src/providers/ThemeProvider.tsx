import {
  createContext,
  useContext,
  useState,
  useLayoutEffect,
  type ReactNode,
} from "react";
import { request, type Theme, type Session } from "@/services/api";
const Context = createContext<{
  theme: Theme;
  change: (value: Theme) => void;
  busy: boolean;
  session: Session | null;
  start: (s: Session) => void;
  logout: (expired?: boolean) => void;
  expired: boolean;
} | null>(null);
export function useTheme() {
  const state = useContext(Context);
  if (!state) throw Error("Missing ThemeProvider");
  return state;
}
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, set] = useState(
    document.documentElement.dataset.theme as Theme,
  );
  const [session, save] = useState<Session | null>(null);
  const [expired, mark] = useState(false);
  const [busy, pending] = useState(false);
  const [error, report] = useState("");
  function logout(timeout = false) {
    save(null);
    mark(timeout);
  }
  function start(s: Session) {
    save(s);
    mark(false);
    set(s.user.theme);
    report("");
  }
  useLayoutEffect(() => {
    if (session || document.documentElement.dataset.savedTheme) return;
    const scheme = window.matchMedia("(prefers-color-scheme: light)");
    const sync = () => set(scheme.matches ? "sage" : "midnight");
    sync();
    scheme.addEventListener("change", sync);
    return () => scheme.removeEventListener("change", sync);
  }, [session]);
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    if (!session || busy) return;
    document.documentElement.dataset.savedTheme = "true";
    try {
      localStorage.setItem("pico.theme", theme);
    } catch {
      report("Browser storage unavailable.");
    }
  }, [theme, session, busy]);
  useLayoutEffect(() => {
    if (!session) return;
    const id = setTimeout(
      () => logout(true),
      Date.parse(session.expiresAt) - Date.now(),
    );
    return () => clearTimeout(id);
  }, [session]);
  async function change(value: Theme) {
    if (!session || busy || value === theme) return;
    report("");
    set(value);
    pending(true);
    try {
      await request("/users/preferences", { theme: value }, session.token);
    } catch (e) {
      set(theme);
      if (e instanceof Error && e.message === "Session expired.") logout(true);
      else report("Could not save theme. Try again.");
    } finally {
      pending(false);
    }
  }
  return (
    <Context.Provider
      value={{ theme, change, busy, session, start, logout, expired }}
    >
      {error && <p role="alert">{error}</p>}
      {children}
    </Context.Provider>
  );
}
