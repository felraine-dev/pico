import { AppHeader, Logo, StickyHeader } from "./AppHeader";
import { useText } from "@/services/translate";
import { PicoLoader } from "@/components/common/PicoLoader";

import { Link, Navigate, NavLink, Outlet } from "react-router-dom";
import {
  Bell,
  Bookmark,
  Wallet,
  Calculator,
  ChartPie,
  ReceiptText,
  MessagesSquare,
  PanelLeftClose,
  PanelLeftOpen,
  ChartNoAxesCombined,
  Inbox,
} from "lucide-react";

import { useCallback, useState, type ReactNode } from "react";
import { useTheme } from "@/providers/ThemeProvider";
import { Button } from "@/components/ui/button";

export function PublicHeader() {
  const { session } = useTheme();
  return (
    <StickyHeader>
      <div className="wrap h-20 flex items-center gap-3 sm:gap-6">
        <Logo />
        <nav className="hidden md:flex gap-7 ml-8 text-sm">
          <a href="/#features">Coming soon</a>
          <a href="/#approach">Try the chart</a>
        </nav>
        <div className="ml-auto" />
        {!session && (
          <>
            <Link className="text-sm" to="/login">
              Log in
            </Link>
            <Button variant="outline" className="px-3" asChild>
              <Link to="/register">Get started</Link>
            </Button>
          </>
        )}
      </div>
    </StickyHeader>
  );
}
export function LoadingState() {
  return <PicoLoader />;
}
export function ErrorState({ message }: { message: string }) {
  return (
    <p role="alert" className="text-destructive">
      {message}
    </p>
  );
}
export function PageContainer({ children }: { children: ReactNode }) {
  return <main className="px-4 py-7 sm:px-7 lg:p-12">{children}</main>;
}
export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="panel p-10 mt-8 grid justify-items-center gap-4 text-center">
      <Inbox />
      {children}
    </div>
  );
}
function Sidebar({
  collapsed = false,
  toggle,
}: {
  collapsed?: boolean;
  toggle?: () => void;
}) {
  const tr = useText();

  return (
    <nav className={collapsed ? "grid gap-7 p-3" : "grid gap-10 p-6"}>
      <div
        className={
          collapsed
            ? "flex flex-col items-center gap-4"
            : "flex justify-between items-center"
        }
      >
        <Logo compact={collapsed} />
        {toggle && (
          <button
            aria-label={
              collapsed ? tr("Expand sidebar") : tr("Collapse sidebar")
            }
            aria-expanded={!collapsed}
            className="p-2 muted rounded-lg hover:bg-accent"
            onClick={toggle}
          >
            {collapsed ? (
              <PanelLeftOpen size={19} />
            ) : (
              <PanelLeftClose size={19} />
            )}
          </button>
        )}
      </div>
      <div className="grid gap-2">
        {(
          [
            ["/markets", "Markets", ChartNoAxesCombined],
            ["/watchlist", "Watchlist", Bookmark],
            ["/portfolios", "Portfolios", Wallet],
            ["/analytics", "Analytics", ChartPie],
            ["/planner", "Trade Planner", Calculator],
            ["/transactions", "Transactions", ReceiptText],
            ["/assistant", "Pico Assistant", MessagesSquare],
            ["/notifications", "Notifications", Bell],
          ] as const
        ).map(([path, label, Icon]) => (
          <NavLink
            key={path}
            aria-label={tr(label)}
            title={collapsed ? tr(label) : undefined}
            to={path}
            className="flex gap-3 items-center p-3 rounded-lg hover:bg-accent aria-[current=page]:bg-accent aria-[current=page]:font-semibold"
          >
            <Icon size={19} />
            {!collapsed && tr(label)}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
export function ProtectedShell() {
  const [collapsed, collapse] = useState(() => {
    try {
      return localStorage.getItem("pico.sidebar") === "closed";
    } catch {
      return false;
    }
  });
  function toggle() {
    collapse(!collapsed);
    try {
      localStorage.setItem("pico.sidebar", collapsed ? "open" : "closed");
    } catch {
      /* Still usable without persistence. */
    }
  }
  const [recent, setRecent] = useState<string[]>([]);
  const remember = useCallback(
    (symbol: string) =>
      setRecent((prev) =>
        [symbol, ...prev.filter((s) => s !== symbol)].slice(0, 4),
      ),
    [],
  );
  const { session } = useTheme();
  if (!session) return <Navigate replace to="/login" />;
  return (
    <div className="flex min-h-screen">
      <aside
        className={
          "hidden md:block shrink-0 border-r sticky top-0 h-screen overflow-y-auto transition-[width] " +
          (collapsed ? "w-18" : "w-60")
        }
      >
        <Sidebar collapsed={collapsed} toggle={toggle} />
      </aside>
      <div className="flex-1 min-w-0">
        <AppHeader Sidebar={Sidebar} />
        <PageContainer>
          <Outlet context={{ recent, remember }} />
        </PageContainer>
      </div>
    </div>
  );
}
