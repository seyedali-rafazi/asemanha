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
import { useLocation } from "react-router-dom";
import type { Aircraft } from "../types/aircraft.types";
import type {
  AdvancedAircraftFilters,
  BboxParams,
  WebSocketStatus,
} from "../types/telemetry.types";
import {
  advanceAircraftSimInPlace,
  buildTrackPath,
  initAircraftSim,
  resolveHeadingDeg,
  type AircraftSimState,
} from "../processors/aircraftMovement";
import {
  areBboxesEqual,
  expandBbox,
  GLOBAL_BBOX,
  isBboxCoveredBy,
  isInSimViewport,
  shouldShrinkQueryViewport,
} from "../processors/viewportBbox";
import {
  buildAircraftQueryParams,
  hasActiveAdvancedFilters,
  reconcileIncomingAircraft,
} from "../processors/fleetReconciler";
import {
  readStoredFleetSnapshot,
  writeStoredFleetSnapshot,
} from "../buffers/fleetSnapshotCache";
import { useAircraftListQuery } from "../hooks/useAircraftQueries";
import {
  DEFAULT_MIDDLE_EAST_BBOX,
  DEFAULT_MIDDLE_EAST_MOBILE_BBOX,
} from "../../map/utils/mapDefaults";

export {
  DEFAULT_MIDDLE_EAST_BBOX,
  DEFAULT_MIDDLE_EAST_MOBILE_BBOX,
  hasActiveAdvancedFilters,
};
export type { AdvancedAircraftFilters };

type TrackPoint = [number, number, number];
type Listener = () => void;

interface LiveAircraftEngineContextValue {
  getAircraftById: (id: string) => Aircraft | null;
  getTrackPath: (id: string) => TrackPoint[];
  /** High-rate: position/heading animation (~20 Hz). Map should use this. */
  subscribeMotion: (listener: Listener) => () => void;
  /** Low-rate: fleet membership / telemetry refresh. Lists/panels should use this. */
  subscribeFleet: (listener: Listener) => () => void;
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
  const liveByIdRef = useRef<Map<string, Aircraft>>(new Map());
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

  const getSnapshot = useCallback(() => aircraftRef.current, []);
  const getMotionVersion = useCallback(() => motionVersionRef.current, []);
  const getTelemetryVersion = useCallback(() => telemetryVersionRef.current, []);

  const notifyMotion = useCallback(() => {
    motionListenersRef.current.forEach((listener) => listener());
  }, []);

  const notifyFleet = useCallback(() => {
    fleetListenersRef.current.forEach((listener) => listener());
  }, []);

  const handleIncomingAircraft = useCallback(
    (
      incoming: Aircraft[] = [],
      cached: boolean = false,
      time?: number,
      replaceMode: boolean = false
    ) => {
      const localNowSec = Math.floor(Date.now() / 1000);
      const telemetryTs = time || localNowSec;

      const result = reconcileIncomingAircraft(
        {
          simMap: simStatesRef.current,
          routeMap: routesRef.current,
          fleetMap: fleetMapRef.current,
          lastSeenMap: lastSeenRef.current,
          liveById: liveByIdRef.current,
          liveList: aircraftRef.current,
        },
        incoming,
        currentViewportRef.current,
        fetchedViewportRef.current,
        localNowSec,
        replaceMode
      );

      aircraftRef.current = result.nextList;
      setIsCached(cached);
      setLastUpdated(telemetryTs);

      if (result.fleetChanged) {
        telemetryVersionRef.current += 1;
        notifyFleet();
      }

      if (result.motionChanged) {
        motionVersionRef.current += 1;
        notifyMotion();
      }
    },
    [notifyMotion, notifyFleet]
  );

  const activeQueryParams = useMemo(
    () => buildAircraftQueryParams(queryViewport, advancedFilters, hasActiveFilters),
    [queryViewport, advancedFilters, hasActiveFilters]
  );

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
      setAdvancedFilters(hasActiveAdvancedFilters(filters) ? filters : null);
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

  const hydratedFromStorageRef = useRef(false);
  useEffect(() => {
    if (hydratedFromStorageRef.current) return;
    hydratedFromStorageRef.current = true;
    const stored = readStoredFleetSnapshot();
    if (stored && aircraftRef.current.length === 0) {
      handleIncomingAircraft(stored.aircraft, true, stored.time);
    }
  }, [handleIncomingAircraft]);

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

    if (!queryCovered || shouldShrink) {
      const expanded = expandBbox(bbox);
      if (!areBboxesEqual(expanded, queryViewportRef.current)) {
        queryViewportRef.current = expanded;
        setQueryViewport(expanded);
      } else if (!fetchedCovered && !isFetchingRef.current) {
        void refetchRef.current();
      }
    } else if (!fetchedCovered && !isFetchingRef.current) {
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

  // Smooth dead-reckoning interpolation published at 20 Hz.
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
          notifyMotion();
        }
      }

      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [isEffectiveActive, notifyMotion]);

  // O(1) lookups via liveByIdRef / fleetMapRef
  const getAircraftById = useCallback(
    (id: string) => liveByIdRef.current.get(id) ?? fleetMapRef.current.get(id) ?? null,
    []
  );

  const getTrackPath = useCallback((id: string): TrackPoint[] => {
    const raw = fleetMapRef.current.get(id);
    const live = liveByIdRef.current.get(id);
    const item = raw ?? live;
    if (!item) return [];

    const sim = simStatesRef.current.get(id);
    const merged = live && raw ? { ...raw, ...live } : item;
    return buildTrackPath(merged, sim);
  }, []);

  const engineValue = useMemo<LiveAircraftEngineContextValue>(
    () => ({
      getAircraftById,
      getTrackPath,
      subscribeMotion,
      subscribeFleet,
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

/** High-rate positions for the map (animation). */
export function useLiveAircraftSnapshot(): Aircraft[] {
  const context = useContext(LiveAircraftEngineContext);
  if (!context) {
    throw new Error(
      "useLiveAircraftSnapshot must be used within LiveAircraftProvider"
    );
  }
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
