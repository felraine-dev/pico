import { Logo, StickyHeader } from "./HeaderFrame";
import { PicoLoader } from "@/components/common/PicoLoader";
import { Link } from "react-router-dom";
import { Inbox } from "lucide-react";
import type { ReactNode } from "react";
import { useTheme } from "@/providers/ThemeProvider";
import { Button } from "@/components/ui/button";

export function PublicHeader() {
  const { session } = useTheme();
  return (
    <StickyHeader>
      <div className="wrap h-20 flex items-center gap-3 sm:gap-6">
        <Logo />
        <nav className="hidden md:flex gap-7 ml-8 text-sm">
          <a href="/#features">Common questions</a>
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
