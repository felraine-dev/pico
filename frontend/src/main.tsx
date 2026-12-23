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
import {
  ProtectedShell,
  PublicHeader,
  LoadingState,
} from "@/components/layout/Layout";
import { Auth } from "@/features/auth/Auth";
import { Landing } from "@/features/landing/Landing";
import { SettingsPage } from "@/features/settings/SettingsPage";
import { lazy, Suspense } from "react";
import { Explore } from "@/features/markets/Explore";
import { Portfolios, PortfolioPage } from "@/features/portfolio/Portfolio";
import { Intelligence } from "@/features/intelligence/Intelligence";
const Details = lazy(() =>
  import("@/features/markets/Details").then((m) => ({ default: m.Details })),
);
const Planner = lazy(() => import("@/features/planner/Planner"));
const query = new QueryClient();
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={query}>
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route
            element={
              <>
                <PublicHeader />
                <Outlet />
              </>
            }
          >
            <Route index element={<Landing />} />
            <Route path="login" element={<Auth />} />
            <Route path="register" element={<Auth signup />} />
          </Route>
          <Route element={<ProtectedShell />}>
            <Route
              path="planner"
              element={
                <Suspense fallback={<LoadingState />}>
                  <Planner />
                </Suspense>
              }
            />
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
            <Route
              path="markets/:symbol"
              element={
                <Suspense fallback={<LoadingState />}>
                  <Details />
                </Suspense>
              }
            />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate replace to="/" />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  </QueryClientProvider>,
);
