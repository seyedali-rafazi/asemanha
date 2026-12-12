import { lazy, Suspense, useEffect, useMemo, type ReactNode } from "react";
import {
  AirplanemodeActive,
  HomeOutlined,
  Layers,
  Login as LoginIcon,
  Public as PublicIcon,
  Route as RouteIcon,
  Settings,
  Translate as TranslateIcon,
  Tune as TuneIcon,
} from "@mui/icons-material";
import {
  Avatar,
  Box,
  keyframes,
} from "@mui/material";
import { useTranslation } from "react-i18next";
import { BrowserRouter, Route, Routes, useNavigate } from "react-router-dom";
import { Provider } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster, toast } from "sonner";
import { LanguageProvider, useLanguage } from "./i18n/LanguageContext";
import { persistor, store } from "./store";
import { useGlobeProjection } from "./hooks/useGlobeProjection";
import { queryClient } from "./services/queryClient";
import AppShell from "./components/layout/AppShell";
import {
  SidebarProvider,
  type SidebarItemConfig,
} from "./components/utils/Sidebar/SidebarProvider";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { PwaProvider } from "./context/PwaContext";
import PwaInstallBanner from "./components/pwa/PwaInstallBanner";
import PwaInstallDialog from "./components/pwa/PwaInstallDialog";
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
import SettingsPanel from "./pages/Settings/SettingsPanel";
import TracksPanel from "./pages/Home/components/AircraftLayer/components/TracksPanel/TracksPanel";
import LayersPanel from "./pages/Home/components/LayersPanel/LayersPanel";
import AdvancedFilterPanel from "./pages/Home/components/AdvancedFilterPanel/AdvancedFilterPanel";

const AircraftListPage = lazy(() => import("./pages/Aircraft/AircraftListPage"));
const AircraftDetailPage = lazy(() => import("./pages/Aircraft/AircraftDetailPage"));
const AuthPage = lazy(() => import("./pages/Auth/AuthPage"));

const spinOrbit = keyframes`
  to {
    transform: rotate(360deg);
  }
`;

function LazyFallback({ fullHeight = false }: { fullHeight?: boolean }) {
  const { t } = useTranslation();
  return (
    <Box
      role="status"
      aria-label={t("app.loading")}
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

const settingsPanelNode = <SettingsPanel />;
const tracksPanelNode = <TracksPanel />;
const layersPanelNode = <LayersPanel />;
const advancedFilterPanelNode = <AdvancedFilterPanel />;

function AppContent() {
  const { t } = useTranslation();
  const { isRtl, toggleLanguage } = useLanguage();
  const { user, isAuthenticated } = useAuth();
  const { hasActiveFilters } = useLiveAircraftStatus();
  const { clearAdvancedFilters } = useLiveAircraftEngine();
  const { hasSpatialFilter, clearShape } = useSpatialFilter();
  const isAnyFilterActive = isAuthenticated && (hasActiveFilters || hasSpatialFilter);
  const navigate = useNavigate();
  const {
    isGlobeActive,
    disabledTooltip: globeDisabledTooltip,
    tooltip: globeTooltip,
    toggleGlobe,
  } = useGlobeProjection();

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
        textButton: t("sidebar.items.home"),
        position: "top",
        section: "pages",
        navigate: "/",
        tooltip: t("sidebar.items.homeTooltip"),
        icon: <HomeOutlined />,
      },
      {
        id: "airplane",
        textButton: t("sidebar.items.airplane"),
        position: "top",
        section: "pages",
        navigate: "/airplane",
        tooltip: t("sidebar.items.airplaneTooltip"),
        icon: <AirplanemodeActive />,
      },
      {
        id: "layers",
        textButton: t("sidebar.items.layers"),
        position: "top",
        section: "tools",
        allowedRoutes: ["/"],
        disabledTooltip: t("sidebar.items.layersDisabled"),
        component: layersPanelNode,
        icon: <Layers />,
      },
      {
        id: "tracks",
        textButton: t("sidebar.items.tracks"),
        position: "top",
        section: "tools",
        allowedRoutes: ["/"],
        disabledTooltip: t("sidebar.items.tracksDisabled"),
        component: tracksPanelNode,
        icon: <RouteIcon />,
      },
      {
        id: "filter",
        textButton: t("sidebar.items.filter"),
        position: "top",
        section: "tools",
        allowedRoutes: ["/"],
        disabledTooltip: t("sidebar.items.filterDisabled"),
        locked: !isAuthenticated,
        tooltip: !isAuthenticated
          ? t("sidebar.items.filterLockedTooltip")
          : isAnyFilterActive
            ? t("sidebar.items.filterActiveTooltip")
            : t("sidebar.items.filterTooltip"),
        badgeDot: isAnyFilterActive,
        component: isAuthenticated ? advancedFilterPanelNode : undefined,
        onClick: !isAuthenticated
          ? () => {
              toast.info(t("sidebar.items.filterSignInToast"), {
                action: {
                  label: t("common.signIn"),
                  onClick: () => navigate("/auth"),
                },
              });
            }
          : undefined,
        icon: <TuneIcon />,
      },
      {
        id: "globe",
        textButton: t("sidebar.items.globe"),
        position: "top",
        section: "tools",
        allowedRoutes: ["/"],
        disabledTooltip: globeDisabledTooltip,
        active: isGlobeActive,
        locked: !isAuthenticated,
        tooltip: globeTooltip,
        icon: <PublicIcon />,
        onClick: toggleGlobe,
      },
      {
        id: "auth",
        textButton: isAuthenticated
          ? t("sidebar.items.account")
          : t("sidebar.items.login"),
        position: "bottom",
        section: "account",
        variant: "auth",
        badgeDot: isAuthenticated,
        navigate: "/auth",
        tooltip: isAuthenticated
          ? t("sidebar.items.signedInAs", { email: user?.email ?? "" })
          : t("sidebar.items.signInOrCreate"),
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
        id: "language",
        textButton: t("sidebar.items.language"),
        position: "bottom",
        section: "system",
        tooltip: t("sidebar.items.languageTooltip"),
        onClick: toggleLanguage,
        icon: <TranslateIcon />,
      },
      {
        id: "setting",
        textButton: t("sidebar.items.setting"),
        component: settingsPanelNode,
        position: "bottom",
        section: "system",
        tooltip: t("sidebar.items.settingTooltip"),
        icon: <Settings />,
      },
    ];
  }, [
    globeDisabledTooltip,
    globeTooltip,
    isAnyFilterActive,
    isAuthenticated,
    isGlobeActive,
    navigate,
    t,
    toggleGlobe,
    toggleLanguage,
    user,
  ]);

  return (
    <>
      <Toaster
        richColors
        position={isRtl ? "top-left" : "top-right"}
        dir={isRtl ? "rtl" : "ltr"}
      />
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
      <PwaInstallBanner />
      <PwaInstallDialog />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Provider store={store}>
        <PersistGate loading={null} persistor={persistor}>
          <LanguageProvider>
            <PwaProvider>
              <QueryClientProvider client={queryClient}>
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
              </QueryClientProvider>
            </PwaProvider>
          </LanguageProvider>
        </PersistGate>
      </Provider>
    </BrowserRouter>
  );
}
