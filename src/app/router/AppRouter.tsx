import { lazy, Suspense, type ReactNode } from "react";
import { Route, Routes } from "react-router-dom";
import LazyFallback from "../../shared/components/LazyFallback";
import AppShell from "../layout/AppShell";

const AircraftListPage = lazy(
  () => import("../../features/fleet/pages/AircraftListPage")
);
const AircraftDetailPage = lazy(
  () => import("../../features/fleet/pages/AircraftDetailPage")
);
const AuthPage = lazy(() => import("../../features/auth/components/AuthPage"));

function withSuspense(node: ReactNode) {
  return <Suspense fallback={<LazyFallback fullHeight />}>{node}</Suspense>;
}

export function AppRouter() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={null} />
        <Route path="airplane" element={withSuspense(<AircraftListPage />)} />
        <Route
          path="airplane/:id"
          element={withSuspense(<AircraftDetailPage />)}
        />
        <Route path="auth" element={withSuspense(<AuthPage />)} />
      </Route>
    </Routes>
  );
}
