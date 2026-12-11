import { lazy, Suspense, useEffect, useMemo, type ReactNode } from "react";
import {
  AirplanemodeActive,
  HomeOutlined,
  Layers,
  Login as LoginIcon,
  Public as PublicIcon,
  Route as RouteIcon,
  Settings,
  Tune as TuneIcon,
} from "@mui/icons-material";
import {
  Avatar,
  Box,
  createTheme,
  CssBaseline,
  ThemeProvider,
  keyframes,
} from "@mui/material";
import { BrowserRouter, Route, Routes, useNavigate } from "react-router-dom";
import { Provider } from "react-redux";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster, toast } from "sonner";
import { store } from "./store";
import { useAppDispatch, useAppSelector } from "./store/hooks";
import { setMapProjection } from "./store/settingsSlice";
import { queryClient } from "./services/queryClient";
import AppShell from "./components/layout/AppShell";
import {
  SidebarProvider,
  type SidebarItemConfig,
} from "./components/utils/Sidebar/SidebarProvider";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { AircraftProvider } from "./pages/Home/components/AircraftLayer/context/AircraftContext";
import {
  LiveAircraftProvider,
  useLiveAircraftEngine,
  useLiveAircraftStatus,
} from "./pages/Home/components/AircraftLayer/context/LiveAircraftContext";
import { MapLayersProvider } from "./pages/Home/context/MapLayersContext";
import {
  SpatialFilterProvider,
  useSpatialFilter,
} from "./pages/Home/context/SpatialFilterContext";

const SettingsPanel = lazy(() => import("./pages/Settings/SettingsPanel"));
const TracksPanel = lazy(
  () => import("./pages/Home/components/AircraftLayer/components/TracksPanel/TracksPanel")
);
const LayersPanel = lazy(
  () => import("./pages/Home/components/LayersPanel/LayersPanel")
);
const AdvancedFilterPanel = lazy(
  () => import("./pages/Home/components/AdvancedFilterPanel/AdvancedFilterPanel")
);
const AircraftListPage = lazy(() => import("./pages/Aircraft/AircraftListPage"));
const AircraftDetailPage = lazy(() => import("./pages/Aircraft/AircraftDetailPage"));
const AuthPage = lazy(() => import("./pages/Auth/AuthPage"));

const spinOrbit = keyframes`
  to {
    transform: rotate(360deg);
  }
`;

function LazyFallback({ fullHeight = false }: { fullHeight?: boolean }) {
  return (
    <Box
      role="status"
      aria-label="Loading"
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        height: fullHeight ? "100%" : 120,
      }}
    >
      <Box
        sx={{
          position: "relative",
          width: 28,
          height: 28,
          display: "grid",
          placeItems: "center",
        }}
      >
        <Box
          component="svg"
          viewBox="0 0 32 32"
          fill="none"
          sx={{
            width: 28,
            height: 28,
            animation: `${spinOrbit} 0.9s linear infinite`,
            "@media (prefers-reduced-motion: reduce)": {
              animation: "none",
            },
          }}
        >
          <circle
            cx="16"
            cy="16"
            r="13"
            stroke="rgba(255, 255, 255, 0.08)"
            strokeWidth="2"
          />
          <circle
            cx="16"
            cy="16"
            r="13"
            stroke="#38bdf8"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="24 60"
          />
        </Box>
      </Box>
    </Box>
  );
}

function withSuspense(node: ReactNode, fullHeight = false) {
  return <Suspense fallback={<LazyFallback fullHeight={fullHeight} />}>{node}</Suspense>;
}

const theme = createTheme({
  palette: {
    mode: "dark",
    background: {
      default: "#0f1113",
      paper: "#1d1f20",
    },
    primary: {
      main: "#1976d2",
      light: "#42a5f5",
    },
    divider: "rgba(255, 255, 255, 0.08)",
    text: {
      primary: "rgba(255, 255, 255, 0.92)",
      secondary: "rgba(255, 255, 255, 0.55)",
    },
    grey: { A100: "#2a2d30" },
  },
  shape: {
    borderRadius: 10,
  },
  transitions: {
    easing: {
      easeInOut: "cubic-bezier(0.4, 0, 0.2, 1)",
    },
  },
});

const settingsPanelNode = withSuspense(<SettingsPanel />);
const tracksPanelNode = withSuspense(<TracksPanel />);
const layersPanelNode = withSuspense(<LayersPanel />);
const advancedFilterPanelNode = withSuspense(<AdvancedFilterPanel />);

function AppContent() {
  const { user, isAuthenticated } = useAuth();
  const { hasActiveFilters } = useLiveAircraftStatus();
  const { clearAdvancedFilters } = useLiveAircraftEngine();
  const { hasSpatialFilter, clearShape } = useSpatialFilter();
  const isAnyFilterActive = isAuthenticated && (hasActiveFilters || hasSpatialFilter);
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const mapProjection = useAppSelector((state) => state.settings.mapProjection);
  const isGlobeActive = isAuthenticated && mapProjection === "globe";

  // Clear auth-gated filters if the user signs out
  useEffect(() => {
    if (!isAuthenticated) {
      if (hasActiveFilters) clearAdvancedFilters();
      if (hasSpatialFilter) clearShape();
    }
  }, [isAuthenticated, hasActiveFilters, hasSpatialFilter, clearAdvancedFilters, clearShape]);

  const sidebarConfig = useMemo<SidebarItemConfig[]>(() => {
    const userInitial = (user?.full_name || user?.email || "U").charAt(0).toUpperCase();

    return [
      {
        id: "home",
        textButton: "Home",
        position: "top",
        section: "pages",
        navigate: "/",
        tooltip: "Live Flight Map",
        icon: <HomeOutlined />,
      },
      {
        id: "airplane",
        textButton: "Airplane",
        position: "top",
        section: "pages",
        navigate: "/airplane",
        tooltip: "Fleet Directory",
        icon: <AirplanemodeActive />,
      },
      {
        id: "layers",
        textButton: "Layers",
        position: "top",
        section: "tools",
        allowedRoutes: ["/"],
        disabledTooltip: "Layers panel is only available on the Home map",
        component: layersPanelNode,
        icon: <Layers />,
      },
      {
        id: "tracks",
        textButton: "Tracks",
        position: "top",
        section: "tools",
        allowedRoutes: ["/"],
        disabledTooltip: "Tracks panel is only available on the Home map",
        component: tracksPanelNode,
        icon: <RouteIcon />,
      },
      {
        id: "filter",
        textButton: "Filter",
        position: "top",
        section: "tools",
        allowedRoutes: ["/"],
        disabledTooltip: "Advanced Filter is only available on the Home map",
        locked: !isAuthenticated,
        tooltip: !isAuthenticated
          ? "Advanced Filter (Sign in required)"
          : isAnyFilterActive
            ? "Advanced Filter (Active)"
            : "Advanced Filter",
        badgeDot: isAnyFilterActive,
        component: isAuthenticated ? advancedFilterPanelNode : undefined,
        onClick: !isAuthenticated
          ? () => {
              toast.info("Please sign in to access Advanced Filter", {
                action: {
                  label: "Sign In",
                  onClick: () => navigate("/auth"),
                },
              });
            }
          : undefined,
        icon: <TuneIcon />,
      },
      {
        id: "globe",
        textButton: "Globe",
        position: "top",
        section: "tools",
        allowedRoutes: ["/"],
        disabledTooltip: "Globe view is only available on the Home map",
        active: isGlobeActive,
        locked: !isAuthenticated,
        tooltip: !isAuthenticated
          ? "3D Globe View (Sign in required)"
          : isGlobeActive
            ? "Switch to Flat Map"
            : "Switch to 3D Globe",
        icon: <PublicIcon />,
        onClick: () => {
          if (!isAuthenticated) {
            toast.info("Please sign in to access 3D Globe view", {
              action: {
                label: "Sign In",
                onClick: () => navigate("/auth"),
              },
            });
            return;
          }
          dispatch(setMapProjection(isGlobeActive ? "mercator" : "globe"));
        },
      },
      {
        id: "auth",
        textButton: isAuthenticated ? "Account" : "Login",
        position: "bottom",
        section: "account",
        variant: "auth",
        badgeDot: isAuthenticated,
        navigate: "/auth",
        tooltip: isAuthenticated
          ? `Signed in as ${user?.email}`
          : "Sign In or Create Account",
        icon: isAuthenticated ? (
          <Avatar
            src={user?.avatar_url ?? undefined}
            sx={{
              width: 24,
              height: 24,
              mb: 0.35,
              fontSize: "0.75rem",
              fontWeight: 700,
              bgcolor: "primary.main",
              color: "#fff",
            }}
          >
            {userInitial}
          </Avatar>
        ) : (
          <LoginIcon />
        ),
      },
      {
        id: "setting",
        textButton: "Setting",
        component: settingsPanelNode,
        position: "bottom",
        section: "system",
        tooltip: "Map & App Settings",
        icon: <Settings />,
      },
    ];
  }, [dispatch, isAnyFilterActive, isAuthenticated, isGlobeActive, navigate, user]);

  return (
    <SidebarProvider config={sidebarConfig}>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={null} />
          <Route
            path="airplane"
            element={withSuspense(<AircraftListPage />, true)}
          />
          <Route
            path="airplane/:id"
            element={withSuspense(<AircraftDetailPage />, true)}
          />
          <Route
            path="auth"
            element={withSuspense(<AuthPage />, true)}
          />
        </Route>
      </Routes>
    </SidebarProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster richColors position="top-right" />
      <CssBaseline />
      <ThemeProvider theme={theme}>
        <QueryClientProvider client={queryClient}>
          <Provider store={store}>
            <AuthProvider>
              <LiveAircraftProvider>
                <AircraftProvider>
                  <MapLayersProvider>
                    <SpatialFilterProvider>
                      <AppContent />
                    </SpatialFilterProvider>
                  </MapLayersProvider>
                </AircraftProvider>
              </LiveAircraftProvider>
            </AuthProvider>
          </Provider>
        </QueryClientProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
