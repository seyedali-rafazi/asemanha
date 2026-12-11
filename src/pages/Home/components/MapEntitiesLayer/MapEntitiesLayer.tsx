import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMediaQuery, useTheme } from "@mui/material";
import { useMap } from "react-map-gl/maplibre";
import DeckGLOverlay from "../../../../components/map/components/DeckGLOverlay/DeckGLOverlay";
import {
  MIDDLE_EAST_DESKTOP_VIEW,
  MIDDLE_EAST_MOBILE_VIEW,
} from "../../../../components/map/utils/mapDefaults";
import { useAircraft } from "../AircraftLayer/context/AircraftContext";
import {
  useLiveAircraftEngine,
  useLiveAircraftSnapshot,
} from "../AircraftLayer/context/LiveAircraftContext";
import { createAircraftIconLayer } from "../AircraftLayer/layers/createAircraftLayer";
import { createFlightPathLayer } from "../AircraftLayer/layers/createFlightPathLayer";
import type { Aircraft } from "../AircraftLayer/types/Aircraft";
import { createAirportLayer } from "../AirportLayer/layers/createAirportLayer";
import type { Airport } from "../AirportLayer/types/Airport";
import { createAntennaLayer } from "../AntennaLayer/layers/createAntennaLayer";
import { createAntennaRadarLayers } from "../AntennaLayer/layers/createAntennaRadarLayer";
import { useAntennaRadarHover } from "../AntennaLayer/hooks/useAntennaRadarHover";
import type { Antenna } from "../AntennaLayer/types/Antenna";
import { useMapLayers } from "../../context/MapLayersContext";
import { useSpatialFilter } from "../../context/SpatialFilterContext";
import { useStableMapCursor } from "../../hooks/useStableMapCursor";
import { useAuth } from "../../../../context/AuthContext";
import { useAppSelector } from "../../../../store/hooks";
import {
  isDrawToolActive,
  useMapTool,
} from "../../../../components/map/context/MapToolContext";

interface MapEntitiesLayerProps {
  active?: boolean;
}

interface ViewportSnapshot {
  lamin: number;
  lamax: number;
  lomin: number;
  lomax: number;
  zoom: number;
  centerLat: number;
  centerLon: number;
  isGlobalLon: boolean;
}

const DEG2RAD = Math.PI / 180;

function isOnFrontHemisphere(
  lat: number,
  lon: number,
  centerLat: number,
  centerLon: number
): boolean {
  const lat1 = centerLat * DEG2RAD;
  const lat2 = lat * DEG2RAD;
  const dLon = (lon - centerLon) * DEG2RAD;
  const cosAngle =
    Math.sin(lat1) * Math.sin(lat2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return cosAngle > 0.02;
}

function isInViewport(
  lat: number,
  lon: number,
  vp: ViewportSnapshot | null,
  isGlobe = false
): boolean {
  if (!vp) return true;
  if (isGlobe && !isOnFrontHemisphere(lat, lon, vp.centerLat, vp.centerLon)) {
    return false;
  }
  if (lat < vp.lamin || lat > vp.lamax) return false;
  if (vp.isGlobalLon) return true;
  if (vp.lomin <= vp.lomax) {
    return lon >= vp.lomin && lon <= vp.lomax;
  }
  // Antimeridian wrap
  return lon >= vp.lomin || lon <= vp.lomax;
}

function isPriorityAntenna(antenna: Antenna): boolean {
  const t = antenna.type?.toLowerCase() || "";
  return t.includes("radar") || t.includes("ads-b") || antenna.power === "HIGH";
}

/**
 * Hide airports & antennas once the user zooms out past these thresholds.
 * Initial load zoom is 4.4 (desktop) / 3.2 (mobile), so they are visible on initial load
 * and cleanly disappear as soon as the user zooms out slightly.
 */
const MIN_STATIC_ENTITIES_ZOOM_DESKTOP = 3.8;
const MIN_STATIC_ENTITIES_ZOOM_MOBILE = 2.8;

const MapEntitiesLayer = ({ active = true }: MapEntitiesLayerProps) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const { current: mapRef } = useMap();
  const { isItemVisible, selectEntity, selectedEntity, airports, antennas } =
    useMapLayers();
  const { matchesSpatialFilter } = useSpatialFilter();
  const { tracks } = useAircraft();
  const liveAircraft = useLiveAircraftSnapshot();
  const { getTrackPath, getMotionVersion, getTelemetryVersion } =
    useLiveAircraftEngine();
  const motionVersion = getMotionVersion();
  const telemetryVersion = getTelemetryVersion();
  const handleHover = useStableMapCursor("map-entities");
  const { isAuthenticated } = useAuth();
  const { airplaneSize, showAirplaneAltitude, mapStyleId, mapProjection } =
    useAppSelector((state) => state.settings);
  const isGlobe = isAuthenticated && mapProjection === "globe";
  const { activeTool } = useMapTool();
  const pickable = !isDrawToolActive(activeTool);

  // Track map viewport + zoom for fast worldwide airport & antenna LOD/culling
  const [viewport, setViewport] = useState<ViewportSnapshot | null>(null);
  const lastMoveUpdateRef = useRef(0);

  const initialZoom = isMobile
    ? MIDDLE_EAST_MOBILE_VIEW.zoom
    : MIDDLE_EAST_DESKTOP_VIEW.zoom;
  const zoom = viewport?.zoom ?? initialZoom;
  const minStaticEntitiesZoom = isGlobe
    ? 1.5
    : isMobile
      ? MIN_STATIC_ENTITIES_ZOOM_MOBILE
      : MIN_STATIC_ENTITIES_ZOOM_DESKTOP;
  const showStaticEntities = active && zoom >= minStaticEntitiesZoom;

  const {
    hoveredAntenna,
    sweepPhase,
    pulsePhase,
    handleAntennaHover: handleRadarHover,
  } = useAntennaRadarHover(showStaticEntities && pickable);

  useEffect(() => {
    const map = mapRef?.getMap();
    if (!map || (map as { _removed?: boolean })._removed) return;

    const syncViewport = (force = false) => {
      const now = performance.now();
      if (!force && now - lastMoveUpdateRef.current < 160) return;
      lastMoveUpdateRef.current = now;

      const bounds = map.getBounds();
      if (!bounds) return;
      const zoom = map.getZoom();
      const center = map.getCenter();
      const sw = bounds.getSouthWest();
      const ne = bounds.getNorthEast();

      const latSpan = Math.max(1, ne.lat - sw.lat);
      const lonSpan = ne.lng - sw.lng;
      const latPad = Math.min(12, latSpan * 0.25);
      const isGlobalLon = lonSpan >= 300 || (isGlobe && zoom <= 3.0);
      const lonPad = isGlobalLon ? 0 : Math.min(18, Math.max(1, lonSpan) * 0.25);

      const next: ViewportSnapshot = {
        lamin: isGlobe && zoom <= 3.0 ? -90 : Math.max(-90, sw.lat - latPad),
        lamax: isGlobe && zoom <= 3.0 ? 90 : Math.min(90, ne.lat + latPad),
        lomin: isGlobalLon ? -180 : sw.lng - lonPad,
        lomax: isGlobalLon ? 180 : ne.lng + lonPad,
        zoom,
        centerLat: center.lat,
        centerLon: center.lng,
        isGlobalLon,
      };
      setViewport(next);
    };

    const handleMove = () => syncViewport(false);
    const handleMoveEnd = () => syncViewport(true);

    syncViewport(true);
    map.on("move", handleMove);
    map.on("moveend", handleMoveEnd);
    map.on("zoomend", handleMoveEnd);
    map.on("ase:projection-change", handleMoveEnd);

    return () => {
      if (!(map as { _removed?: boolean })._removed) {
        map.off("move", handleMove);
        map.off("moveend", handleMoveEnd);
        map.off("zoomend", handleMoveEnd);
        map.off("ase:projection-change", handleMoveEnd);
      }
    };
  }, [mapRef, isGlobe]);

  // Filter by visibility/membership, spatial shape, and front hemisphere in globe mode.
  const visibleAirplanes = useMemo(
    () =>
      active
        ? liveAircraft.filter((a) => {
            if (!isItemVisible("airplanes", a.id)) return false;
            if (!matchesSpatialFilter(a.lat, a.lon)) return false;
            if (
              isGlobe &&
              viewport &&
              !isOnFrontHemisphere(a.lat, a.lon, viewport.centerLat, viewport.centerLon)
            ) {
              return false;
            }
            return true;
          })
        : [],
    [active, liveAircraft, isItemVisible, matchesSpatialFilter, isGlobe, viewport]
  );

  // Zoom-adaptive + viewport-culled worldwide airports (hidden when zoomed out below threshold)
  const { visibleAirports, airportLabels, airportIconSize } = useMemo(() => {
    if (!showStaticEntities) {
      return { visibleAirports: [] as Airport[], airportLabels: [] as Airport[], airportIconSize: 28 };
    }
    const selectedAirportId =
      selectedEntity?.category === "airports" ? selectedEntity.id : null;

    const list: Airport[] = [];
    const labels: Airport[] = [];

    for (let i = 0; i < airports.length; i++) {
      const ap = airports[i];
      if (!isItemVisible("airports", ap.id)) continue;
      if (!matchesSpatialFilter(ap.lat, ap.lon)) continue;

      const isSelected = ap.id === selectedAirportId;
      if (!isSelected && !isInViewport(ap.lat, ap.lon, viewport, isGlobe)) continue;

      const size = ap.size ?? "medium";
      if (!isSelected) {
        if (zoom < 4.8 && size !== "large") continue;
        if (zoom < 6.5 && size === "small") continue;
      }

      list.push(ap);

      if (
        isSelected ||
        zoom >= 6.5 ||
        (zoom >= 4.8 && size === "large")
      ) {
        labels.push(ap);
      }
    }

    const iconSize = zoom < 4.8 ? 22 : zoom < 6.5 ? 26 : 30;
    return { visibleAirports: list, airportLabels: labels, airportIconSize: iconSize };
  }, [showStaticEntities, airports, isItemVisible, matchesSpatialFilter, viewport, zoom, selectedEntity]);

  // Zoom-adaptive + viewport-culled worldwide antennas (hidden when zoomed out below threshold)
  const { visibleAntennas, antennaIconSize } = useMemo(() => {
    if (!showStaticEntities) {
      return { visibleAntennas: [] as Antenna[], antennaIconSize: 22 };
    }
    const selectedAntennaId =
      selectedEntity?.category === "antennas" ? selectedEntity.id : null;
    const hoveredAntennaId = hoveredAntenna?.id ?? null;

    const list: Antenna[] = [];
    for (let i = 0; i < antennas.length; i++) {
      const ant = antennas[i];
      if (!isItemVisible("antennas", ant.id)) continue;
      if (!matchesSpatialFilter(ant.lat, ant.lon)) continue;

      const isPinned = ant.id === selectedAntennaId || ant.id === hoveredAntennaId;
      if (!isPinned && !isInViewport(ant.lat, ant.lon, viewport, isGlobe)) continue;

      if (!isPinned) {
        if (zoom < 4.8 && !isPriorityAntenna(ant)) continue;
        if (zoom < 6.5 && ant.power === "LOW") continue;
      }

      list.push(ant);
    }

    const iconSize = zoom < 4.8 ? 18 : zoom < 6.5 ? 21 : 24;
    return { visibleAntennas: list, antennaIconSize: iconSize };
  }, [
    showStaticEntities,
    antennas,
    isItemVisible,
    matchesSpatialFilter,
    viewport,
    zoom,
    selectedEntity,
    hoveredAntenna?.id,
  ]);

  const handleAircraftClick = useCallback(
    (aircraft: Aircraft) => selectEntity("airplanes", aircraft.id),
    [selectEntity]
  );

  const handleAirportClick = useCallback(
    (airport: Airport) => selectEntity("airports", airport.id),
    [selectEntity]
  );

  const handleAntennaClick = useCallback(
    (antenna: Antenna) => selectEntity("antennas", antenna.id),
    [selectEntity]
  );

  const handleCombinedAntennaHover = useCallback(
    (antenna: Antenna | null) => {
      handleHover(antenna);
      handleRadarHover(antenna);
    },
    [handleHover, handleRadarHover]
  );

  const visibleTracks = useMemo(
    () => tracks.filter((t) => t.visible),
    [tracks]
  );

  const staticLayers = useMemo(() => {
    if (!active) return [];
    const result = [];

    if (visibleAntennas.length > 0) {
      result.push(
        createAntennaLayer(visibleAntennas, {
          onAntennaClick: handleAntennaClick,
          onAntennaHover: handleCombinedAntennaHover,
          pickable,
          iconSize: antennaIconSize,
        })
      );
    }

    if (visibleAirports.length > 0) {
      result.push(
        ...createAirportLayer(visibleAirports, {
          onAirportClick: handleAirportClick,
          onAirportHover: handleHover,
          pickable,
          showLabels: airportLabels.length > 0,
          labelData: airportLabels,
          iconSize: airportIconSize,
        })
      );
    }

    return result;
  }, [
    active,
    visibleAirports,
    airportLabels,
    airportIconSize,
    visibleAntennas,
    antennaIconSize,
    handleAirportClick,
    handleAntennaClick,
    handleCombinedAntennaHover,
    handleHover,
    pickable,
  ]);

  // Animated radar scope layers rendered underneath antenna & aircraft icons on hover
  const radarHoverLayers = useMemo(() => {
    if (!active || !hoveredAntenna) return [];
    return createAntennaRadarLayers(hoveredAntenna, {
      sweepPhase,
      pulsePhase,
    });
  }, [active, hoveredAntenna, sweepPhase, pulsePhase]);

  const aircraftAndTrackLayers = useMemo(() => {
    if (!active) return [];
    const result = [];

    visibleTracks.forEach((track) => {
      const aircraft = liveAircraft.find((a) => a.id === track.aircraftId);
      if (aircraft) {
        const pathLayers = createFlightPathLayer(
          aircraft,
          getTrackPath(track.aircraftId)
        );
        if (pathLayers) result.push(...pathLayers);
      }
    });

    if (visibleAirplanes.length > 0) {
      result.push(
        ...createAircraftIconLayer(visibleAirplanes, {
          onAircraftClick: handleAircraftClick,
          onAircraftHover: handleHover,
          iconSize: airplaneSize,
          showAltitude: showAirplaneAltitude,
          pickable,
          billboard: isGlobe,
          motionVersion,
          telemetryVersion,
        })
      );
    }

    return result;
  }, [
    active,
    visibleTracks,
    liveAircraft,
    getTrackPath,
    visibleAirplanes,
    handleAircraftClick,
    handleHover,
    airplaneSize,
    showAirplaneAltitude,
    pickable,
    isGlobe,
    motionVersion,
    telemetryVersion,
  ]);

  const layers = useMemo(() => {
    if (!active) return [];
    return [...radarHoverLayers, ...staticLayers, ...aircraftAndTrackLayers];
  }, [active, radarHoverLayers, staticLayers, aircraftAndTrackLayers]);

  return (
    <DeckGLOverlay
      key={`${mapStyleId}-${isGlobe ? "globe" : "mercator"}`}
      isGlobe={isGlobe}
      layers={layers}
    />
  );
};

export default MapEntitiesLayer;
