import { useSyncExternalStore, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTheme } from "@/providers/ThemeProvider";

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
