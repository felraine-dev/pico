import {
  useState,
  memo,
  useSyncExternalStore,
  type ComponentType,
  type ReactNode,
} from "react";
import { Link, NavLink } from "react-router-dom";
import { Bell, Menu, CircleUser, Settings } from "lucide-react";
import { Popover } from "radix-ui";
import { useInbox } from "@/features/intelligence/data";
import { useTheme } from "@/providers/ThemeProvider";
import { useText } from "@/services/translate";
import { Button } from "@/components/ui/button";

export function Logo({ compact = false }: { compact?: boolean }) {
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

export function StickyHeader({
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

type Props = { Sidebar: ComponentType };
function MobileNavigation({ Sidebar }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger aria-label="Menu" className="md:hidden">
        <Menu />
      </Popover.Trigger>
      <Popover.Content
        onClick={(e) => {
          if ((e.target as Element).closest("a")) setOpen(false);
        }}
        className="panel max-h-[80dvh] overflow-y-auto"
        align="start"
      >
        <Sidebar />
      </Popover.Content>
    </Popover.Root>
  );
}
function NotificationIndicator() {
  const tr = useText();

  const count =
    useInbox(20000).data?.notices?.filter((n) => !n.seen).length ?? 0;
  return (
    <Link
      to="/notifications"
      className="relative"
      aria-label={
        count ? count + tr(" unread notifications") : tr("Open notifications")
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
  const tr = useText();

  const { session, logout, busy } = useTheme();
  return (
    <Popover.Root>
      <Popover.Trigger aria-label={tr("Profile")}>
        <CircleUser />
      </Popover.Trigger>
      <Popover.Content
        align="end"
        className="panel grid gap-3 p-4 w-64 max-w-[90vw] [overflow-wrap:anywhere]"
      >
        <strong>{session?.user.fullName}</strong>
        <span className="muted text-sm">{session?.user.email}</span>
        <Popover.Close asChild>
          <NavLink
            className="flex items-center gap-3 rounded-lg p-3 hover:bg-accent aria-[current=page]:bg-accent"
            to="/settings"
          >
            <Settings size={18} className="text-primary" />
            {tr("Settings")}
          </NavLink>
        </Popover.Close>
        <Button disabled={busy} onClick={() => logout()}>
          {tr("Log out")}
        </Button>
      </Popover.Content>
    </Popover.Root>
  );
}
export const AppHeader = memo(function AppHeader({ Sidebar }: Props) {
  return (
    <StickyHeader className="app-header flex items-center gap-5 p-5 border-b">
      <MobileNavigation Sidebar={Sidebar} />
      <div className="md:hidden">
        <Logo />
      </div>
      <div className="ml-auto" />
      <NotificationIndicator />
      <ProfileMenu />
    </StickyHeader>
  );
});
