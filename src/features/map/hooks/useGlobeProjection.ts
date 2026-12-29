import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../../auth/context/AuthContext";
import { useAppDispatch, useAppSelector } from "../../../shared/store/hooks";
import { setMapProjection, type MapProjection } from "../../settings/store/settingsSlice";

export const GLOBE_DISABLED_TOOLTIP = "Globe view is only available on the Home map";

/**
 * Shared controller for switching between Flat (mercator) and 3D Globe views.
 * Keeps the Sidebar Globe button, Settings panel, and map controls in complete sync.
 */
export function useGlobeProjection() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const mapProjection = useAppSelector((state) => state.settings.mapProjection);

  const isHomeRoute = location.pathname === "/";
  const isGlobeActive = isAuthenticated && mapProjection === "globe";
  const effectiveProjection: MapProjection = isGlobeActive ? "globe" : "mercator";
  const disabledTooltip = t("sidebar.items.globeDisabled");

  const promptSignIn = useCallback(() => {
    toast.info(t("sidebar.items.globeSignInToast"), {
      action: {
        label: t("common.signIn"),
        onClick: () => navigate("/auth"),
      },
    });
  }, [navigate, t]);

  const setProjection = useCallback(
    (next: MapProjection) => {
      if (!isHomeRoute) return;
      if (next === "globe" && !isAuthenticated) {
        promptSignIn();
        return;
      }
      dispatch(setMapProjection(next));
    },
    [dispatch, isAuthenticated, isHomeRoute, promptSignIn]
  );

  const toggleGlobe = useCallback(() => {
    if (!isHomeRoute) return;
    if (!isAuthenticated) {
      promptSignIn();
      return;
    }
    dispatch(setMapProjection(isGlobeActive ? "mercator" : "globe"));
  }, [dispatch, isAuthenticated, isGlobeActive, isHomeRoute, promptSignIn]);

  const tooltip = !isHomeRoute
    ? disabledTooltip
    : !isAuthenticated
      ? t("sidebar.items.globeLockedTooltip")
      : isGlobeActive
        ? t("sidebar.items.globeSwitchToFlat")
        : t("sidebar.items.globeSwitchTo3D");

  return {
    isHomeRoute,
    isAuthenticated,
    isGlobeActive,
    effectiveProjection,
    disabledTooltip,
    tooltip,
    setProjection,
    toggleGlobe,
  };
}
