import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";

/**
 * Safely updates a MapLibre GeoJSON source's data with proper typing.
 */
export function setGeoJsonSourceData(
  map: MapLibreMap,
  sourceId: string,
  data: GeoJSON.GeoJSON
): void {
  const source = map.getSource(sourceId) as GeoJSONSource | undefined;
  if (source && typeof source.setData === "function") {
    source.setData(data);
  }
}
