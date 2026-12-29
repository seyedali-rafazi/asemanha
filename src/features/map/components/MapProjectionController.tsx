import { useEffect, useRef } from "react";
import type { Map as MapLibreMap, SkySpecification } from "maplibre-gl";
import { useMap } from "react-map-gl/maplibre";
import { useAuth } from "../../auth/context/AuthContext";
import { useAppDispatch, useAppSelector } from "../../../shared/store/hooks";
import { setMapProjection, type MapProjection } from "../../settings/store/settingsSlice";

export const GLOBE_SKY_SPEC: SkySpecification = {
  "sky-color": "#030a18",
  "horizon-color": "#2b6cb0",
  "fog-color": "#0b1e3d",
  "sky-horizon-blend": 0.45,
  "horizon-fog-blend": 0.5,
  "fog-ground-blend": 0,
  "atmosphere-blend": [
    "interpolate",
    ["linear"],
    ["zoom"],
    0,
    1,
    5,
    0.85,
    7,
    0,
  ],
};

export function applyMapProjection(
  map: MapLibreMap,
  projection: MapProjection
): void {
  try {
    map.setProjection({ type: projection });
  } catch {
    // Style may still be initializing; style.load listener will re-apply.
  }

  if (projection === "globe") {
    try {
      map.setSky(GLOBE_SKY_SPEC);
    } catch {
      // Ignore if sky cannot be set yet.
    }
    map.setMaxPitch(60);
    map.dragRotate.enable();
    map.touchPitch?.enable();
  } else {
    try {
      map.setSky({ "atmosphere-blend": 0 });
    } catch {
      // Ignore if sky cannot be cleared yet.
    }
    map.setPitch(0);
    map.setBearing(0);
    map.setMaxPitch(0);
    map.dragRotate.disable();
    map.touchPitch?.disable();
  }
}

/**
 * Synchronizes MapLibre projection (mercator vs globe), atmosphere/sky,
 * and camera interaction rules. Enforces that globe mode is only active
 * for authenticated users.
 */
export default function MapProjectionController() {
  const { current } = useMap();
  const dispatch = useAppDispatch();
  const { isAuthenticated } = useAuth();
  const mapProjection = useAppSelector((state) => state.settings.mapProjection);

  const effectiveProjection: MapProjection =
    isAuthenticated && mapProjection === "globe" ? "globe" : "mercator";

  const prevProjectionRef = useRef<MapProjection | null>(null);
  const pendingInitialGlobeZoomRef = useRef<boolean>(false);

  // Automatically reset Redux projection if the user signs out while in globe mode.
  useEffect(() => {
    if (!isAuthenticated && mapProjection === "globe") {
      dispatch(setMapProjection("mercator"));
    }
  }, [isAuthenticated, mapProjection, dispatch]);

  useEffect(() => {
    const map = current?.getMap();
    if (!map) return;

    const prevProjection = prevProjectionRef.current;
    const isInitialMount = prevProjection === null;
    const projectionChanged = !isInitialMount && prevProjection !== effectiveProjection;
    prevProjectionRef.current = effectiveProjection;

    const applyAndSync = (animateZoom: boolean) => {
      applyMapProjection(map, effectiveProjection);

      if (animateZoom) {
        if (effectiveProjection === "globe") {
          const currentZoom = map.getZoom();
          if (currentZoom > 3.2) {
            map.easeTo({ zoom: 2.2, duration: 900 });
          }
        } else {
          const currentZoom = map.getZoom();
          map.easeTo({
            pitch: 0,
            bearing: 0,
            zoom: currentZoom < 2.8 ? 4 : currentZoom,
            duration: 600,
          });
        }
      }

      // Notify DeckGLOverlay & MapViewportSync so they re-sync view & culling for the projection.
      map.fire("ase:projection-change");
    };

    const handleStyleLoad = () => {
      const shouldZoom = pendingInitialGlobeZoomRef.current && effectiveProjection === "globe";
      pendingInitialGlobeZoomRef.current = false;
      applyAndSync(shouldZoom);
    };

    if (map.isStyleLoaded()) {
      pendingInitialGlobeZoomRef.current = false;
      applyAndSync(projectionChanged || (isInitialMount && effectiveProjection === "globe"));
    } else if (isInitialMount && effectiveProjection === "globe") {
      pendingInitialGlobeZoomRef.current = true;
    }

    map.on("style.load", handleStyleLoad);

    return () => {
      map.off("style.load", handleStyleLoad);
    };
  }, [current, effectiveProjection]);

  return null;
}
