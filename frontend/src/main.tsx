import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
} from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@/providers/ThemeProvider";
import { PublicHeader, LoadingState } from "@/components/layout/Layout";
import { Landing } from "@/features/landing/Landing";
import { lazy, Suspense } from "react";
const ProtectedShell = lazy(() => import("@/components/layout/ProtectedShell"));
const Auth = lazy(() =>
  import("@/features/auth/Auth").then((m) => ({ default: m.Auth })),
);
const SettingsPage = lazy(() =>
  import("@/features/settings/SettingsPage").then((m) => ({
    default: m.SettingsPage,
  })),
);
const Explore = lazy(() =>
  import("@/features/markets/Explore").then((m) => ({ default: m.Explore })),
);
const portfolio = () => import("@/features/portfolio/Portfolio");
const Portfolios = lazy(() =>
  portfolio().then((m) => ({ default: m.Portfolios })),
);
const PortfolioPage = lazy(() =>
  portfolio().then((m) => ({ default: m.PortfolioPage })),
);
const Intelligence = lazy(() =>
  import("@/features/intelligence/Intelligence").then((m) => ({
    default: m.Intelligence,
  })),
);
const Details = lazy(() =>
  import("@/features/markets/Details").then((m) => ({ default: m.Details })),
);
const Planner = lazy(() => import("@/features/planner/Planner"));
const query = new QueryClient();
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={query}>
    <BrowserRouter>
      <ThemeProvider>
        <Routes>
          <Route
            element={
              <>
                <PublicHeader />
                <Suspense fallback={<LoadingState />}>
                  <Outlet />
                </Suspense>
              </>
            }
          >
            <Route index element={<Landing />} />
            <Route path="login" element={<Auth />} />
            <Route path="register" element={<Auth signup />} />
          </Route>
          <Route
            element={
              <Suspense fallback={<LoadingState />}>
                <ProtectedShell />
              </Suspense>
            }
          >
            <Route path="planner" element={<Planner />} />
            <Route path="dashboard" element={<Explore dashboard />} />
            <Route
              path="analytics"
              element={<PortfolioPage view="analytics" />}
            />
            <Route path="markets" element={<Explore />} />
            <Route path="portfolios" element={<Portfolios />} />
            <Route path="portfolios/:id" element={<PortfolioPage />} />
            <Route
              path="transactions"
              element={<PortfolioPage view="transactions" />}
            />
            {(["watchlist", "assistant", "notifications"] as const).map(
              (page) => (
                <Route
                  key={page}
                  path={page}
                  element={<Intelligence page={page} />}
                />
              ),
            )}
            <Route path="markets/:symbol" element={<Details />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate replace to="/" />} />
        </Routes>
      </ThemeProvider>
    </BrowserRouter>
  </QueryClientProvider>,
);
