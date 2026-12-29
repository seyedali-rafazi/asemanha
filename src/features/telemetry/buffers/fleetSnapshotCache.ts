import type { Aircraft } from "../types/aircraft.types";

const FLEET_CACHE_STORAGE_KEY = "ase:fleet-snapshot:v1";
const FLEET_CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const FLEET_CACHE_MAX_ITEMS = 250;

export interface StoredFleetSnapshot {
  savedAt: number;
  time: number;
  aircraft: Aircraft[];
}

export function readStoredFleetSnapshot(): StoredFleetSnapshot | null {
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

export function writeStoredFleetSnapshot(aircraft: Aircraft[], time: number): void {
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
