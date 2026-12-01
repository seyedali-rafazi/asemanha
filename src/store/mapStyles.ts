export type MapStyleId = "balad" | "streets" | "dark" | "satellite";

export interface MapStyleOption {
  id: MapStyleId;
  label: string;
  url: string;
}

export const MAP_STYLE_OPTIONS: MapStyleOption[] = [
  {
    id: "balad",
    label: "Balad",
    url: "https://tiles.raah.ir/dynamic/new_style_preview.json",
  },
  {
    id: "streets",
    label: "Streets",
    url: "https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json",
  },
  {
    id: "dark",
    label: "Dark",
    url: "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
  },
  {
    id: "satellite",
    label: "Satellite",
    url: "/styles/satellite.json",
  },
];

export function getMapStyleUrl(id: MapStyleId): string {
  return MAP_STYLE_OPTIONS.find((s) => s.id === id)?.url ?? MAP_STYLE_OPTIONS[0].url;
}

/**
 * Routes foreign map tile/style hosts (Carto, Esri) through same-origin reverse
 * proxy paths so they load reliably on restricted Iranian networks without a VPN,
 * while keeping domestic `tiles.raah.ir` requests direct.
 */
export function transformMapRequest(url: string): { url: string } {
  if (typeof window === "undefined") {
    return { url };
  }

  const origin = window.location.origin;

  if (/^https:\/\/tiles\.basemaps\.cartocdn\.com\//i.test(url)) {
    return {
      url: url.replace(
        /^https:\/\/tiles\.basemaps\.cartocdn\.com/i,
        `${origin}/map-proxy/carto-tiles`
      ),
    };
  }

  if (/^https:\/\/([a-d]\.)?basemaps\.cartocdn\.com\//i.test(url)) {
    return {
      url: url.replace(
        /^https:\/\/([a-d]\.)?basemaps\.cartocdn\.com/i,
        `${origin}/map-proxy/carto`
      ),
    };
  }

  if (/^https:\/\/server\.arcgisonline\.com\//i.test(url)) {
    return {
      url: url.replace(
        /^https:\/\/server\.arcgisonline\.com/i,
        `${origin}/map-proxy/esri`
      ),
    };
  }

  return { url };
}

/**
 * Per-style dimming overlay so light base maps drop to a Flightradar-like
 * medium-dark slate tone while dark/satellite styles stay legible.
 */
export function getMapDimColor(id: MapStyleId): string {
  switch (id) {
    case "balad":
    case "streets":
      return "rgba(8, 12, 18, 0.45)";
    case "satellite":
      return "rgba(0, 0, 0, 0.25)";
    case "dark":
      return "rgba(0, 0, 0, 0)";
  }
}
