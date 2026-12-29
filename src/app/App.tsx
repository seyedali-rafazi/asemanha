import { lazy, Suspense, useEffect, useMemo } from "react";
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
import { Avatar } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { Toaster, toast } from "sonner";
import { useLanguage } from "../shared/i18n/LanguageContext";
import { useGlobeProjection } from "../features/map/hooks/useGlobeProjection";
import { useAuth } from "../features/auth/context/AuthContext";
import { usePwa } from "../features/pwa/context/PwaContext";
import PwaInstallBanner from "../features/pwa/components/PwaInstallBanner";
import {
  useLiveAircraftEngine,
  useLiveAircraftStatus,
} from "../features/telemetry/context/LiveAircraftContext";
import { useSpatialFilter } from "../features/spatial-filter/context/SpatialFilterContext";
import { SidebarProvider, type SidebarItemConfig } from "./layout/SidebarProvider";
import { AppProviders } from "./providers/AppProviders";
import { AppRouter } from "./router/AppRouter";

// Lazy-load sidebar panels and modal dialogs so they stay out of the initial bundle.
const SettingsPanel = lazy(
  () => import("../features/settings/components/SettingsPanel")
);
const TracksPanel = lazy(
  () => import("../features/flights/components/TracksPanel")
);
const LayersPanel = lazy(
  () => import("../features/layers/components/LayersPanel")
);
const AdvancedFilterPanel = lazy(
  () => import("../features/spatial-filter/components/AdvancedFilterPanel")
);
const PwaInstallDialog = lazy(
  () => import("../features/pwa/components/PwaInstallDialog")
);

const settingsPanelNode = <SettingsPanel />;
const tracksPanelNode = <TracksPanel />;
const layersPanelNode = <LayersPanel />;
const advancedFilterPanelNode = <AdvancedFilterPanel />;

function AppContent() {
  const { t } = useTranslation();
  const { isRtl, toggleLanguage } = useLanguage();
  const { user, isAuthenticated } = useAuth();
  const { installDialogOpen } = usePwa();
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
        <AppRouter />
      </SidebarProvider>
      <PwaInstallBanner />
      {installDialogOpen && (
        <Suspense fallback={null}>
          <PwaInstallDialog />
        </Suspense>
      )}
    </>
  );
}

export default function App() {
  return (
    <AppProviders>
      <AppContent />
    </AppProviders>
  );
}
