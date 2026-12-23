import { PicoLoader } from "@/components/common/PicoLoader";
import { useInbox } from "@/features/intelligence/data";
import { Link, Navigate, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  Bell,
  Bookmark,
  Wallet,
  Calculator,
  ChartPie,
  ReceiptText,
  MessagesSquare,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ChartNoAxesCombined,
  CircleUser,
  Inbox,
  Settings,
} from "lucide-react";
import { Popover } from "radix-ui";
import {
  useCallback,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useTheme } from "@/providers/ThemeProvider";
import { Button } from "@/components/ui/button";

function Logo({ compact = false }: { compact?: boolean }) {
  const { session } = useTheme();
  return (
    <Link
      aria-label="Pico"
      title={session ? "Pico home" : "Pico"}
      to={session ? "/dashboard" : "/"}
      className="text-3xl font-bold tracking-[-.07em]"
    >
      {compact ? "p" : "pico"}
      <span className="text-primary">.</span>
    </Link>
  );
}
function subscribeToScroll(update: () => void) {
  window.addEventListener("scroll", update, { passive: true });
  return () => window.removeEventListener("scroll", update);
}

function StickyHeader({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const scrolled = useSyncExternalStore(
    subscribeToScroll,
    () => window.scrollY > 0,
  );
  return (
    <header
      className={`top-bar sticky top-0 z-30 ${className}`}
      data-scrolled={scrolled}
    >
      {children}
    </header>
  );
}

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
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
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
            ["/settings", "Settings", Settings],
          ] as const
        ).map(([path, label, Icon]) => (
          <NavLink
            key={path}
            aria-label={label}
            title={collapsed ? label : undefined}
            to={path}
            className="flex gap-3 items-center p-3 rounded-lg hover:bg-accent aria-[current=page]:bg-accent aria-[current=page]:font-semibold"
          >
            <Icon size={19} />
            {!collapsed && label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
function MobileNavigation() {
  const { pathname } = useLocation();
  return (
    <Popover.Root key={pathname}>
      <Popover.Trigger aria-label="Menu" className="md:hidden">
        <Menu />
      </Popover.Trigger>
      <Popover.Content
        className="panel max-h-[80dvh] overflow-y-auto"
        align="start"
      >
        <Sidebar />
      </Popover.Content>
    </Popover.Root>
  );
}
function NotificationIndicator() {
  const count =
    useInbox(20000).data?.notices?.filter((n) => !n.seen).length ?? 0;
  return (
    <Link
      to="/notifications"
      className="relative"
      aria-label={
        count ? count + " unread notifications" : "Open notifications"
      }
    >
      <Bell size={20} />
      {count > 0 && (
        <span className="absolute -right-2 -top-2 rounded-full px-1 text-xs bg-primary text-primary-foreground">
          {count}
        </span>
      )}
    </Link>
  );
}
function ProfileMenu() {
  const { session, logout, busy } = useTheme();
  return (
    <Popover.Root>
      <Popover.Trigger aria-label="Profile">
        <CircleUser />
      </Popover.Trigger>
      <Popover.Content
        align="end"
        className="panel grid gap-3 p-4 max-w-64 break-all"
      >
        <strong>{session?.user.fullName}</strong>
        {session?.user.email}
        <Button disabled={busy} onClick={() => logout()}>
          Log out
        </Button>
      </Popover.Content>
    </Popover.Root>
  );
}
function AppHeader() {
  return (
    <StickyHeader className="flex items-center gap-5 p-5 border-b">
      <MobileNavigation />
      <div className="md:hidden">
        <Logo />
      </div>
      <div className="ml-auto" />
      <NotificationIndicator />
      <ProfileMenu />
    </StickyHeader>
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
        <AppHeader />
        <PageContainer>
          <Outlet context={{ recent, remember }} />
        </PageContainer>
      </div>
    </div>
  );
}
