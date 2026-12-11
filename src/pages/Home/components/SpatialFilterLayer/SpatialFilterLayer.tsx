import { useCallback, useEffect, useRef } from "react";
import { useMap } from "react-map-gl/maplibre";
import type { GeoJSONSource, MapLayerMouseEvent, MapLayerTouchEvent } from "maplibre-gl";
import {
  createCirclePolygonCoords,
  getDistanceKm,
  useSpatialFilter,
  type SpatialFilterShape,
} from "../../context/SpatialFilterContext";
import { useMapTool } from "../../../../components/map/context/MapToolContext";

const SOURCE_ID = "spatial-filter-source";
const VERTICES_SOURCE_ID = "spatial-filter-vertices-source";
const FILL_LAYER_ID = "spatial-filter-fill";
const OUTLINE_LAYER_ID = "spatial-filter-outline";
const VERTICES_LAYER_ID = "spatial-filter-vertices";

const INSIDE_COLOR = "#38bdf8";
const OUTSIDE_COLOR = "#f59e0b";

type PointerEventLike = MapLayerMouseEvent | MapLayerTouchEvent;

function shapeToGeoJSONFeature(shape: SpatialFilterShape | null) {
  if (!shape) return null;

  if (shape.type === "circle") {
    const ring = createCirclePolygonCoords(shape.center, Math.max(shape.radiusKm, 0.05));
    return {
      type: "Feature" as const,
      properties: { shapeType: "circle" },
      geometry: {
        type: "Polygon" as const,
        coordinates: [ring],
      },
    };
  }

  if (shape.type === "rectangle") {
    const ring: [number, number][] = [
      [shape.minLng, shape.minLat],
      [shape.maxLng, shape.minLat],
      [shape.maxLng, shape.maxLat],
      [shape.minLng, shape.maxLat],
      [shape.minLng, shape.minLat],
    ];
    return {
      type: "Feature" as const,
      properties: { shapeType: "rectangle" },
      geometry: {
        type: "Polygon" as const,
        coordinates: [ring],
      },
    };
  }

  if (shape.vertices.length >= 3) {
    const ring = [...shape.vertices, shape.vertices[0]];
    return {
      type: "Feature" as const,
      properties: { shapeType: "polygon" },
      geometry: {
        type: "Polygon" as const,
        coordinates: [ring],
      },
    };
  }

  return null;
}

export default function SpatialFilterLayer() {
  const { current: mapRef } = useMap();
  const map = mapRef?.getMap();
  const { drawTool, setDrawTool, shape, setShape, mode } = useSpatialFilter();
  const { activeTool, setActiveTool } = useMapTool();

  const draftShapeRef = useRef<SpatialFilterShape | null>(null);
  const startCoordRef = useRef<[number, number] | null>(null);
  const isDraggingRef = useRef(false);
  const polyVerticesRef = useRef<[number, number][]>([]);
  const polyHoverRef = useRef<[number, number] | null>(null);
  const lastTapTimeRef = useRef(0);

  const shapeRef = useRef(shape);
  shapeRef.current = shape;

  const modeRef = useRef(mode);
  modeRef.current = mode;

  // Sync with shared MapToolContext so clicking while drawing doesn't trigger other tools or aircraft popups
  useEffect(() => {
    if (drawTool) {
      setActiveTool("spatial-filter");
    } else if (activeTool === "spatial-filter") {
      setActiveTool(null);
    }
  }, [drawTool, activeTool, setActiveTool]);

  // If user activates another map tool, exit spatial drawing mode
  useEffect(() => {
    if (activeTool && activeTool !== "spatial-filter" && drawTool) {
      setDrawTool(null);
    }
  }, [activeTool, drawTool, setDrawTool]);

  const syncMapSources = useCallback(() => {
    if (!map || (map as { _removed?: boolean })._removed) return;
    const source = map.getSource(SOURCE_ID) as GeoJSONSource | undefined;
    const verticesSource = map.getSource(VERTICES_SOURCE_ID) as
      | GeoJSONSource
      | undefined;

    if (source) {
      const features: GeoJSON.Feature[] = [];

      // If currently drawing a polygon, render live preview
      if (polyVerticesRef.current.length > 0) {
        const pts = [...polyVerticesRef.current];
        if (polyHoverRef.current) {
          pts.push(polyHoverRef.current);
        }
        if (pts.length >= 3) {
          features.push({
            type: "Feature",
            properties: { shapeType: "polygon" },
            geometry: {
              type: "Polygon",
              coordinates: [[...pts, pts[0]]],
            },
          });
        } else if (pts.length === 2) {
          features.push({
            type: "Feature",
            properties: { shapeType: "polygon" },
            geometry: {
              type: "LineString",
              coordinates: pts,
            },
          });
        }
      } else {
        const displayShape = draftShapeRef.current ?? shapeRef.current;
        const feature = shapeToGeoJSONFeature(displayShape);
        if (feature) features.push(feature);
      }

      source.setData({
        type: "FeatureCollection",
        features,
      });
    }

    if (verticesSource) {
      const vertexFeatures: GeoJSON.Feature[] = polyVerticesRef.current.map(
        (coord, index) => ({
          type: "Feature",
          properties: { index },
          geometry: {
            type: "Point",
            coordinates: coord,
          },
        })
      );
      verticesSource.setData({
        type: "FeatureCollection",
        features: vertexFeatures,
      });
    }
  }, [map]);

  const updateLayerColors = useCallback(() => {
    if (!map || (map as { _removed?: boolean })._removed) return;
    const color = modeRef.current === "inside" ? INSIDE_COLOR : OUTSIDE_COLOR;
    if (map.getLayer(FILL_LAYER_ID)) {
      map.setPaintProperty(FILL_LAYER_ID, "fill-color", color);
      map.setPaintProperty(
        FILL_LAYER_ID,
        "fill-opacity",
        modeRef.current === "inside" ? 0.16 : 0.22
      );
    }
    if (map.getLayer(OUTLINE_LAYER_ID)) {
      map.setPaintProperty(OUTLINE_LAYER_ID, "line-color", color);
    }
    if (map.getLayer(VERTICES_LAYER_ID)) {
      map.setPaintProperty(VERTICES_LAYER_ID, "circle-stroke-color", color);
    }
  }, [map]);

  // Initialize MapLibre sources and layers (and restore after map style switches)
  useEffect(() => {
    if (!map) return;

    const initLayers = () => {
      if ((map as { _removed?: boolean })._removed) return;
      if (!map.getSource(SOURCE_ID)) {
        map.addSource(SOURCE_ID, {
          type: "geojson",
          data: { type: "FeatureCollection", features: [] },
        });
      }
      if (!map.getSource(VERTICES_SOURCE_ID)) {
        map.addSource(VERTICES_SOURCE_ID, {
          type: "geojson",
          data: { type: "FeatureCollection", features: [] },
        });
      }

      const color = modeRef.current === "inside" ? INSIDE_COLOR : OUTSIDE_COLOR;

      if (!map.getLayer(FILL_LAYER_ID)) {
        map.addLayer({
          id: FILL_LAYER_ID,
          type: "fill",
          source: SOURCE_ID,
          filter: ["==", ["geometry-type"], "Polygon"],
          paint: {
            "fill-color": color,
            "fill-opacity": modeRef.current === "inside" ? 0.16 : 0.22,
          },
        });
      }

      if (!map.getLayer(OUTLINE_LAYER_ID)) {
        map.addLayer({
          id: OUTLINE_LAYER_ID,
          type: "line",
          source: SOURCE_ID,
          paint: {
            "line-color": color,
            "line-width": 2.2,
            "line-dasharray": [3, 2],
          },
        });
      }

      if (!map.getLayer(VERTICES_LAYER_ID)) {
        map.addLayer({
          id: VERTICES_LAYER_ID,
          type: "circle",
          source: VERTICES_SOURCE_ID,
          paint: {
            "circle-radius": 5,
            "circle-color": "#ffffff",
            "circle-stroke-width": 2,
            "circle-stroke-color": color,
          },
        });
      }

      syncMapSources();
    };

    if (map.isStyleLoaded()) {
      initLayers();
    }
    map.on("styledata", initLayers);

    return () => {
      if (!(map as { _removed?: boolean })._removed) {
        map.off("styledata", initLayers);
      }
    };
  }, [map, syncMapSources]);

  // Keep rendered shape & colors synced when shape or inside/outside mode changes
  useEffect(() => {
    syncMapSources();
  }, [shape, syncMapSources]);

  useEffect(() => {
    updateLayerColors();
  }, [mode, updateLayerColors]);

  // Interactive drawing event handlers
  useEffect(() => {
    if (!map) return;

    // Reset any unfinished draft when switching or exiting drawTool
    draftShapeRef.current = null;
    startCoordRef.current = null;
    isDraggingRef.current = false;
    polyVerticesRef.current = [];
    polyHoverRef.current = null;
    syncMapSources();

    if (!drawTool) {
      map.getCanvas().style.cursor = "";
      map.dragPan.enable();
      map.doubleClickZoom.enable();
      return;
    }

    map.getCanvas().style.cursor = "crosshair";
    if (drawTool === "polygon") {
      map.doubleClickZoom.disable();
    }

    const finishPolygon = () => {
      const cleaned: [number, number][] = [];
      for (const pt of polyVerticesRef.current) {
        const prev = cleaned[cleaned.length - 1];
        if (!prev || prev[0] !== pt[0] || prev[1] !== pt[1]) {
          cleaned.push(pt);
        }
      }
      polyVerticesRef.current = [];
      polyHoverRef.current = null;
      if (cleaned.length >= 3) {
        setShape({ type: "polygon", vertices: cleaned });
      }
      setDrawTool(null);
      syncMapSources();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        draftShapeRef.current = null;
        startCoordRef.current = null;
        isDraggingRef.current = false;
        polyVerticesRef.current = [];
        polyHoverRef.current = null;
        map.dragPan.enable();
        setDrawTool(null);
        syncMapSources();
      } else if (e.key === "Enter" && drawTool === "polygon") {
        finishPolygon();
      }
    };

    const handlePointerDown = (e: PointerEventLike) => {
      if (!e.lngLat || !e.point) return;
      const coord: [number, number] = [e.lngLat.lng, e.lngLat.lat];

      if (drawTool === "circle" || drawTool === "rectangle") {
        e.preventDefault();
        map.dragPan.disable();
        startCoordRef.current = coord;
        isDraggingRef.current = true;

        if (drawTool === "circle") {
          draftShapeRef.current = {
            type: "circle",
            center: coord,
            radiusKm: 0.05,
          };
        } else {
          draftShapeRef.current = {
            type: "rectangle",
            minLng: coord[0],
            minLat: coord[1],
            maxLng: coord[0],
            maxLat: coord[1],
          };
        }
        syncMapSources();
        return;
      }

      if (drawTool === "polygon") {
        e.preventDefault();

        const now = Date.now();
        const dt = now - lastTapTimeRef.current;
        lastTapTimeRef.current = now;
        if (dt > 0 && dt < 300 && polyVerticesRef.current.length >= 3) {
          finishPolygon();
          return;
        }

        if (polyVerticesRef.current.length >= 3) {
          const firstScreen = map.project(polyVerticesRef.current[0]);
          const distPx = Math.hypot(
            e.point.x - firstScreen.x,
            e.point.y - firstScreen.y
          );
          if (distPx < 18) {
            finishPolygon();
            return;
          }
        }

        polyVerticesRef.current = [...polyVerticesRef.current, coord];
        syncMapSources();
      }
    };

    const handlePointerMove = (e: PointerEventLike) => {
      if (!e.lngLat) return;
      const coord: [number, number] = [e.lngLat.lng, e.lngLat.lat];

      if (drawTool === "polygon") {
        if (polyVerticesRef.current.length > 0) {
          polyHoverRef.current = coord;
          syncMapSources();
        }
        return;
      }

      if (!isDraggingRef.current || !startCoordRef.current) return;
      const start = startCoordRef.current;

      if (drawTool === "circle") {
        draftShapeRef.current = {
          type: "circle",
          center: start,
          radiusKm: Math.max(0.05, getDistanceKm(start, coord)),
        };
      } else if (drawTool === "rectangle") {
        draftShapeRef.current = {
          type: "rectangle",
          minLng: Math.min(start[0], coord[0]),
          minLat: Math.min(start[1], coord[1]),
          maxLng: Math.max(start[0], coord[0]),
          maxLat: Math.max(start[1], coord[1]),
        };
      }
      syncMapSources();
    };

    const handlePointerUp = () => {
      if (drawTool === "polygon") return;
      if (!isDraggingRef.current) return;

      isDraggingRef.current = false;
      map.dragPan.enable();

      const committed = draftShapeRef.current;
      draftShapeRef.current = null;
      startCoordRef.current = null;

      if (committed) {
        const isValid =
          committed.type === "circle"
            ? committed.radiusKm >= 0.5
            : committed.type === "rectangle"
              ? Math.abs(committed.maxLng - committed.minLng) > 0.01 &&
                Math.abs(committed.maxLat - committed.minLat) > 0.01
              : false;
        if (isValid) {
          setShape(committed);
        }
      }

      setDrawTool(null);
      syncMapSources();
    };

    window.addEventListener("keydown", handleKeyDown);
    map.on("mousedown", handlePointerDown);
    map.on("mousemove", handlePointerMove);
    map.on("mouseup", handlePointerUp);
    map.on("touchstart", handlePointerDown);
    map.on("touchmove", handlePointerMove);
    map.on("touchend", handlePointerUp);
    map.on("touchcancel", handlePointerUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (!(map as { _removed?: boolean })._removed) {
        map.off("mousedown", handlePointerDown);
        map.off("mousemove", handlePointerMove);
        map.off("mouseup", handlePointerUp);
        map.off("touchstart", handlePointerDown);
        map.off("touchmove", handlePointerMove);
        map.off("touchend", handlePointerUp);
        map.off("touchcancel", handlePointerUp);
        map.getCanvas().style.cursor = "";
        map.dragPan.enable();
        map.doubleClickZoom.enable();
      }
    };
  }, [map, drawTool, setDrawTool, setShape, syncMapSources]);

  return null;
}
