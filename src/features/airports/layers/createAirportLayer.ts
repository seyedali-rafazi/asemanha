import { IconLayer, TextLayer } from "@deck.gl/layers";
import type { Layer } from "@deck.gl/core";
import type { Airport } from "../types/airport.types";

interface CreateAirportLayerOptions {
  onAirportClick?: (airport: Airport) => void;
  onAirportHover?: (airport: Airport | null) => void;
  pickable?: boolean;
  showLabels?: boolean;
  labelData?: Airport[];
  iconSize?: number;
}

const AIRPORT_PIN_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
  <defs>
    <linearGradient id="ap-bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#3B82F6"/>
      <stop offset="100%" stop-color="#1D4ED8"/>
    </linearGradient>
  </defs>
  <ellipse cx="64" cy="118" rx="13" ry="4.5" fill="rgba(15,23,42,0.28)"/>
  <path d="M64 11 C41.9 11 24 28.9 24 51 C24 79.2 57.2 108.8 62.2 116.2 C63.1 117.5 64.9 117.5 65.8 116.2 C70.8 108.8 104 79.2 104 51 C104 28.9 86.1 11 64 11 Z"
        fill="none" stroke="rgba(15,23,42,0.28)" stroke-width="8.5" stroke-linejoin="round"/>
  <path d="M64 10 C41.9 10 24 27.9 24 50 C24 78.2 57.2 107.8 62.2 115.2 C63.1 116.5 64.9 116.5 65.8 115.2 C70.8 107.8 104 78.2 104 50 C104 27.9 86.1 10 64 10 Z"
        fill="url(#ap-bg)" stroke="#FFFFFF" stroke-width="5" stroke-linejoin="round"/>
  <g transform="translate(64, 49) scale(2.42) translate(-11.5, -12)">
    <path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" fill="#FFFFFF"/>
  </g>
</svg>`;

const AIRPORT_ICON_URL =
  "data:image/svg+xml;charset=utf-8," +
  encodeURIComponent(AIRPORT_PIN_SVG.trim());

const AIRPORT_ICON_MAPPING = {
  airport: {
    x: 0,
    y: 0,
    width: 128,
    height: 128,
    anchorX: 64,
    anchorY: 116,
  },
};

export function createAirportLayer(
  data: Airport[],
  options: CreateAirportLayerOptions = {}
): Layer[] {
  const {
    onAirportClick,
    onAirportHover,
    pickable = true,
    showLabels = true,
    labelData,
    iconSize = 30,
  } = options;

  const layers: Layer[] = [
    new IconLayer<Airport>({
      id: "airport-icon-layer",
      data,
      pickable,
      iconAtlas: AIRPORT_ICON_URL,
      iconMapping: AIRPORT_ICON_MAPPING,
      getIcon: () => "airport",
      getPosition: (d) => [d.lon, d.lat, 0],
      sizeUnits: "pixels",
      getSize: iconSize,
      billboard: true,
      autoHighlight: true,
      highlightColor: [147, 197, 253, 110],
      onHover: (info) => {
        if (onAirportHover) {
          onAirportHover((info.object as Airport) ?? null);
        }
      },
      onClick: (info, event) => {
        if (info.object && onAirportClick) {
          onAirportClick(info.object as Airport);
        }
        if (event?.srcEvent) {
          event.srcEvent.stopPropagation();
        }
        return true;
      },
    }),
  ];

  const labelsToRender = labelData ?? data;
  if (showLabels && labelsToRender.length > 0) {
    layers.push(
      new TextLayer<Airport>({
        id: "airport-label-layer",
        data: labelsToRender,
        pickable: false,
        getPosition: (d) => [d.lon, d.lat, 0],
        getText: (d) => (d.iata || d.icao || "").toUpperCase(),
        getSize: 10.5,
        sizeUnits: "pixels",
        characterSet: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-",
        fontSettings: { sdf: true },
        getColor: [241, 245, 249, 235],
        getPixelOffset: [0, 10],
        fontFamily:
          "system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif",
        fontWeight: 700,
        outlineWidth: 2.5,
        outlineColor: [15, 23, 42, 230],
        billboard: true,
      })
    );
  }

  return layers;
}
