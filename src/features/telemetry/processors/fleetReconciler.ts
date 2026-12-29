import type { Aircraft } from "../types/aircraft.types";
import type {
  AdvancedAircraftFilters,
  AircraftQueryParams,
  BboxParams,
} from "../types/telemetry.types";
import {
  initAircraftSim,
  normalizeHeading,
  resolveHeadingDeg,
  type AircraftSimState,
} from "./aircraftMovement";
import { GLOBAL_BBOX, isPointInBbox } from "./viewportBbox";

export interface TelemetryStores {
  simMap: Map<string, AircraftSimState>;
  routeMap: Map<string, [number, number][]>;
  fleetMap: Map<string, Aircraft>;
  lastSeenMap: Map<string, number>;
  liveById: Map<string, Aircraft>;
  liveList: Aircraft[];
}

export interface ReconcileResult {
  nextList: Aircraft[];
  fleetChanged: boolean;
  motionChanged: boolean;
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

export function buildAircraftQueryParams(
  queryViewport: BboxParams,
  advancedFilters: AdvancedAircraftFilters | null,
  hasActiveFilters: boolean
): AircraftQueryParams {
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
}

/**
 * Reconciles incoming telemetry into the live fleet in place, keeping object
 * identities stable for deck.gl attribute updates and pruning stale flights.
 */
export function reconcileIncomingAircraft(
  stores: TelemetryStores,
  incoming: Aircraft[],
  currentViewport: BboxParams | null,
  fetchedViewport: BboxParams | null,
  localNowSec: number,
  replaceMode: boolean
): ReconcileResult {
  const { simMap, routeMap, fleetMap, lastSeenMap, liveById, liveList } = stores;

  // Empty payloads: clear immediately when a filter is active; otherwise soft-prune only.
  if (!incoming.length) {
    if (replaceMode) {
      const hadItems = liveList.length > 0 || fleetMap.size > 0;
      fleetMap.clear();
      simMap.clear();
      routeMap.clear();
      lastSeenMap.clear();
      liveById.clear();
      return {
        nextList: [],
        fleetChanged: hadItems,
        motionChanged: hadItems,
      };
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
    return {
      nextList: removed ? liveList.filter((a) => liveById.has(a.id)) : liveList,
      fleetChanged: removed,
      motionChanged: removed,
    };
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
        existing.on_ground !== item.on_ground ||
        existing.lastUpdate !== item.lastUpdate;

      const poseChanged =
        existing.lat !== sim.lat ||
        existing.lon !== sim.lon ||
        existing.heading_deg !== resolvedHeading;

      if (fieldsChanged) {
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
        existing.on_ground = item.on_ground;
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
      currentViewport && item
        ? !isPointInBbox(item.lat, item.lon, currentViewport, 1.0, 1.5)
        : false;
    const isOutOfFetchedView =
      fetchedViewport && item
        ? !isPointInBbox(item.lat, item.lon, fetchedViewport, 0.5, 0.5)
        : true;

    const missingLongEnough = age > 60;
    if (
      isStale ||
      (isOutOfCurrentView && isOutOfFetchedView && missingLongEnough)
    ) {
      toRemove.push(id);
    }
  }

  let nextList = liveList;
  if (toRemove.length > 0) {
    for (const id of toRemove) {
      fleetMap.delete(id);
      simMap.delete(id);
      routeMap.delete(id);
      lastSeenMap.delete(id);
      liveById.delete(id);
    }
    const retained = liveList.filter((a) => liveById.has(a.id));
    nextList = added.length > 0 ? [...retained, ...added] : retained;
    membershipChanged = true;
  } else if (added.length > 0) {
    nextList = [...liveList, ...added];
  }

  const fleetChanged = membershipChanged || metadataChanged;
  if (fleetChanged && nextList === liveList) {
    nextList = liveList.slice();
  }

  return {
    nextList,
    fleetChanged,
    motionChanged: membershipChanged || positionChanged || metadataChanged,
  };
}
