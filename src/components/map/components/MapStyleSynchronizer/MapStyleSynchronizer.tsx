import { useEffect, useRef } from "react";
import { useMap } from "react-map-gl/maplibre";
import { useAuth } from "../../../../context/AuthContext";
import { useAppSelector } from "../../../../store/hooks";
import { getMapStyleUrl } from "../../../../store/mapStyles";
import type { MapProjection } from "../../../../store/settingsSlice";
import { applyMapProjection } from "../MapProjectionController/MapProjectionController";

/**
 * Applies map style changes from Redux without resetting camera position.
 * The Map component keeps a fixed initial mapStyle prop to avoid double setStyle calls.
 */
export default function MapStyleSynchronizer() {
  const { current } = useMap();
  const { isAuthenticated } = useAuth();
  const mapStyleId = useAppSelector((state) => state.settings.mapStyleId);
  const mapProjection = useAppSelector((state) => state.settings.mapProjection);
  const activeStyleIdRef = useRef(mapStyleId);

  const effectiveProjection: MapProjection =
    isAuthenticated && mapProjection === "globe" ? "globe" : "mercator";
  const projectionRef = useRef<MapProjection>(effectiveProjection);
  projectionRef.current = effectiveProjection;

  useEffect(() => {
    const map = current?.getMap();
    if (!map) return;

    if (mapStyleId === activeStyleIdRef.current) return;

    // Mark the target style as applied immediately.
    activeStyleIdRef.current = mapStyleId;

    const projection = projectionRef.current;
    const nextStyle = getMapStyleUrl(mapStyleId);
    const camera = {
      center: map.getCenter(),
      zoom: map.getZoom(),
      bearing: projection === "globe" ? map.getBearing() : 0,
      pitch: projection === "globe" ? map.getPitch() : 0,
    };

    const handleStyleLoad = () => {
      applyMapProjection(map, projectionRef.current);
      map.jumpTo(camera);

      // Notify deck.gl overlay to refresh after projection/camera are restored.
      map.fire("ase:style-ready");
    };

    map.once("style.load", handleStyleLoad);
    // Force a full reload (diff: false) so `style.load` always fires and the
    // tool layers/sources get cleanly re-initialised on every switch.
    map.setStyle(nextStyle, { diff: false });

    return () => {
      map.off("style.load", handleStyleLoad);
    };
  }, [current, mapStyleId]);

  return null;
}
