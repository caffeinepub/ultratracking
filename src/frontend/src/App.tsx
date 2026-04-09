import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import {
  Outlet,
  RouterProvider,
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
} from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "./hooks/useBackend";
import CalibrationPage from "./pages/CalibrationPage";
import CustomerDetailPage from "./pages/CustomerDetailPage";
import CustomersPage from "./pages/CustomersPage";
import DashboardPage from "./pages/DashboardPage";
import DeviceDetailPage from "./pages/DeviceDetailPage";
import DevicesPage from "./pages/DevicesPage";
import LoginPage from "./pages/LoginPage";

// Auth guard component
function AuthGuard({ children }: { children: React.ReactNode }) {
  const { identity, isInitializing } = useInternetIdentity();

  useEffect(() => {
    if (!isInitializing && !identity) {
      void router.navigate({ to: "/login" });
    }
  }, [identity, isInitializing]);

  if (isInitializing) return null;
  if (!identity) return null;
  return <>{children}</>;
}

// Admin guard component
function AdminGuard({ children }: { children: React.ReactNode }) {
  const { isAdmin, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && !isAdmin) {
      void router.navigate({ to: "/dashboard" });
    }
  }, [isAdmin, isLoading]);

  if (isLoading) return null;
  if (!isAdmin) return null;
  return <>{children}</>;
}

// Root route
const rootRoute = createRootRoute({
  component: Outlet,
});

// Login route
const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  component: LoginPage,
});

// Index redirect
const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  beforeLoad: () => {
    throw redirect({ to: "/dashboard" });
  },
  component: () => null,
});

// Dashboard
const dashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dashboard",
  component: () => (
    <AuthGuard>
      <DashboardPage />
    </AuthGuard>
  ),
});

// Devices list
const devicesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/devices",
  component: () => (
    <AuthGuard>
      <DevicesPage />
    </AuthGuard>
  ),
});

// Device detail
const deviceDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/devices/$deviceId",
  component: () => (
    <AuthGuard>
      <DeviceDetailPage />
    </AuthGuard>
  ),
});

// Customers list (admin only)
const customersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/customers",
  component: () => (
    <AuthGuard>
      <AdminGuard>
        <CustomersPage />
      </AdminGuard>
    </AuthGuard>
  ),
});

// Customer detail (admin only)
const customerDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/customers/$customerId",
  component: () => (
    <AuthGuard>
      <AdminGuard>
        <CustomerDetailPage />
      </AdminGuard>
    </AuthGuard>
  ),
});

// Calibration (admin only) — supports optional deviceId param
const calibrationRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/calibration",
  component: () => (
    <AuthGuard>
      <AdminGuard>
        <CalibrationPage />
      </AdminGuard>
    </AuthGuard>
  ),
});

const calibrationDeviceRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/calibration/$deviceId",
  component: () => (
    <AuthGuard>
      <AdminGuard>
        <CalibrationPage />
      </AdminGuard>
    </AuthGuard>
  ),
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  loginRoute,
  dashboardRoute,
  devicesRoute,
  deviceDetailRoute,
  customersRoute,
  customerDetailRoute,
  calibrationRoute,
  calibrationDeviceRoute,
]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return <RouterProvider router={router} />;
}
