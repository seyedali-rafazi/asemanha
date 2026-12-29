import type { Aircraft } from "../../telemetry/types/aircraft.types";
import type { Airport } from "../../airports/types/airport.types";
import type { Antenna } from "../../antennas/types/antenna.types";
import type { LayerCategory } from "../context/MapLayersContext";

export function getLayerItemLabel(
  category: LayerCategory,
  item: Aircraft | Airport | Antenna
) {
  if (category === "airplanes") {
    const a = item as Aircraft;
    return {
      primary: a.callsign,
      secondary: `${a.airline} · ${a.aircraftType}`,
    };
  }
  if (category === "airports") {
    const a = item as Airport;
    const codes = [a.iata, a.icao].filter(Boolean).join(" / ");
    const location = [a.city, a.country].filter(Boolean).join(", ");
    return {
      primary: a.name,
      secondary: [codes, location].filter(Boolean).join(" · "),
    };
  }
  const a = item as Antenna;
  return {
    primary: a.name,
    secondary: [
      a.type,
      a.country || a.operator,
      a.range_km ? `${a.range_km} km` : "",
    ]
      .filter(Boolean)
      .join(" · "),
  };
}

export function matchesLayerSearch(
  category: LayerCategory,
  item: Aircraft | Airport | Antenna,
  query: string
): boolean {
  const q = query.toLowerCase().trim();
  if (!q) return true;
  const { primary, secondary } = getLayerItemLabel(category, item);
  if (
    primary.toLowerCase().includes(q) ||
    secondary.toLowerCase().includes(q) ||
    item.id.toLowerCase().includes(q)
  ) {
    return true;
  }
  if (category === "antennas") {
    const a = item as Antenna;
    return Boolean(
      a.frequency?.toLowerCase().includes(q) ||
        a.operator?.toLowerCase().includes(q)
    );
  }
  return false;
}
