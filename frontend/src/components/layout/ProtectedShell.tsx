import { AppHeader } from "./AppHeader";
import { Logo } from "./HeaderFrame";
import { LoadingState, PageContainer } from "./Layout";
import { useText } from "@/services/translate";

import { Navigate, NavLink, Outlet } from "react-router-dom";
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
} from "lucide-react";

import { Suspense, useCallback, useState } from "react";
import { useTheme } from "@/providers/ThemeProvider";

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
export default function ProtectedShell() {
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
          <Suspense fallback={<LoadingState />}>
            <Outlet context={{ recent, remember }} />
          </Suspense>
        </PageContainer>
      </div>
    </div>
  );
}
