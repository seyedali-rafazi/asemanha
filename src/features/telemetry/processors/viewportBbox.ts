import type { BboxParams } from "../types/telemetry.types";

/** Degrees of padding around the viewport for simulation (skip far off-screen planes). */
export const SIM_VIEW_BUFFER_DEG = 0.75;

export const GLOBAL_BBOX: BboxParams = {
  lamin: -90,
  lomin: -180,
  lamax: 90,
  lomax: 180,
};

export function wrapLon(lng: number): number {
  const w = (((lng + 180) % 360) + 360) % 360 - 180;
  return w === -180 && lng > 0 ? 180 : w;
}

export function getLonSpan(lomin: number, lomax: number): number {
  if (lomin <= -179.9 && lomax >= 179.9) return 360;
  return lomin <= lomax ? lomax - lomin : 360 - (lomin - lomax);
}

export function isPointInBbox(
  lat: number,
  lon: number,
  vp: BboxParams | null,
  latBuffer = 0,
  lonBuffer = 0
): boolean {
  if (!vp) return true;
  const minLat = (vp.lamin ?? -90) - latBuffer;
  const maxLat = (vp.lamax ?? 90) + latBuffer;
  if (lat < minLat || lat > maxLat) return false;

  const rawMinLon = vp.lomin ?? -180;
  const rawMaxLon = vp.lomax ?? 180;
  const span = getLonSpan(rawMinLon, rawMaxLon);
  if (span + lonBuffer * 2 >= 359) return true;

  const minLon = wrapLon(rawMinLon - lonBuffer);
  const maxLon = wrapLon(rawMaxLon + lonBuffer);
  const normLon = wrapLon(lon);

  if (minLon <= maxLon) {
    return normLon >= minLon && normLon <= maxLon;
  }
  return normLon >= minLon || normLon <= maxLon;
}

export function isInSimViewport(
  lat: number,
  lon: number,
  vp: BboxParams | null
): boolean {
  return isPointInBbox(lat, lon, vp, SIM_VIEW_BUFFER_DEG, SIM_VIEW_BUFFER_DEG);
}

export function isBboxCoveredBy(inner: BboxParams, outer: BboxParams | null): boolean {
  if (!outer) return false;
  const iMinLat = inner.lamin ?? -85;
  const iMaxLat = inner.lamax ?? 85;
  const oMinLat = outer.lamin ?? -85;
  const oMaxLat = outer.lamax ?? 85;
  if (iMinLat < oMinLat - 1e-6 || iMaxLat > oMaxLat + 1e-6) {
    return false;
  }

  const iMinLon = inner.lomin ?? -180;
  const iMaxLon = inner.lomax ?? 180;
  const oMinLon = outer.lomin ?? -180;
  const oMaxLon = outer.lomax ?? 180;

  const outerSpan = getLonSpan(oMinLon, oMaxLon);
  if (outerSpan >= 359) return true;

  const innerSpan = getLonSpan(iMinLon, iMaxLon);
  if (innerSpan > outerSpan + 1e-6) return false;

  const relStart = (((iMinLon - oMinLon) % 360) + 360) % 360;
  return relStart + innerSpan <= outerSpan + 1e-6;
}

/** Shrink oversized query bounds (e.g. after zooming out to world view then zooming back in). */
export function shouldShrinkQueryViewport(
  inner: BboxParams,
  outer: BboxParams | null
): boolean {
  if (!outer) return false;
  const iLatSpan = Math.max(1, (inner.lamax ?? 85) - (inner.lamin ?? -85));
  const oLatSpan = Math.max(1, (outer.lamax ?? 85) - (outer.lamin ?? -85));
  const iLonSpan = Math.max(1, getLonSpan(inner.lomin ?? -180, inner.lomax ?? 180));
  const oLonSpan = Math.max(1, getLonSpan(outer.lomin ?? -180, outer.lomax ?? 180));

  return (
    (oLatSpan > 40 && oLatSpan > iLatSpan * 3) ||
    (oLonSpan > 60 && oLonSpan > iLonSpan * 3)
  );
}

export function areBboxesEqual(a: BboxParams | null, b: BboxParams | null): boolean {
  if (!a || !b) return false;
  return (
    a.lamin === b.lamin &&
    a.lamax === b.lamax &&
    a.lomin === b.lomin &&
    a.lomax === b.lomax
  );
}

/** Pad fetch bounds modestly so small pans don't spam refetches without over-fetching. */
export function expandBbox(bbox: BboxParams, padRatio = 0.2): BboxParams {
  const lamin = bbox.lamin ?? -85;
  const lamax = bbox.lamax ?? 85;
  const lomin = bbox.lomin ?? -180;
  const lomax = bbox.lomax ?? 180;

  const latSpan = Math.max(2, lamax - lamin);
  const latPad = Math.min(12, latSpan * padRatio);

  const lonSpan = getLonSpan(lomin, lomax);
  const lonPad = Math.min(18, Math.max(2, lonSpan) * padRatio);

  let nextLomin: number;
  let nextLomax: number;
  if (lonSpan + lonPad * 2 >= 355) {
    nextLomin = -180;
    nextLomax = 180;
  } else {
    nextLomin = Number(wrapLon(lomin - lonPad).toFixed(2));
    nextLomax = Number(wrapLon(lomax + lonPad).toFixed(2));
  }

  return {
    lamin: Number(Math.max(-85, lamin - latPad).toFixed(2)),
    lamax: Number(Math.min(85, lamax + latPad).toFixed(2)),
    lomin: nextLomin,
    lomax: nextLomax,
  };
}
