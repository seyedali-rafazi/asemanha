import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { Aircraft } from "../types/Aircraft";
import {
  advanceAircraftSimInPlace,
  buildTrackPath,
  initAircraftSim,
  normalizeHeading,
  resolveHeadingDeg,
  type AircraftSimState,
} from "../utils/aircraftMovement";
import { useLocation } from "react-router-dom";
import { useAircraftListQuery } from "../../../../../hooks/useAircraftQueries";
import type { WebSocketStatus } from "../../../../../services/websocketService";
import type { AircraftQueryParams, BboxParams } from "../../../../../services/types";
import {
  DEFAULT_MIDDLE_EAST_BBOX,
  DEFAULT_MIDDLE_EAST_MOBILE_BBOX,
} from "../../../../../components/map/utils/mapDefaults";

export { DEFAULT_MIDDLE_EAST_BBOX, DEFAULT_MIDDLE_EAST_MOBILE_BBOX };

type TrackPoint = [number, number, number];
type Listener = () => void;

export interface AdvancedAircraftFilters {
  search?: string;
  airline?: string;
  aircraft_type?: string;
  origin?: string;
  destination?: string;
  country?: string;
  squawk?: string;
  min_altitude?: number;
  max_altitude?: number;
  min_speed?: number;
  max_speed?: number;
  on_ground?: boolean;
  scope?: "global" | "viewport";
}

export function hasActiveAdvancedFilters(
  filters: AdvancedAircraftFilters | null | undefined
): boolean {
  if (!filters) return false;
  return Boolean(
    filters.search?.trim() ||
      filters.airline?.trim() ||
      filters.aircraft_type?.trim() ||
      filters.origin?.trim() ||
      filters.destination?.trim() ||
      filters.country?.trim() ||
      filters.squawk?.trim() ||
      filters.min_altitude !== undefined ||
      filters.max_altitude !== undefined ||
      filters.min_speed !== undefined ||
      filters.max_speed !== undefined ||
      filters.on_ground !== undefined
  );
}

const GLOBAL_BBOX: BboxParams = {
  lamin: -90,
  lomin: -180,
  lamax: 90,
  lomax: 180,
};

interface LiveAircraftEngineContextValue {
  getAircraftById: (id: string) => Aircraft | null;
  getTrackPath: (id: string) => TrackPoint[];
  /** High-rate: position/heading animation (~20 Hz). Map should use this. */
  subscribeMotion: (listener: Listener) => () => void;
  /** Low-rate: fleet membership / telemetry refresh. Lists/panels should use this. */
  subscribeFleet: (listener: Listener) => () => void;
  /** @deprecated Prefer subscribeMotion or subscribeFleet */
  subscribe: (listener: Listener) => () => void;
  getSnapshot: () => Aircraft[];
  getMotionVersion: () => number;
  getTelemetryVersion: () => number;
  refreshFleet: () => Promise<void>;
  updateViewport: (bbox: BboxParams, zoom?: number) => void;
  advancedFilters: AdvancedAircraftFilters | null;
  hasActiveFilters: boolean;
  applyAdvancedFilters: (filters: AdvancedAircraftFilters | null) => void;
  clearAdvancedFilters: () => void;
}

interface LiveAircraftStatusContextValue {
  wsStatus: WebSocketStatus;
  isCached: boolean;
  lastUpdated: number | null;
  currentViewport: (BboxParams & { zoom?: number }) | null;
  isLoading: boolean;
  isFetching: boolean;
  isFilterApplying: boolean;
  advancedFilters: AdvancedAircraftFilters | null;
  hasActiveFilters: boolean;
  error: Error | null;
}

interface LiveAircraftProviderProps {
  children: ReactNode;
  active?: boolean;
}

const LiveAircraftEngineContext =
  createContext<LiveAircraftEngineContextValue | null>(null);
const LiveAircraftStatusContext =
  createContext<LiveAircraftStatusContextValue | null>(null);

/** Degrees of padding around the viewport for simulation (skip far off-screen planes). */
const SIM_VIEW_BUFFER_DEG = 0.75;
const FLEET_CACHE_STORAGE_KEY = "ase:fleet-snapshot:v1";
const FLEET_CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const FLEET_CACHE_MAX_ITEMS = 250;

interface StoredFleetSnapshot {
  savedAt: number;
  time: number;
  aircraft: Aircraft[];
}

function readStoredFleetSnapshot(): StoredFleetSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(FLEET_CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredFleetSnapshot;
    if (
      !parsed ||
      !Array.isArray(parsed.aircraft) ||
      parsed.aircraft.length === 0 ||
      Date.now() - Number(parsed.savedAt || 0) > FLEET_CACHE_MAX_AGE_MS
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeStoredFleetSnapshot(aircraft: Aircraft[], time: number) {
  if (typeof window === "undefined" || aircraft.length === 0) return;
  try {
    const payload: StoredFleetSnapshot = {
      savedAt: Date.now(),
      time,
      aircraft: aircraft.slice(0, FLEET_CACHE_MAX_ITEMS),
    };
    window.localStorage.setItem(FLEET_CACHE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

function wrapLon(lng: number): number {
  const w = (((lng + 180) % 360) + 360) % 360 - 180;
  return w === -180 && lng > 0 ? 180 : w;
}

function getLonSpan(lomin: number, lomax: number): number {
  if (lomin <= -179.9 && lomax >= 179.9) return 360;
  return lomin <= lomax ? lomax - lomin : 360 - (lomin - lomax);
}

function isPointInBbox(
  lat: number,
  lon: number,
  vp: BboxParams | null,
  latBuffer = 0,
  lonBuffer = 0
): boolean {
  if (!vp) return true;
  const minLat = (vp.lamin ?? -90) - latBuffer;
  const maxLat = (vp.lamax ?? 90) + latBuffer;
  if (lat < minLat || lat > maxLat) return false;

  const rawMinLon = vp.lomin ?? -180;
  const rawMaxLon = vp.lomax ?? 180;
  const span = getLonSpan(rawMinLon, rawMaxLon);
  if (span + lonBuffer * 2 >= 359) return true;

  const minLon = wrapLon(rawMinLon - lonBuffer);
  const maxLon = wrapLon(rawMaxLon + lonBuffer);
  const normLon = wrapLon(lon);

  if (minLon <= maxLon) {
    return normLon >= minLon && normLon <= maxLon;
  }
  return normLon >= minLon || normLon <= maxLon;
}

function isInSimViewport(
  lat: number,
  lon: number,
  vp: BboxParams | null
): boolean {
  return isPointInBbox(lat, lon, vp, SIM_VIEW_BUFFER_DEG, SIM_VIEW_BUFFER_DEG);
}

function isBboxCoveredBy(inner: BboxParams, outer: BboxParams | null): boolean {
  if (!outer) return false;
  const iMinLat = inner.lamin ?? -85;
  const iMaxLat = inner.lamax ?? 85;
  const oMinLat = outer.lamin ?? -85;
  const oMaxLat = outer.lamax ?? 85;
  if (iMinLat < oMinLat - 1e-6 || iMaxLat > oMaxLat + 1e-6) {
    return false;
  }

  const iMinLon = inner.lomin ?? -180;
  const iMaxLon = inner.lomax ?? 180;
  const oMinLon = outer.lomin ?? -180;
  const oMaxLon = outer.lomax ?? 180;

  const outerSpan = getLonSpan(oMinLon, oMaxLon);
  if (outerSpan >= 359) return true;

  const innerSpan = getLonSpan(iMinLon, iMaxLon);
  if (innerSpan > outerSpan + 1e-6) return false;

  const relStart = (((iMinLon - oMinLon) % 360) + 360) % 360;
  return relStart + innerSpan <= outerSpan + 1e-6;
}

/** Shrink oversized query bounds (e.g. after zooming out to world view then zooming back in). */
function shouldShrinkQueryViewport(
  inner: BboxParams,
  outer: BboxParams | null
): boolean {
  if (!outer) return false;
  const iLatSpan = Math.max(1, (inner.lamax ?? 85) - (inner.lamin ?? -85));
  const oLatSpan = Math.max(1, (outer.lamax ?? 85) - (outer.lamin ?? -85));
  const iLonSpan = Math.max(1, getLonSpan(inner.lomin ?? -180, inner.lomax ?? 180));
  const oLonSpan = Math.max(1, getLonSpan(outer.lomin ?? -180, outer.lomax ?? 180));

  return (
    (oLatSpan > 40 && oLatSpan > iLatSpan * 3) ||
    (oLonSpan > 60 && oLonSpan > iLonSpan * 3)
  );
}

function areBboxesEqual(a: BboxParams | null, b: BboxParams | null): boolean {
  if (!a || !b) return false;
  return (
    a.lamin === b.lamin &&
    a.lamax === b.lamax &&
    a.lomin === b.lomin &&
    a.lomax === b.lomax
  );
}

/** Pad fetch bounds modestly so small pans don't spam refetches without over-fetching. */
function expandBbox(bbox: BboxParams, padRatio = 0.2): BboxParams {
  const lamin = bbox.lamin ?? -85;
  const lamax = bbox.lamax ?? 85;
  const lomin = bbox.lomin ?? -180;
  const lomax = bbox.lomax ?? 180;

  const latSpan = Math.max(2, lamax - lamin);
  const latPad = Math.min(12, latSpan * padRatio);

  const lonSpan = getLonSpan(lomin, lomax);
  const lonPad = Math.min(18, Math.max(2, lonSpan) * padRatio);

  let nextLomin: number;
  let nextLomax: number;
  if (lonSpan + lonPad * 2 >= 355) {
    nextLomin = -180;
    nextLomax = 180;
  } else {
    nextLomin = Number(wrapLon(lomin - lonPad).toFixed(2));
    nextLomax = Number(wrapLon(lomax + lonPad).toFixed(2));
  }

  return {
    lamin: Number(Math.max(-85, lamin - latPad).toFixed(2)),
    lamax: Number(Math.min(85, lamax + latPad).toFixed(2)),
    lomin: nextLomin,
    lomax: nextLomax,
  };
}

export function LiveAircraftProvider({
  children,
  active = true,
}: LiveAircraftProviderProps) {
  const location = useLocation();
  const isHome = location.pathname === "/";
  const isEffectiveActive = Boolean(active && isHome);

  const motionListenersRef = useRef<Set<Listener>>(new Set());
  const fleetListenersRef = useRef<Set<Listener>>(new Set());
  const simStatesRef = useRef<Map<string, AircraftSimState>>(new Map());
  const routesRef = useRef<Map<string, [number, number][]>>(new Map());
  const fleetMapRef = useRef<Map<string, Aircraft>>(new Map());
  const lastSeenRef = useRef<Map<string, number>>(new Map());
  const aircraftRef = useRef<Aircraft[]>([]);
  const motionVersionRef = useRef(0);
  const telemetryVersionRef = useRef(0);

  const [wsStatus] = useState<WebSocketStatus>("disconnected");
  const [isCached, setIsCached] = useState<boolean>(false);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);
  const initialViewport =
    typeof window !== "undefined" && window.innerWidth < 600
      ? DEFAULT_MIDDLE_EAST_MOBILE_BBOX
      : DEFAULT_MIDDLE_EAST_BBOX;

  const [currentViewport, setCurrentViewport] = useState<
    (BboxParams & { zoom?: number }) | null
  >(() => initialViewport);
  const [queryViewport, setQueryViewport] = useState<BboxParams>(() =>
    expandBbox(initialViewport)
  );
  const [advancedFilters, setAdvancedFilters] =
    useState<AdvancedAircraftFilters | null>(null);
  const [filterRequestNonce, setFilterRequestNonce] = useState(0);
  const [isFilterApplying, setIsFilterApplying] = useState(false);
  const replaceNextResponseRef = useRef(false);

  const hasActiveFilters = useMemo(
    () => hasActiveAdvancedFilters(advancedFilters),
    [advancedFilters]
  );

  const activeRef = useRef(isEffectiveActive);
  activeRef.current = isEffectiveActive;

  const currentViewportRef = useRef(currentViewport);
  currentViewportRef.current = currentViewport;

  const queryViewportRef = useRef<BboxParams>(queryViewport);
  queryViewportRef.current = queryViewport;

  // Tracks the last bounding box that actually resolved from the backend.
  // Never updated until a non-placeholder, non-error response arrives.
  const fetchedViewportRef = useRef<BboxParams | null>(null);
  const isFetchingRef = useRef(false);

  const subscribeMotion = useCallback((listener: Listener) => {
    motionListenersRef.current.add(listener);
    return () => motionListenersRef.current.delete(listener);
  }, []);

  const subscribeFleet = useCallback((listener: Listener) => {
    fleetListenersRef.current.add(listener);
    return () => fleetListenersRef.current.delete(listener);
  }, []);

  /** Legacy: both channels (prefer explicit hooks). */
  const subscribe = useCallback((listener: Listener) => {
    motionListenersRef.current.add(listener);
    fleetListenersRef.current.add(listener);
    return () => {
      motionListenersRef.current.delete(listener);
      fleetListenersRef.current.delete(listener);
    };
  }, []);

  const getSnapshot = useCallback(() => aircraftRef.current, []);
  const getMotionVersion = useCallback(() => motionVersionRef.current, []);
  const getTelemetryVersion = useCallback(() => telemetryVersionRef.current, []);

  const notifyMotion = useCallback(() => {
    motionListenersRef.current.forEach((listener) => listener());
  }, []);

  const notifyFleet = useCallback(() => {
    fleetListenersRef.current.forEach((listener) => listener());
  }, []);

  /**
   * Merge telemetry into the live fleet in place.
   * When replaceMode is true (active backend filter or right after clearing),
   * reconciles immediately to match the backend response.
   */
  const handleIncomingAircraft = useCallback(
    (
      incoming: Aircraft[] = [],
      cached: boolean = false,
      time?: number,
      replaceMode: boolean = false
    ) => {
      const localNowSec = Math.floor(Date.now() / 1000);
      const telemetryTs = time || localNowSec;
      const simMap = simStatesRef.current;
      const routeMap = routesRef.current;
      const fleetMap = fleetMapRef.current;
      const lastSeenMap = lastSeenRef.current;
      const vp = currentViewportRef.current;
      const fetchedVp = fetchedViewportRef.current;
      const liveList = aircraftRef.current;
      const liveById = new Map(liveList.map((a) => [a.id, a]));

      // Empty payloads: clear immediately when a filter is active; otherwise soft-prune only.
      if (!incoming.length) {
        if (replaceMode) {
          const hadItems = liveList.length > 0 || fleetMap.size > 0;
          fleetMap.clear();
          simMap.clear();
          routeMap.clear();
          lastSeenMap.clear();
          aircraftRef.current = [];
          if (hadItems) {
            motionVersionRef.current += 1;
            telemetryVersionRef.current += 1;
            notifyMotion();
            notifyFleet();
          }
          setIsCached(cached);
          setLastUpdated(telemetryTs);
          return;
        }

        let removed = false;
        for (const [id, seenTime] of [...lastSeenMap.entries()]) {
          if (localNowSec - seenTime <= 180) continue;
          fleetMap.delete(id);
          simMap.delete(id);
          routeMap.delete(id);
          lastSeenMap.delete(id);
          if (liveById.delete(id)) removed = true;
        }
        if (removed) {
          aircraftRef.current = liveList.filter((a) => liveById.has(a.id));
          motionVersionRef.current += 1;
          telemetryVersionRef.current += 1;
          notifyMotion();
          notifyFleet();
        }
        setIsCached(cached);
        setLastUpdated(telemetryTs);
        return;
      }

      const incomingIds = new Set<string>();
      const added: Aircraft[] = [];
      let membershipChanged = false;
      let metadataChanged = false;
      let positionChanged = false;

      for (const item of incoming) {
        if (!item || !item.id) continue;
        incomingIds.add(item.id);
        const prevRaw = fleetMap.get(item.id);
        fleetMap.set(item.id, item);
        lastSeenMap.set(item.id, localNowSec);

        if (item.path && item.path.length > 0) {
          routeMap.set(item.id, item.path);
        }

        const hasNewTelemetryPosition =
          !prevRaw ||
          prevRaw.lat !== item.lat ||
          prevRaw.lon !== item.lon ||
          prevRaw.lastUpdate !== item.lastUpdate;
        const hasNewTelemetryHeading =
          !prevRaw ||
          prevRaw.heading_deg !== item.heading_deg ||
          prevRaw.lastUpdate !== item.lastUpdate;

        let sim = simMap.get(item.id);
        if (!sim) {
          sim = initAircraftSim(item);
          simMap.set(item.id, sim);
        } else {
          // Only reconcile simulation against genuinely new telemetry;
          // ignore re-sent identical cached coordinates (e.g. after panning).
          if (hasNewTelemetryPosition) {
            const latDiff = Math.abs(sim.lat - item.lat);
            const lonDiff = Math.abs(sim.lon - item.lon);
            if (latDiff > 0.03 || lonDiff > 0.03) {
              sim.lat = item.lat;
              sim.lon = item.lon;
            }
          }
          if (hasNewTelemetryHeading) {
            const nextHeading = normalizeHeading(item.heading_deg);
            if (nextHeading !== null) {
              sim.heading_deg = nextHeading;
            }
          }
          if (!Number.isFinite(sim.heading_deg)) {
            sim.heading_deg = resolveHeadingDeg(
              item,
              sim.lat,
              sim.lon,
              sim.segmentIndex
            );
          }
        }

        const resolvedHeading = Number.isFinite(sim.heading_deg)
          ? sim.heading_deg
          : resolveHeadingDeg(item, sim.lat, sim.lon, sim.segmentIndex);

        const existing = liveById.get(item.id);
        if (existing) {
          const fieldsChanged =
            existing.callsign !== item.callsign ||
            existing.airline !== item.airline ||
            existing.aircraftType !== item.aircraftType ||
            existing.aircraft_icao !== item.aircraft_icao ||
            existing.category !== item.category ||
            existing.model !== item.model ||
            existing.manufacturer !== item.manufacturer ||
            existing.altitude_ft !== item.altitude_ft ||
            existing.speed_kts !== item.speed_kts ||
            existing.origin_city !== item.origin_city ||
            existing.destination_city !== item.destination_city ||
            existing.lastUpdate !== item.lastUpdate;

          const poseChanged =
            existing.lat !== sim.lat ||
            existing.lon !== sim.lon ||
            existing.heading_deg !== resolvedHeading;

          if (fieldsChanged) {
            // Update fields in place — keep the same object identity for Deck.gl.
            existing.callsign = item.callsign;
            existing.airline = item.airline;
            existing.aircraftType = item.aircraftType;
            existing.aircraft_icao = item.aircraft_icao;
            existing.category = item.category;
            existing.model = item.model;
            existing.manufacturer = item.manufacturer;
            existing.altitude_ft = item.altitude_ft;
            existing.speed_kts = item.speed_kts;
            existing.origin_city = item.origin_city;
            existing.destination_city = item.destination_city;
            existing.path = item.path;
            existing.lastUpdate = item.lastUpdate;
            metadataChanged = true;
          }

          if (poseChanged) {
            existing.lat = sim.lat;
            existing.lon = sim.lon;
            existing.heading_deg = resolvedHeading;
            positionChanged = true;
          }
        } else {
          const live: Aircraft = {
            ...item,
            lat: sim.lat,
            lon: sim.lon,
            heading_deg: resolvedHeading,
          };
          added.push(live);
          liveById.set(item.id, live);
          membershipChanged = true;
        }
      }

      // Prune: immediately when replaceMode is true, or soft-prune stale/off-screen items otherwise.
      const toRemove: string[] = [];
      for (const [id, seenTime] of lastSeenMap.entries()) {
        if (incomingIds.has(id)) continue;
        if (replaceMode) {
          toRemove.push(id);
          continue;
        }
        const item = fleetMap.get(id);
        const age = localNowSec - seenTime;
        const isStale = age > 180;

        const isOutOfCurrentView =
          vp && item ? !isPointInBbox(item.lat, item.lon, vp, 1.0, 1.5) : false;
        const isOutOfFetchedView =
          fetchedVp && item ? !isPointInBbox(item.lat, item.lon, fetchedVp, 0.5, 0.5) : true;

        // Grace period so a partial/new-bbox response does not wipe the fleet.
        const missingLongEnough = age > 60;
        if (
          isStale ||
          (isOutOfCurrentView && isOutOfFetchedView && missingLongEnough)
        ) {
          toRemove.push(id);
        }
      }

      if (toRemove.length > 0) {
        for (const id of toRemove) {
          fleetMap.delete(id);
          simMap.delete(id);
          routeMap.delete(id);
          lastSeenMap.delete(id);
          liveById.delete(id);
        }
        const retained = liveList.filter((a) => liveById.has(a.id));
        aircraftRef.current = added.length > 0 ? [...retained, ...added] : retained;
        membershipChanged = true;
      } else if (added.length > 0) {
        // Expose a fresh array reference without mutating the previous snapshot in place.
        aircraftRef.current = [...liveList, ...added];
      }

      setIsCached(cached);
      setLastUpdated(telemetryTs);

      if (membershipChanged || metadataChanged) {
        // Fleet hook compares snapshot by reference; ensure it changes only when needed.
        if (aircraftRef.current === liveList) {
          aircraftRef.current = liveList.slice();
        }
        telemetryVersionRef.current += 1;
        notifyFleet();
      }

      if (membershipChanged || positionChanged || metadataChanged) {
        motionVersionRef.current += 1;
        notifyMotion();
      }
    },
    [notifyMotion, notifyFleet]
  );

  const activeQueryParams = useMemo<AircraftQueryParams>(() => {
    if (!hasActiveFilters || !advancedFilters) {
      return queryViewport;
    }

    const scope = advancedFilters.scope ?? "global";
    const baseBbox = scope === "viewport" ? queryViewport : GLOBAL_BBOX;
    const params: AircraftQueryParams = { ...baseBbox };

    if (advancedFilters.search?.trim()) params.search = advancedFilters.search.trim();
    if (advancedFilters.airline?.trim()) params.airline = advancedFilters.airline.trim();
    if (advancedFilters.aircraft_type?.trim()) {
      params.aircraft_type = advancedFilters.aircraft_type.trim();
    }
    if (advancedFilters.origin?.trim()) params.origin = advancedFilters.origin.trim();
    if (advancedFilters.destination?.trim()) {
      params.destination = advancedFilters.destination.trim();
    }
    if (advancedFilters.country?.trim()) params.country = advancedFilters.country.trim();
    if (advancedFilters.squawk?.trim()) params.squawk = advancedFilters.squawk.trim();
    if (advancedFilters.min_altitude !== undefined) {
      params.min_altitude = advancedFilters.min_altitude;
    }
    if (advancedFilters.max_altitude !== undefined) {
      params.max_altitude = advancedFilters.max_altitude;
    }
    if (advancedFilters.min_speed !== undefined) {
      params.min_speed = advancedFilters.min_speed;
    }
    if (advancedFilters.max_speed !== undefined) {
      params.max_speed = advancedFilters.max_speed;
    }
    if (advancedFilters.on_ground !== undefined) {
      params.on_ground = advancedFilters.on_ground;
    }

    return params;
  }, [hasActiveFilters, advancedFilters, queryViewport]);

  const aircraftQuery = useAircraftListQuery(activeQueryParams, {
    enabled: isEffectiveActive,
    staleTime: 10000,
    refetchInterval: 10000,
  });

  const refetchRef = useRef(aircraftQuery.refetch);
  refetchRef.current = aircraftQuery.refetch;
  isFetchingRef.current = aircraftQuery.isFetching;

  const applyAdvancedFilters = useCallback(
    (filters: AdvancedAircraftFilters | null) => {
      replaceNextResponseRef.current = true;
      setIsFilterApplying(true);
      if (!hasActiveAdvancedFilters(filters)) {
        setAdvancedFilters(null);
      } else {
        setAdvancedFilters(filters);
      }
      setFilterRequestNonce((n) => n + 1);
    },
    []
  );

  const clearAdvancedFilters = useCallback(() => {
    replaceNextResponseRef.current = true;
    setIsFilterApplying(false);
    setAdvancedFilters(null);
    setFilterRequestNonce((n) => n + 1);
  }, []);

  // Trigger a fresh backend request whenever the user submits or clears filters,
  // and always settle isFilterApplying once that exact request finishes.
  useEffect(() => {
    if (filterRequestNonce === 0) return;
    if (!activeRef.current) {
      setIsFilterApplying(false);
      return;
    }
    let cancelled = false;
    void refetchRef.current().finally(() => {
      if (!cancelled) {
        setIsFilterApplying(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [filterRequestNonce]);

  // Hydrate immediately from the last known snapshot so the map is populated
  // even if the backend is waking from cold start or the initial fetch is slow.
  const hydratedFromStorageRef = useRef(false);
  useEffect(() => {
    if (hydratedFromStorageRef.current) return;
    hydratedFromStorageRef.current = true;
    const stored = readStoredFleetSnapshot();
    if (stored && aircraftRef.current.length === 0) {
      handleIncomingAircraft(stored.aircraft, true, stored.time);
    }
  }, [handleIncomingAircraft]);

  // Sync React Query updates into live fleet (skip placeholder/previous bbox data & errors).
  useEffect(() => {
    if (
      !aircraftQuery.data ||
      aircraftQuery.isPlaceholderData ||
      aircraftQuery.isError
    ) {
      return;
    }
    const incoming = aircraftQuery.data.aircraft || [];
    const ts = aircraftQuery.data.time || Math.floor(Date.now() / 1000);
    const shouldReplace = hasActiveFilters || replaceNextResponseRef.current;
    replaceNextResponseRef.current = false;

    // Mark this queryViewport as actually fetched before pruning/merging.
    fetchedViewportRef.current =
      hasActiveFilters && (advancedFilters?.scope ?? "global") === "global"
        ? GLOBAL_BBOX
        : queryViewport;
    handleIncomingAircraft(incoming, aircraftQuery.data.cached, ts, shouldReplace);
    if (!hasActiveFilters && incoming.length > 0) {
      writeStoredFleetSnapshot(incoming, ts);
    }
  }, [
    aircraftQuery.data,
    aircraftQuery.dataUpdatedAt,
    aircraftQuery.isPlaceholderData,
    aircraftQuery.isError,
    queryViewport,
    hasActiveFilters,
    advancedFilters?.scope,
    handleIncomingAircraft,
  ]);

  const updateViewport = useCallback((bbox: BboxParams, zoom?: number) => {
    const nextViewport = { ...bbox, zoom };
    currentViewportRef.current = nextViewport;
    setCurrentViewport(nextViewport);

    const fetchedCovered = isBboxCoveredBy(bbox, fetchedViewportRef.current);
    const queryCovered = isBboxCoveredBy(bbox, queryViewportRef.current);
    const shouldShrink = shouldShrinkQueryViewport(bbox, queryViewportRef.current);

    // Fetch whenever:
    // 1. The map moved outside the currently requested padded bbox, OR
    // 2. The user zoomed in significantly from a huge/global bbox (shrink poll payload), OR
    // 3. The map isn't covered by any successfully-fetched bbox yet and nothing is in flight.
    if (!queryCovered || shouldShrink) {
      const expanded = expandBbox(bbox);
      if (!areBboxesEqual(expanded, queryViewportRef.current)) {
        queryViewportRef.current = expanded;
        setQueryViewport(expanded);
      } else if (!fetchedCovered && !isFetchingRef.current) {
        void refetchRef.current();
      }
    } else if (!fetchedCovered && !isFetchingRef.current) {
      // Previous request for this region failed or was aborted — retry for the new viewport.
      const expanded = expandBbox(bbox);
      if (!areBboxesEqual(expanded, queryViewportRef.current)) {
        queryViewportRef.current = expanded;
        setQueryViewport(expanded);
      } else {
        void refetchRef.current();
      }
    }
  }, []);

  const refreshFleet = useCallback(async () => {
    try {
      await refetchRef.current();
    } catch (err) {
      console.warn("[LiveAircraft] Failed to refresh fleet with React Query:", err);
    }
  }, []);

  // Smooth interpolation — sim + publish at 20 Hz (not every rAF)
  useEffect(() => {
    if (!isEffectiveActive) return;

    let frameId = 0;
    let lastTime = performance.now();
    let renderAccumulator = 0;
    const renderInterval = 1 / 20;

    const tick = (now: number) => {
      if (!activeRef.current) return;

      const delta = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      renderAccumulator += delta;

      if (renderAccumulator >= renderInterval) {
        const simDelta = renderAccumulator;
        renderAccumulator = 0;

        const list = aircraftRef.current;
        const vp = currentViewportRef.current;
        const simMap = simStatesRef.current;
        const routeMap = routesRef.current;
        let moved = false;

        for (let i = 0; i < list.length; i++) {
          const item = list[i];
          // Skip CPU work for planes well outside the current camera.
          if (!isInSimViewport(item.lat, item.lon, vp)) continue;

          const route = routeMap.get(item.id) ?? item.path;
          let sim = simMap.get(item.id);
          if (!sim) {
            sim = initAircraftSim(item);
            simMap.set(item.id, sim);
          }

          advanceAircraftSimInPlace(sim, route, item.speed_kts, simDelta);
          item.lat = sim.lat;
          item.lon = sim.lon;
          item.heading_deg = Number.isFinite(sim.heading_deg)
            ? sim.heading_deg
            : resolveHeadingDeg(item, sim.lat, sim.lon, sim.segmentIndex);
          moved = true;
        }

        if (moved) {
          motionVersionRef.current += 1;
          // Same array + mutated objects; consumers re-render via motionVersion.
          notifyMotion();
        }
      }

      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [isEffectiveActive, notifyMotion]);

  const getAircraftById = useCallback(
    (id: string) =>
      aircraftRef.current.find((item) => item.id === id) ||
      fleetMapRef.current.get(id) ||
      null,
    []
  );

  const getTrackPath = useCallback((id: string): TrackPoint[] => {
    const item =
      fleetMapRef.current.get(id) ||
      aircraftRef.current.find((a) => a.id === id);
    if (!item) return [];

    const sim = simStatesRef.current.get(id);
    const live = aircraftRef.current.find((a) => a.id === id);
    const merged = live ? { ...item, ...live } : item;
    return buildTrackPath(merged, sim);
  }, []);

  const engineValue = useMemo<LiveAircraftEngineContextValue>(
    () => ({
      getAircraftById,
      getTrackPath,
      subscribeMotion,
      subscribeFleet,
      subscribe,
      getSnapshot,
      getMotionVersion,
      getTelemetryVersion,
      refreshFleet,
      updateViewport,
      advancedFilters,
      hasActiveFilters,
      applyAdvancedFilters,
      clearAdvancedFilters,
    }),
    [
      getAircraftById,
      getTrackPath,
      subscribeMotion,
      subscribeFleet,
      subscribe,
      getSnapshot,
      getMotionVersion,
      getTelemetryVersion,
      refreshFleet,
      updateViewport,
      advancedFilters,
      hasActiveFilters,
      applyAdvancedFilters,
      clearAdvancedFilters,
    ]
  );

  const statusValue = useMemo<LiveAircraftStatusContextValue>(
    () => ({
      wsStatus,
      isCached,
      lastUpdated,
      currentViewport,
      isLoading: aircraftQuery.isLoading,
      isFetching: aircraftQuery.isFetching,
      isFilterApplying,
      advancedFilters,
      hasActiveFilters,
      error: aircraftQuery.error ?? null,
    }),
    [
      wsStatus,
      isCached,
      lastUpdated,
      currentViewport,
      aircraftQuery.isLoading,
      aircraftQuery.isFetching,
      isFilterApplying,
      advancedFilters,
      hasActiveFilters,
      aircraftQuery.error,
    ]
  );

  return (
    <LiveAircraftEngineContext.Provider value={engineValue}>
      <LiveAircraftStatusContext.Provider value={statusValue}>
        {children}
      </LiveAircraftStatusContext.Provider>
    </LiveAircraftEngineContext.Provider>
  );
}

/** High-rate positions for the map (animation). Prefer motionVersion + getSnapshot. */
export function useLiveAircraftSnapshot(): Aircraft[] {
  const context = useContext(LiveAircraftEngineContext);
  if (!context) {
    throw new Error(
      "useLiveAircraftSnapshot must be used within LiveAircraftProvider"
    );
  }
  // Re-render when motionVersion changes; snapshot array ref is stable between fleet updates.
  useSyncExternalStore(
    context.subscribeMotion,
    context.getMotionVersion,
    context.getMotionVersion
  );
  return context.getSnapshot();
}

/** Low-rate fleet membership for lists/panels (not every animation tick). */
export function useLiveAircraftFleetSnapshot(): Aircraft[] {
  const context = useContext(LiveAircraftEngineContext);
  if (!context) {
    throw new Error(
      "useLiveAircraftFleetSnapshot must be used within LiveAircraftProvider"
    );
  }
  return useSyncExternalStore(
    context.subscribeFleet,
    context.getSnapshot,
    context.getSnapshot
  );
}

export function useLiveAircraftMotionVersion(): number {
  const context = useContext(LiveAircraftEngineContext);
  if (!context) {
    throw new Error(
      "useLiveAircraftMotionVersion must be used within LiveAircraftProvider"
    );
  }
  return useSyncExternalStore(
    context.subscribeMotion,
    context.getMotionVersion,
    context.getMotionVersion
  );
}

export function useLiveAircraftTelemetryVersion(): number {
  const context = useContext(LiveAircraftEngineContext);
  if (!context) {
    throw new Error(
      "useLiveAircraftTelemetryVersion must be used within LiveAircraftProvider"
    );
  }
  return useSyncExternalStore(
    context.subscribeFleet,
    context.getTelemetryVersion,
    context.getTelemetryVersion
  );
}

export function useLiveAircraftEngine() {
  const context = useContext(LiveAircraftEngineContext);
  if (!context) {
    throw new Error(
      "useLiveAircraftEngine must be used within LiveAircraftProvider"
    );
  }
  return context;
}

export function useLiveAircraftStatus() {
  const context = useContext(LiveAircraftStatusContext);
  if (!context) {
    throw new Error(
      "useLiveAircraftStatus must be used within LiveAircraftProvider"
    );
  }
  return context;
}
