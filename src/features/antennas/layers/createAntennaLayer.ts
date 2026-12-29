import { IconLayer } from "@deck.gl/layers";
import type { Antenna } from "../types/antenna.types";

interface CreateAntennaLayerOptions {
  onAntennaClick?: (antenna: Antenna) => void;
  onAntennaHover?: (antenna: Antenna | null) => void;
  pickable?: boolean;
  iconSize?: number;
}

const ANTENNA_ATLAS_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128" viewBox="0 0 512 128">
  <defs>
    <linearGradient id="ant-active" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#8B5CF6"/>
      <stop offset="100%" stop-color="#6D28D9"/>
    </linearGradient>
    <linearGradient id="ant-inactive" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#64748B"/>
      <stop offset="100%" stop-color="#475569"/>
    </linearGradient>
  </defs>

  <!-- Tile 0: radar-active -->
  <g transform="translate(0, 0)">
    <circle cx="64" cy="66" r="47.5" fill="rgba(15,23,42,0.24)"/>
    <circle cx="64" cy="64" r="48" fill="rgba(15,23,42,0.22)"/>
    <circle cx="64" cy="64" r="45.5" fill="#FFFFFF"/>
    <circle cx="64" cy="64" r="40" fill="url(#ant-active)"/>
    <path d="M64 64 L54 41 A25 25 0 0 1 81.7 46.3 Z" fill="rgba(255,255,255,0.34)"/>
    <circle cx="64" cy="64" r="25" fill="none" stroke="#FFFFFF" stroke-width="4.2"/>
    <circle cx="64" cy="64" r="13.5" fill="none" stroke="rgba(255,255,255,0.62)" stroke-width="3.2"/>
    <line x1="64" y1="64" x2="81.7" y2="46.3" stroke="#FFFFFF" stroke-width="4.6" stroke-linecap="round"/>
    <circle cx="64" cy="64" r="4.6" fill="#FFFFFF"/>
    <circle cx="69" cy="49" r="3.6" fill="#FDE047"/>
  </g>

  <!-- Tile 1: radar-inactive -->
  <g transform="translate(128, 0)">
    <circle cx="64" cy="66" r="47.5" fill="rgba(15,23,42,0.24)"/>
    <circle cx="64" cy="64" r="48" fill="rgba(15,23,42,0.22)"/>
    <circle cx="64" cy="64" r="45.5" fill="#E2E8F0"/>
    <circle cx="64" cy="64" r="40" fill="url(#ant-inactive)"/>
    <path d="M64 64 L54 41 A25 25 0 0 1 81.7 46.3 Z" fill="rgba(255,255,255,0.18)"/>
    <circle cx="64" cy="64" r="25" fill="none" stroke="rgba(255,255,255,0.85)" stroke-width="4.2"/>
    <circle cx="64" cy="64" r="13.5" fill="none" stroke="rgba(255,255,255,0.48)" stroke-width="3.2"/>
    <line x1="64" y1="64" x2="81.7" y2="46.3" stroke="rgba(255,255,255,0.85)" stroke-width="4.6" stroke-linecap="round"/>
    <circle cx="64" cy="64" r="4.6" fill="rgba(255,255,255,0.85)"/>
  </g>

  <!-- Tile 2: antenna-active -->
  <g transform="translate(256, 0)">
    <circle cx="64" cy="66" r="47.5" fill="rgba(15,23,42,0.24)"/>
    <circle cx="64" cy="64" r="48" fill="rgba(15,23,42,0.22)"/>
    <circle cx="64" cy="64" r="45.5" fill="#FFFFFF"/>
    <circle cx="64" cy="64" r="40" fill="url(#ant-active)"/>
    <path d="M54.5 47.5 A13.5 13.5 0 0 0 54.5 66.5" fill="none" stroke="#FFFFFF" stroke-width="4.2" stroke-linecap="round"/>
    <path d="M73.5 47.5 A13.5 13.5 0 0 1 73.5 66.5" fill="none" stroke="#FFFFFF" stroke-width="4.2" stroke-linecap="round"/>
    <path d="M47.5 40.5 A23 23 0 0 0 47.5 73.5" fill="none" stroke="rgba(255,255,255,0.75)" stroke-width="4.2" stroke-linecap="round"/>
    <path d="M80.5 40.5 A23 23 0 0 1 80.5 73.5" fill="none" stroke="rgba(255,255,255,0.75)" stroke-width="4.2" stroke-linecap="round"/>
    <path d="M64 62 L54 86 M64 62 L74 86 M57.5 78 L70.5 78" fill="none" stroke="#FFFFFF" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="64" cy="57" r="5.5" fill="#FFFFFF"/>
  </g>

  <!-- Tile 3: antenna-inactive -->
  <g transform="translate(384, 0)">
    <circle cx="64" cy="66" r="47.5" fill="rgba(15,23,42,0.24)"/>
    <circle cx="64" cy="64" r="48" fill="rgba(15,23,42,0.22)"/>
    <circle cx="64" cy="64" r="45.5" fill="#E2E8F0"/>
    <circle cx="64" cy="64" r="40" fill="url(#ant-inactive)"/>
    <path d="M54.5 47.5 A13.5 13.5 0 0 0 54.5 66.5" fill="none" stroke="rgba(255,255,255,0.8)" stroke-width="4.2" stroke-linecap="round"/>
    <path d="M73.5 47.5 A13.5 13.5 0 0 1 73.5 66.5" fill="none" stroke="rgba(255,255,255,0.8)" stroke-width="4.2" stroke-linecap="round"/>
    <path d="M47.5 40.5 A23 23 0 0 0 47.5 73.5" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="4.2" stroke-linecap="round"/>
    <path d="M80.5 40.5 A23 23 0 0 1 80.5 73.5" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="4.2" stroke-linecap="round"/>
    <path d="M64 62 L54 86 M64 62 L74 86 M57.5 78 L70.5 78" fill="none" stroke="rgba(255,255,255,0.85)" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="64" cy="57" r="5.5" fill="rgba(255,255,255,0.85)"/>
  </g>
</svg>`;

const ANTENNA_ATLAS_URL =
  "data:image/svg+xml;charset=utf-8," +
  encodeURIComponent(ANTENNA_ATLAS_SVG.trim());

const ANTENNA_ICON_MAPPING = {
  "radar-active": { x: 0, y: 0, width: 128, height: 128, anchorX: 64, anchorY: 64 },
  "radar-inactive": { x: 128, y: 0, width: 128, height: 128, anchorX: 64, anchorY: 64 },
  "antenna-active": { x: 256, y: 0, width: 128, height: 128, anchorX: 64, anchorY: 64 },
  "antenna-inactive": { x: 384, y: 0, width: 128, height: 128, anchorX: 64, anchorY: 64 },
};

function resolveAntennaIconId(antenna: Antenna): keyof typeof ANTENNA_ICON_MAPPING {
  const isRadar = antenna.type?.toLowerCase().includes("radar");
  const isInactive = antenna.status === "inactive";
  if (isRadar) {
    return isInactive ? "radar-inactive" : "radar-active";
  }
  return isInactive ? "antenna-inactive" : "antenna-active";
}

export function createAntennaLayer(
  data: Antenna[],
  options: CreateAntennaLayerOptions = {}
) {
  const { onAntennaClick, onAntennaHover, pickable = true, iconSize = 24 } = options;

  return new IconLayer<Antenna>({
    id: "antenna-icon-layer",
    data,
    pickable,
    iconAtlas: ANTENNA_ATLAS_URL,
    iconMapping: ANTENNA_ICON_MAPPING,
    getIcon: resolveAntennaIconId,
    getPosition: (d) => [d.lon, d.lat, 0],
    sizeUnits: "pixels",
    getSize: iconSize,
    billboard: true,
    autoHighlight: true,
    highlightColor: [216, 180, 254, 110],
    onHover: (info) => {
      if (onAntennaHover) {
        onAntennaHover((info.object as Antenna) ?? null);
      }
    },
    onClick: (info, event) => {
      if (info.object && onAntennaClick) {
        onAntennaClick(info.object as Antenna);
      }
      if (event?.srcEvent) {
        event.srcEvent.stopPropagation();
      }
      return true;
    },
  });
}
