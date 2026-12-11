import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../context/AuthContext";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { setMapProjection, type MapProjection } from "../store/settingsSlice";

export const GLOBE_DISABLED_TOOLTIP = "Globe view is only available on the Home map";

/**
 * Shared controller for switching between Flat (mercator) and 3D Globe views.
 * Keeps the Sidebar Globe button, Settings panel, and map controls in complete sync.
 */
export function useGlobeProjection() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const mapProjection = useAppSelector((state) => state.settings.mapProjection);

  const isHomeRoute = location.pathname === "/";
  const isGlobeActive = isAuthenticated && mapProjection === "globe";
  const effectiveProjection: MapProjection = isGlobeActive ? "globe" : "mercator";

  const promptSignIn = useCallback(() => {
    toast.info("Please sign in to access 3D Globe view", {
      action: {
        label: "Sign In",
        onClick: () => navigate("/auth"),
      },
    });
  }, [navigate]);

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
    ? GLOBE_DISABLED_TOOLTIP
    : !isAuthenticated
      ? "3D Globe View (Sign in required)"
      : isGlobeActive
        ? "Switch to Flat Map"
        : "Switch to 3D Globe";

  return {
    isHomeRoute,
    isAuthenticated,
    isGlobeActive,
    effectiveProjection,
    disabledTooltip: GLOBE_DISABLED_TOOLTIP,
    tooltip,
    setProjection,
    toggleGlobe,
  };
}
