import type { AdvancedAircraftFilters } from "../../telemetry/types/telemetry.types";

export type GroundStatus = "all" | "airborne" | "ground";
export type SearchScope = "global" | "viewport";

export interface FilterFormState {
  search: string;
  airline: string;
  aircraft_type: string;
  origin: string;
  destination: string;
  country: string;
  squawk: string;
  min_altitude: string;
  max_altitude: string;
  min_speed: string;
  max_speed: string;
  groundStatus: GroundStatus;
  scope: SearchScope;
}

export const EMPTY_FILTER_FORM: FilterFormState = {
  search: "",
  airline: "",
  aircraft_type: "",
  origin: "",
  destination: "",
  country: "",
  squawk: "",
  min_altitude: "",
  max_altitude: "",
  min_speed: "",
  max_speed: "",
  groundStatus: "all",
  scope: "global",
};

export function filtersToFormState(
  filters: AdvancedAircraftFilters | null
): FilterFormState {
  if (!filters) return EMPTY_FILTER_FORM;
  return {
    search: filters.search ?? "",
    airline: filters.airline ?? "",
    aircraft_type: filters.aircraft_type ?? "",
    origin: filters.origin ?? "",
    destination: filters.destination ?? "",
    country: filters.country ?? "",
    squawk: filters.squawk ?? "",
    min_altitude:
      filters.min_altitude !== undefined ? String(filters.min_altitude) : "",
    max_altitude:
      filters.max_altitude !== undefined ? String(filters.max_altitude) : "",
    min_speed:
      filters.min_speed !== undefined ? String(filters.min_speed) : "",
    max_speed:
      filters.max_speed !== undefined ? String(filters.max_speed) : "",
    groundStatus:
      filters.on_ground === true
        ? "ground"
        : filters.on_ground === false
          ? "airborne"
          : "all",
    scope: filters.scope ?? "global",
  };
}

function parseOptionalInt(value: string): number | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const parsed = Number.parseInt(trimmed, 10);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function formStateToFilters(form: FilterFormState): AdvancedAircraftFilters {
  const filters: AdvancedAircraftFilters = {
    scope: form.scope,
  };
  if (form.search.trim()) filters.search = form.search.trim();
  if (form.airline.trim()) filters.airline = form.airline.trim();
  if (form.aircraft_type.trim()) filters.aircraft_type = form.aircraft_type.trim();
  if (form.origin.trim()) filters.origin = form.origin.trim();
  if (form.destination.trim()) filters.destination = form.destination.trim();
  if (form.country.trim()) filters.country = form.country.trim();
  if (form.squawk.trim()) filters.squawk = form.squawk.trim();

  const minAlt = parseOptionalInt(form.min_altitude);
  const maxAlt = parseOptionalInt(form.max_altitude);
  if (minAlt !== undefined) filters.min_altitude = minAlt;
  if (maxAlt !== undefined) filters.max_altitude = maxAlt;

  const minSpd = parseOptionalInt(form.min_speed);
  const maxSpd = parseOptionalInt(form.max_speed);
  if (minSpd !== undefined) filters.min_speed = minSpd;
  if (maxSpd !== undefined) filters.max_speed = maxSpd;

  if (form.groundStatus === "airborne") filters.on_ground = false;
  if (form.groundStatus === "ground") filters.on_ground = true;

  return filters;
}

export function countActiveFields(filters: AdvancedAircraftFilters | null): number {
  if (!filters) return 0;
  let count = 0;
  if (filters.search) count += 1;
  if (filters.airline) count += 1;
  if (filters.aircraft_type) count += 1;
  if (filters.origin) count += 1;
  if (filters.destination) count += 1;
  if (filters.country) count += 1;
  if (filters.squawk) count += 1;
  if (filters.min_altitude !== undefined || filters.max_altitude !== undefined) {
    count += 1;
  }
  if (filters.min_speed !== undefined || filters.max_speed !== undefined) {
    count += 1;
  }
  if (filters.on_ground !== undefined) count += 1;
  return count;
}
