import { Link, Navigate, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  Bell,
  Menu,
  LayoutDashboard,
  CircleUser,
  Inbox,
  Settings,
} from "lucide-react";
import { Popover } from "radix-ui";
import { useSyncExternalStore, type ReactNode } from "react";
import { useTheme } from "@/providers/ThemeProvider";
import { Button } from "@/components/ui/button";

function Logo() {
  return (
    <Link to="/" className="text-3xl font-bold tracking-[-.07em]">
      pico<span className="text-primary">.</span>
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
        {session ? (
          <Link to="/dashboard">Dashboard</Link>
        ) : (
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
  return <p role="status">Loading…</p>;
}
export function ErrorState({ message }: { message: string }) {
  return (
    <p role="alert" className="text-destructive">
      {message}
    </p>
  );
}
export function PageContainer({ children }: { children: ReactNode }) {
  return <main className="p-6 md:p-12">{children}</main>;
}
export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="panel p-10 mt-8 grid justify-items-center gap-4 text-center">
      <Inbox />
      {children}
    </div>
  );
}
function Sidebar() {
  return (
    <nav className="grid gap-10 p-6">
      <Logo />
      <div className="grid gap-2">
        {(
          [
            ["/dashboard", "Dashboard", LayoutDashboard],
            ["/settings", "Settings", Settings],
          ] as const
        ).map(([path, label, Icon]) => (
          <NavLink
            key={path}
            to={path}
            className="flex gap-3 items-center p-3 rounded-lg hover:bg-accent aria-[current=page]:bg-accent aria-[current=page]:font-semibold"
          >
            <Icon size={19} />
            {label}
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
      <Popover.Content className="panel" align="start">
        <Sidebar />
      </Popover.Content>
    </Popover.Root>
  );
}
function NotificationIndicator() {
  return (
    <Popover.Root>
      <Popover.Trigger aria-label="Notifications">
        <Bell size={20} />
      </Popover.Trigger>
      <Popover.Content className="panel p-4">No notifications</Popover.Content>
    </Popover.Root>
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
      <div className="ml-auto" />
      <NotificationIndicator />
      <ProfileMenu />
    </StickyHeader>
  );
}
export function ProtectedShell() {
  const { session } = useTheme();
  if (!session) return <Navigate replace to="/login" />;
  return (
    <div className="flex min-h-screen">
      <aside className="hidden md:block w-60 border-r">
        <Sidebar />
      </aside>
      <div className="flex-1 min-w-0">
        <AppHeader />
        <PageContainer>
          <Outlet />
        </PageContainer>
      </div>
    </div>
  );
}
