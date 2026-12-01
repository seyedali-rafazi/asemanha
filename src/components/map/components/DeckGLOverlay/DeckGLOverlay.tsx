import type { Layer } from "@deck.gl/core";
import { MapboxOverlay } from "@deck.gl/mapbox";
import type { Map as MapLibreMap } from "maplibre-gl";
import { useCallback, useEffect, useRef } from "react";
import { useMap } from "react-map-gl/maplibre";
import { useAppSelector } from "../../../../store/hooks";

function isMapAlive(map: MapLibreMap | undefined | null): map is MapLibreMap {
  return Boolean(map && !(map as { _removed?: boolean })._removed);
}

function isOverlayAttached(map: MapLibreMap, overlay: MapboxOverlay) {
  const controls = (map as MapLibreMap & { _controls?: MapboxOverlay[] })._controls;
  return Boolean(controls?.includes(overlay));
}

function attachOverlay(map: MapLibreMap, layers: Layer[]) {
  const overlay = new MapboxOverlay({ interleaved: true });
  map.addControl(overlay as any);
  overlay.setProps({ layers });
  return overlay;
}

/**
 * Keep the base-map dimming layer strictly below Deck.gl and drawing overlays
 * so aircraft icons and tracks remain at full brightness.
 */
function ensureShadowLayerBelowOverlay(map: MapLibreMap, layers: Layer[]) {
  if (!map.getLayer("dark-shadow-layer")) return;
  const styleLayers = map.getStyle()?.layers;
  if (!styleLayers) return;

  const deckIds = new Set(layers.map((l) => l.id));
  const shadowIdx = styleLayers.findIndex((l) => l.id === "dark-shadow-layer");
  const firstOverlayIdx = styleLayers.findIndex(
    (l) => deckIds.has(l.id) || l.id.startsWith("custom-") || l.id.startsWith("ruler-")
  );

  if (shadowIdx !== -1 && firstOverlayIdx !== -1 && shadowIdx > firstOverlayIdx) {
    try {
      map.moveLayer("dark-shadow-layer", styleLayers[firstOverlayIdx].id);
    } catch {
      // Ignore if style is mid-transition.
    }
  }
}

export default function DeckGLOverlay({ layers }: { layers: Layer[] }) {
  const { current: mapRef } = useMap();
  const mapStyleId = useAppSelector((state) => state.settings.mapStyleId);
  const overlayRef = useRef<MapboxOverlay | null>(null);
  const layersRef = useRef(layers);
  const lastLayerIdsRef = useRef<string>("");

  layersRef.current = layers;

  const ensureOverlay = useCallback((forceShadowOrder = false) => {
    const map = mapRef?.getMap();
    if (!isMapAlive(map)) return;

    const current = overlayRef.current;
    const needsAttach = !current || !isOverlayAttached(map, current);
    const layerIdsKey = layersRef.current.map((l) => l.id).join("|");

    if (needsAttach) {
      if (current) {
        try {
          map.removeControl(current);
        } catch {
          // Control may already be detached.
        }
      }
      overlayRef.current = attachOverlay(map, layersRef.current);
      lastLayerIdsRef.current = layerIdsKey;
      ensureShadowLayerBelowOverlay(map, layersRef.current);
      return;
    }

    current.setProps({ layers: layersRef.current });
    if (forceShadowOrder || layerIdsKey !== lastLayerIdsRef.current) {
      lastLayerIdsRef.current = layerIdsKey;
      ensureShadowLayerBelowOverlay(map, layersRef.current);
    }
  }, [mapRef]);

  useEffect(() => {
    const map = mapRef?.getMap();
    if (!isMapAlive(map)) return;

    overlayRef.current = attachOverlay(map, layersRef.current);
    lastLayerIdsRef.current = layersRef.current.map((l) => l.id).join("|");
    ensureShadowLayerBelowOverlay(map, layersRef.current);

    const handleResize = () => {
      overlayRef.current?.setProps({ layers: layersRef.current });
    };

    const handleStyleReady = () => {
      requestAnimationFrame(() => {
        ensureOverlay(true);
      });
    };

    const handleStyleData = () => {
      ensureShadowLayerBelowOverlay(map, layersRef.current);
    };

    map.on("resize", handleResize);
    map.on("ase:style-ready", handleStyleReady);
    map.on("styledata", handleStyleData);

    return () => {
      map.off("resize", handleResize);
      map.off("ase:style-ready", handleStyleReady);
      map.off("styledata", handleStyleData);
      if (overlayRef.current && isMapAlive(map)) {
        try {
          map.removeControl(overlayRef.current);
        } catch {
          // Map may already be destroyed during route changes.
        }
      }
      overlayRef.current = null;
      lastLayerIdsRef.current = "";
    };
  }, [mapRef, ensureOverlay]);

  useEffect(() => {
    ensureOverlay();
  }, [layers, ensureOverlay]);

  useEffect(() => {
    const map = mapRef?.getMap();
    if (!isMapAlive(map)) return;

    const refresh = () => ensureOverlay(true);

    map.once("ase:style-ready", refresh);
    map.once("idle", refresh);

    const timer = window.setTimeout(refresh, 300);

    return () => {
      clearTimeout(timer);
    };
  }, [mapStyleId, mapRef, ensureOverlay]);

  return null;
}
