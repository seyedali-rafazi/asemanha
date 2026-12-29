import {
  PathLayer,
  PolygonLayer,
  ScatterplotLayer,
  TextLayer,
} from "@deck.gl/layers";
import type { Color, Layer } from "@deck.gl/core";
import type { Antenna } from "../types/antenna.types";

const EARTH_RADIUS_KM = 6371.0088;
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

const RING_SEGMENTS = 72;
const SWEEP_TRAIL_DEG = 72;
const SWEEP_SLICES = 16;

type Position2D = [number, number];

interface StaticRadarGeometry {
  key: string;
  outerRing: Position2D[];
  gridPaths: { path: Position2D[]; kind: "ring" | "spoke" | "tick" }[];
  northEdge: Position2D;
  ringLabels: { position: Position2D; text: string }[];
  rangeKm: number;
}

let cachedStaticGeometry: StaticRadarGeometry | null = null;

/**
 * Computes destination [lon, lat] from a starting [lon, lat], geodesic distance (km),
 * and clockwise bearing (degrees from North). Unwraps lon relative to centerLon so
 * polygons/paths near ±180° never wrap across the globe.
 */
function destinationPoint(
  centerLat: number,
  centerLon: number,
  distanceKm: number,
  bearingDeg: number
): Position2D {
  const angularDist = distanceKm / EARTH_RADIUS_KM;
  const lat1 = centerLat * DEG_TO_RAD;
  const lon1 = centerLon * DEG_TO_RAD;
  const theta = bearingDeg * DEG_TO_RAD;

  const sinLat1 = Math.sin(lat1);
  const cosLat1 = Math.cos(lat1);
  const sinAd = Math.sin(angularDist);
  const cosAd = Math.cos(angularDist);

  const sinLat2 = sinLat1 * cosAd + cosLat1 * sinAd * Math.cos(theta);
  const lat2 = Math.asin(Math.max(-1, Math.min(1, sinLat2)));
  const lon2 =
    lon1 +
    Math.atan2(
      Math.sin(theta) * sinAd * cosLat1,
      cosAd - sinLat1 * Math.sin(lat2)
    );

  let lonDeg = lon2 * RAD_TO_DEG;
  // Keep longitude continuous relative to centerLon
  while (lonDeg - centerLon > 180) lonDeg -= 360;
  while (lonDeg - centerLon < -180) lonDeg += 360;

  return [lonDeg, Math.max(-85, Math.min(85, lat2 * RAD_TO_DEG))];
}

function buildGeodesicCircle(
  lat: number,
  lon: number,
  radiusKm: number,
  segments = RING_SEGMENTS
): Position2D[] {
  const pts: Position2D[] = [];
  for (let i = 0; i <= segments; i++) {
    const bearing = (i / segments) * 360;
    pts.push(destinationPoint(lat, lon, radiusKm, bearing));
  }
  return pts;
}

function getOrBuildStaticGeometry(antenna: Antenna): StaticRadarGeometry {
  const rangeKm = Math.max(antenna.range_km || 150, 35);
  const key = `${antenna.id}:${antenna.lat.toFixed(4)}:${antenna.lon.toFixed(4)}:${rangeKm}`;
  if (cachedStaticGeometry && cachedStaticGeometry.key === key) {
    return cachedStaticGeometry;
  }

  const { lat, lon } = antenna;
  const outerRing = buildGeodesicCircle(lat, lon, rangeKm, RING_SEGMENTS);
  const gridPaths: StaticRadarGeometry["gridPaths"] = [];

  // Concentric inner range rings (33% and 66%)
  const ringFractions = [1 / 3, 2 / 3];
  for (const frac of ringFractions) {
    gridPaths.push({
      path: buildGeodesicCircle(lat, lon, rangeKm * frac, 64),
      kind: "ring",
    });
  }

  // Compass crosshairs (N-S, E-W, NE-SW, NW-SE)
  for (const bearing of [0, 45, 90, 135]) {
    const p1 = destinationPoint(lat, lon, rangeKm, bearing);
    const p2 = destinationPoint(lat, lon, rangeKm, bearing + 180);
    gridPaths.push({
      path: [p1, [lon, lat], p2],
      kind: "spoke",
    });
  }

  // Azimuth tick marks every 30 degrees around outer perimeter
  for (let deg = 0; deg < 360; deg += 30) {
    const inner = destinationPoint(lat, lon, rangeKm * 0.93, deg);
    const outer = destinationPoint(lat, lon, rangeKm, deg);
    gridPaths.push({
      path: [inner, outer],
      kind: "tick",
    });
  }

  const northEdge = destinationPoint(lat, lon, rangeKm, 0);
  const ringLabels = [
    {
      position: destinationPoint(lat, lon, rangeKm * (1 / 3), 0),
      text: `${Math.round(rangeKm / 3)} km`,
    },
    {
      position: destinationPoint(lat, lon, rangeKm * (2 / 3), 0),
      text: `${Math.round((rangeKm * 2) / 3)} km`,
    },
    {
      position: northEdge,
      text: `${antenna.name} · ${rangeKm} km${antenna.frequency ? ` · ${antenna.frequency}` : ""}`,
    },
  ];

  cachedStaticGeometry = {
    key,
    outerRing,
    gridPaths,
    northEdge,
    ringLabels,
    rangeKm,
  };
  return cachedStaticGeometry;
}

interface SweepSlice {
  polygon: Position2D[];
  color: Color;
}

function buildSweepSlices(
  lat: number,
  lon: number,
  rangeKm: number,
  sweepDeg: number,
  isActive: boolean
): SweepSlice[] {
  if (!isActive) return [];

  const slices: SweepSlice[] = [];
  const stepDeg = SWEEP_TRAIL_DEG / SWEEP_SLICES;
  const center: Position2D = [lon, lat];

  for (let i = 0; i < SWEEP_SLICES; i++) {
    // Slice 0 is right behind the leading beam; slice N-1 is the faded tail
    const startDeg = sweepDeg - (i + 1) * stepDeg;
    const endDeg = sweepDeg - i * stepDeg;
    const midDeg = (startDeg + endDeg) / 2;

    const pStart = destinationPoint(lat, lon, rangeKm, startDeg);
    const pMid = destinationPoint(lat, lon, rangeKm, midDeg);
    const pEnd = destinationPoint(lat, lon, rangeKm, endDeg);

    // Smooth quadratic phosphor decay from bright leading edge to faint trail
    const t = 1 - i / SWEEP_SLICES;
    const alpha = Math.round(6 + 135 * t * t);

    slices.push({
      polygon: [center, pStart, pMid, pEnd, center],
      color: [16, 185, 129, alpha],
    });
  }

  return slices;
}

export interface CreateAntennaRadarLayerOptions {
  /** Normalized sweep progress 0..1 (rotates 0..360 deg clockwise). */
  sweepPhase: number;
  /** Normalized expanding ping pulse 0..1. */
  pulsePhase: number;
}

/**
 * Builds animated tactical radar scope deck.gl layers centered on the hovered antenna.
 * All layers are non-pickable so hover/click interactions on icons remain unaffected.
 */
export function createAntennaRadarLayers(
  antenna: Antenna,
  options: CreateAntennaRadarLayerOptions
): Layer[] {
  const { sweepPhase, pulsePhase } = options;
  const isActive = antenna.status !== "inactive";
  const geom = getOrBuildStaticGeometry(antenna);
  const { lat, lon } = antenna;
  const { rangeKm, outerRing, gridPaths, ringLabels } = geom;

  const sweepDeg = ((sweepPhase % 1) + 1) % 1 * 360;
  const normPulse = ((pulsePhase % 1) + 1) % 1;

  const discFill: Color = isActive ? [16, 185, 129, 26] : [148, 163, 184, 22];
  const outerStroke: Color = isActive ? [52, 211, 153, 215] : [148, 163, 184, 150];
  const ringColor: Color = isActive ? [52, 211, 153, 95] : [148, 163, 184, 70];
  const spokeColor: Color = isActive ? [52, 211, 153, 55] : [148, 163, 184, 45];
  const tickColor: Color = isActive ? [110, 231, 183, 150] : [148, 163, 184, 100];

  const layers: Layer[] = [
    // 1. Base translucent radar coverage disc & outer perimeter
    new PolygonLayer({
      id: "antenna-radar-disc",
      data: [{ polygon: outerRing }],
      pickable: false,
      stroked: true,
      filled: true,
      getPolygon: (d) => d.polygon,
      getFillColor: discFill,
      getLineColor: outerStroke,
      lineWidthUnits: "pixels",
      getLineWidth: 2.25,
      updateTriggers: {
        getFillColor: isActive,
        getLineColor: isActive,
      },
    }),

    // 2. Concentric range rings, azimuth crosshairs, and degree ticks
    new PathLayer<{ path: Position2D[]; kind: "ring" | "spoke" | "tick" }>({
      id: "antenna-radar-grid",
      data: gridPaths,
      pickable: false,
      widthUnits: "pixels",
      getPath: (d) => d.path,
      getColor: (d) =>
        d.kind === "ring" ? ringColor : d.kind === "tick" ? tickColor : spokeColor,
      getWidth: (d) => (d.kind === "tick" ? 1.5 : d.kind === "ring" ? 1.2 : 1),
      updateTriggers: {
        getColor: isActive,
      },
    }),
  ];

  // 3. Expanding radar pulse ring
  const pulseRadiusKm = Math.max(rangeKm * 0.05, rangeKm * normPulse);
  const pulseFade = Math.sin(normPulse * Math.PI);
  const pulseAlpha = Math.round((isActive ? 175 : 80) * (1 - normPulse) * (0.4 + 0.6 * pulseFade));
  if (pulseAlpha > 4) {
    const pulseRing = buildGeodesicCircle(lat, lon, pulseRadiusKm, 56);
    layers.push(
      new PathLayer({
        id: "antenna-radar-pulse",
        data: [{ path: pulseRing }],
        pickable: false,
        widthUnits: "pixels",
        getPath: (d) => d.path,
        getColor: isActive ? [110, 231, 183, pulseAlpha] : [203, 213, 225, pulseAlpha],
        getWidth: isActive ? 2.2 : 1.5,
      })
    );
  }

  // 4 & 5. Rotating phosphor sweep wedge + bright leading beam (active stations)
  if (isActive) {
    const sweepSlices = buildSweepSlices(lat, lon, rangeKm, sweepDeg, true);
    const beamTip = destinationPoint(lat, lon, rangeKm, sweepDeg);

    layers.push(
      new PolygonLayer<SweepSlice>({
        id: "antenna-radar-sweep-sector",
        data: sweepSlices,
        pickable: false,
        filled: true,
        stroked: false,
        getPolygon: (d) => d.polygon,
        getFillColor: (d) => d.color,
      }),
      new PathLayer({
        id: "antenna-radar-beam-glow",
        data: [{ path: [[lon, lat], beamTip] as Position2D[] }],
        pickable: false,
        widthUnits: "pixels",
        capRounded: true,
        getPath: (d) => d.path,
        getColor: [52, 211, 153, 95],
        getWidth: 7,
      }),
      new PathLayer({
        id: "antenna-radar-beam-core",
        data: [{ path: [[lon, lat], beamTip] as Position2D[] }],
        pickable: false,
        widthUnits: "pixels",
        capRounded: true,
        getPath: (d) => d.path,
        getColor: [167, 243, 208, 245],
        getWidth: 2.25,
      })
    );
  }

  // 6. Center pulsing origin halo around hovered antenna
  const centerHaloRadius = 18 + Math.sin(normPulse * Math.PI * 2) * 4;
  layers.push(
    new ScatterplotLayer({
      id: "antenna-radar-origin-halo",
      data: [{ position: [lon, lat, 0] }],
      pickable: false,
      radiusUnits: "pixels",
      getPosition: (d) => d.position,
      getRadius: centerHaloRadius,
      filled: true,
      stroked: true,
      getFillColor: isActive ? [16, 185, 129, 45] : [148, 163, 184, 35],
      getLineColor: isActive ? [110, 231, 183, 210] : [203, 213, 225, 140],
      lineWidthUnits: "pixels",
      getLineWidth: 1.5,
    })
  );

  // 7. Range & station telemetry labels along north meridian
  layers.push(
    new TextLayer<{ position: Position2D; text: string }>({
      id: "antenna-radar-labels",
      data: ringLabels,
      pickable: false,
      getPosition: (d) => [d.position[0], d.position[1], 0],
      getText: (d) => d.text,
      getSize: (_d, { index }) => (index === ringLabels.length - 1 ? 12 : 10),
      sizeUnits: "pixels",
      characterSet: "auto",
      fontSettings: { sdf: true },
      getColor: (_d, { index }) =>
        index === ringLabels.length - 1
          ? isActive
            ? [167, 243, 208, 250]
            : [226, 232, 240, 220]
          : isActive
            ? [110, 231, 183, 195]
            : [203, 213, 225, 150],
      getPixelOffset: (_d, { index }) =>
        index === ringLabels.length - 1 ? [0, -14] : [0, -6],
      fontFamily:
        "system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif",
      fontWeight: 700,
      outlineWidth: 3,
      outlineColor: [9, 14, 18, 235],
      billboard: true,
    })
  );

  return layers;
}
