/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/react" />

interface ImportMetaEnv {
  readonly VITE_MAPLIBRE_TOKEN?: string;
  readonly VITE_MAPBOX_TOKEN?: string;
  readonly REACT_APP_MAPBOX_TOKEN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
