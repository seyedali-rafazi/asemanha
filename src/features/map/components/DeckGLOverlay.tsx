import { _GlobeView as GlobeView, type Layer } from "@deck.gl/core";
import { MapboxOverlay, type MapboxOverlayProps } from "@deck.gl/mapbox";
import type { IControl, Map as MapLibreMap } from "maplibre-gl";
import { useCallback, useEffect, useRef } from "react";
import { useMap } from "react-map-gl/maplibre";
import { useAppSelector } from "../../../shared/store/hooks";

function isMapAlive(map: MapLibreMap | undefined | null): map is MapLibreMap {
  return Boolean(map && !(map as { _removed?: boolean })._removed);
}

function isOverlayAttached(map: MapLibreMap, overlay: MapboxOverlay) {
  const controls = (map as MapLibreMap & { _controls?: MapboxOverlay[] })._controls;
  return Boolean(controls?.includes(overlay));
}

function detachOverlay(map: MapLibreMap, overlay: MapboxOverlay) {
  const deckContainer = (overlay as unknown as { _container?: HTMLElement })._container;
  try {
    map.removeControl(overlay);
  } catch {
    // Control may already be detached.
  }
  if (deckContainer && deckContainer.parentNode) {
    deckContainer.parentNode.removeChild(deckContainer);
  }
}

function attachOverlay(map: MapLibreMap, layers: Layer[], isGlobe: boolean) {
  const overlayProps = {
    // MapLibre v5 Globe projection depth buffer conflicts with interleaved deck.gl
    // layers; overlaid mode renders cleanly on top of the globe canvas.
    // Note: deck.gl's IconLayer/TextLayer invert Y in clip space (pixelOffset.y *= -1.0),
    // which flips quad winding to CW. MapboxOverlay's default `cullMode: "back"` for
    // globe projection would cull every icon, so we must override with `cullMode: "none"`.
    interleaved: !isGlobe,
    ...(isGlobe
      ? {
          views: new GlobeView({ id: "mapbox" }),
          parameters: { cullMode: "none" as const },
        }
      : {}),
  } as unknown as MapboxOverlayProps;
  const overlay = new MapboxOverlay(overlayProps);
  map.addControl(overlay as unknown as IControl);

  // In overlaid mode (interleaved: false), MapLibre appends the Deck.gl container
  // into `.maplibregl-ctrl-top-left` (z-index: 2), which paints icons on top of
  // top-left controls like MapNavigator. Reparent it into the map container at
  // z-index: 1 so it sits above the map canvas (0) and strictly below all controls (2).
  if (isGlobe) {
    const deckContainer = (overlay as unknown as { _container?: HTMLElement })._container;
    const mapContainer = map.getContainer();
    if (deckContainer && mapContainer) {
      deckContainer.style.zIndex = "1";
      const controlContainer = mapContainer.querySelector(".maplibregl-control-container");
      if (controlContainer) {
        mapContainer.insertBefore(deckContainer, controlContainer);
      } else {
        mapContainer.appendChild(deckContainer);
      }
    }
  }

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

export default function DeckGLOverlay({
  layers,
  isGlobe = false,
}: {
  layers: Layer[];
  isGlobe?: boolean;
}) {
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
        detachOverlay(map, current);
      }
      overlayRef.current = attachOverlay(map, layersRef.current, isGlobe);
      lastLayerIdsRef.current = layerIdsKey;
      if (!isGlobe) {
        ensureShadowLayerBelowOverlay(map, layersRef.current);
      }
      return;
    }

    current.setProps({ layers: layersRef.current });
    if (!isGlobe && (forceShadowOrder || layerIdsKey !== lastLayerIdsRef.current)) {
      lastLayerIdsRef.current = layerIdsKey;
      ensureShadowLayerBelowOverlay(map, layersRef.current);
    }
  }, [mapRef, isGlobe]);

  useEffect(() => {
    const map = mapRef?.getMap();
    if (!isMapAlive(map)) return;

    overlayRef.current = attachOverlay(map, layersRef.current, isGlobe);
    lastLayerIdsRef.current = layersRef.current.map((l) => l.id).join("|");
    if (!isGlobe) {
      ensureShadowLayerBelowOverlay(map, layersRef.current);
    }

    const handleResize = () => {
      overlayRef.current?.setProps({ layers: layersRef.current });
    };

    const handleStyleReady = () => {
      requestAnimationFrame(() => {
        ensureOverlay(true);
      });
    };

    const handleProjectionChange = () => {
      requestAnimationFrame(() => {
        if (!isMapAlive(map)) return;
        if (overlayRef.current) {
          detachOverlay(map, overlayRef.current);
          overlayRef.current = null;
        }
        ensureOverlay(true);
      });
    };

    const handleStyleData = () => {
      ensureShadowLayerBelowOverlay(map, layersRef.current);
    };

    map.on("resize", handleResize);
    map.on("ase:style-ready", handleStyleReady);
    map.on("ase:projection-change", handleProjectionChange);
    map.on("styledata", handleStyleData);

    return () => {
      map.off("resize", handleResize);
      map.off("ase:style-ready", handleStyleReady);
      map.off("ase:projection-change", handleProjectionChange);
      map.off("styledata", handleStyleData);
      if (overlayRef.current && isMapAlive(map)) {
        detachOverlay(map, overlayRef.current);
      }
      overlayRef.current = null;
      lastLayerIdsRef.current = "";
    };
  }, [mapRef, ensureOverlay, isGlobe]);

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
