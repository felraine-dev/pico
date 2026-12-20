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
  EmptyState,
} from "@/components/layout/Layout";
import { Auth } from "@/features/auth/Auth";
import { Landing } from "@/features/landing/Landing";
import { SettingsPage } from "@/features/settings/SettingsPage";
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
              path="dashboard"
              element={
                <>
                  <h1 className="text-3xl font-semibold">Dashboard</h1>
                  <EmptyState>
                    Your account is ready. Dashboard features are coming soon.
                  </EmptyState>
                </>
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
