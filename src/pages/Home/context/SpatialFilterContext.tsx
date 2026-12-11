import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type SpatialShapeType = "circle" | "rectangle" | "polygon";
export type SpatialFilterMode = "inside" | "outside";

export type SpatialFilterShape =
  | {
      type: "circle";
      center: [number, number]; // [lng, lat]
      radiusKm: number;
    }
  | {
      type: "rectangle";
      minLng: number;
      minLat: number;
      maxLng: number;
      maxLat: number;
    }
  | {
      type: "polygon";
      vertices: [number, number][]; // [[lng, lat], ...]
    };

export function getDistanceKm(
  p1: [number, number],
  p2: [number, number]
): number {
  const R = 6371;
  const dLat = ((p2[1] - p1[1]) * Math.PI) / 180;
  const dLng = ((p2[0] - p1[0]) * Math.PI) / 180;
  const lat1 = (p1[1] * Math.PI) / 180;
  const lat2 = (p2[1] * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function createCirclePolygonCoords(
  center: [number, number],
  radiusKm: number,
  points = 64
): [number, number][] {
  const coords: [number, number][] = [];
  const cosLat = Math.max(0.01, Math.cos((center[1] * Math.PI) / 180));
  const distanceX = radiusKm / (111.32 * cosLat);
  const distanceY = radiusKm / 110.574;

  for (let i = 0; i < points; i++) {
    const theta = (i / points) * (2 * Math.PI);
    coords.push([
      center[0] + distanceX * Math.cos(theta),
      center[1] + distanceY * Math.sin(theta),
    ]);
  }
  if (coords.length > 0) {
    coords.push(coords[0]);
  }
  return coords;
}

function isPointInPolygon(
  lng: number,
  lat: number,
  vertices: [number, number][]
): boolean {
  if (vertices.length < 3) return false;
  let inside = false;
  for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
    const xi = vertices[i][0];
    const yi = vertices[i][1];
    const xj = vertices[j][0];
    const yj = vertices[j][1];

    const intersects =
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi || 1e-12) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

export function isPointInsideShape(
  lat: number,
  lon: number,
  shape: SpatialFilterShape
): boolean {
  if (shape.type === "circle") {
    return getDistanceKm(shape.center, [lon, lat]) <= shape.radiusKm;
  }
  if (shape.type === "rectangle") {
    return (
      lon >= shape.minLng &&
      lon <= shape.maxLng &&
      lat >= shape.minLat &&
      lat <= shape.maxLat
    );
  }
  return isPointInPolygon(lon, lat, shape.vertices);
}

interface SpatialFilterContextValue {
  drawTool: SpatialShapeType | null;
  setDrawTool: (tool: SpatialShapeType | null) => void;
  shape: SpatialFilterShape | null;
  setShape: (shape: SpatialFilterShape | null) => void;
  mode: SpatialFilterMode;
  setMode: (mode: SpatialFilterMode) => void;
  clearShape: () => void;
  hasSpatialFilter: boolean;
  matchesSpatialFilter: (lat: number, lon: number) => boolean;
}

const SpatialFilterContext = createContext<SpatialFilterContextValue | null>(
  null
);

export function SpatialFilterProvider({ children }: { children: ReactNode }) {
  const [drawTool, setDrawTool] = useState<SpatialShapeType | null>(null);
  const [shape, setShape] = useState<SpatialFilterShape | null>(null);
  const [mode, setMode] = useState<SpatialFilterMode>("inside");

  const clearShape = useCallback(() => {
    setShape(null);
    setDrawTool(null);
  }, []);

  const hasSpatialFilter = Boolean(shape);

  const matchesSpatialFilter = useCallback(
    (lat: number, lon: number): boolean => {
      if (!shape) return true;
      const inside = isPointInsideShape(lat, lon, shape);
      return mode === "inside" ? inside : !inside;
    },
    [shape, mode]
  );

  const value = useMemo<SpatialFilterContextValue>(
    () => ({
      drawTool,
      setDrawTool,
      shape,
      setShape,
      mode,
      setMode,
      clearShape,
      hasSpatialFilter,
      matchesSpatialFilter,
    }),
    [drawTool, shape, mode, clearShape, hasSpatialFilter, matchesSpatialFilter]
  );

  return (
    <SpatialFilterContext.Provider value={value}>
      {children}
    </SpatialFilterContext.Provider>
  );
}

export function useSpatialFilter() {
  const context = useContext(SpatialFilterContext);
  if (!context) {
    throw new Error(
      "useSpatialFilter must be used within a SpatialFilterProvider"
    );
  }
  return context;
}
