import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  createCirclePolygonCoords,
  getDistanceKm,
  isPointInsideShape,
  type SpatialFilterMode,
  type SpatialFilterShape,
  type SpatialShapeType,
} from "../utils/spatialGeometry";

export {
  createCirclePolygonCoords,
  getDistanceKm,
  isPointInsideShape,
};
export type { SpatialFilterMode, SpatialFilterShape, SpatialShapeType };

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
