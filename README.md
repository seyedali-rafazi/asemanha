<div align="center">

<img src="./public/Asemanyar-logo.png" alt="Asemanyar Logo" width="140" />

# Asemanyar (آسمان‌یار) — Frontend

**Next-generation flight tracking, airspace surveillance, and interactive aviation mapping platform**

Real-time telemetry streaming, high-frequency flight interpolation, bilingual EN/FA (RTL) UI, PWA support, 3D globe projection, rich tactical drawing tools, and layered geospatial data — built with React 19, TypeScript, MapLibre GL, and deck.gl.

[![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5-646cff?logo=vite&logoColor=white)](https://vitejs.dev/)
[![MapLibre GL](https://img.shields.io/badge/MapLibre%20GL-5-29323c?logo=maplibre&logoColor=white)](https://maplibre.org/)
[![deck.gl](https://img.shields.io/badge/deck.gl-9-29323c)](https://deck.gl/)
[![MUI](https://img.shields.io/badge/MUI-7-007fff?logo=mui&logoColor=white)](https://mui.com/)
[![PWA](https://img.shields.io/badge/PWA-Enabled-5a0fc8?logo=pwa&logoColor=white)](https://web.dev/progressive-web-apps/)
[![i18next](https://img.shields.io/badge/i18next-EN%20%7C%20FA%20(RTL)-26a69a?logo=i18next&logoColor=white)](https://www.i18next.com/)

</div>

---

## 🌐 Live Demo

- **Production URL:** [https://www.asemanyar.ir/](https://www.asemanyar.ir/)
- **Live API Endpoint:** [https://www.asemanyar.ir/api/v1](https://www.asemanyar.ir/api/v1)
- **Backend Swagger Docs:** [https://asemanyar-backend.onrender.com/docs](https://asemanyar-backend.onrender.com/docs)

---

## Overview

**Asemanyar** ("Sky Companion") is an interactive aviation map and situational awareness platform focused on Iranian, Middle Eastern, and global airspace. It delivers live flight tracking, airport traffic, and ground radar sensor coverage through a modern dark-themed geospatial interface.

### Key Highlights
- **Real-Time AirLabs Telemetry via FastAPI Backend**: Streams live flight vectors with scheduled global caching and quota-safe fallbacks.
- **High-Frequency Motion Smoothing (~20 Hz)**: Client-side interpolation calculates smooth heading, pitch, and position updates between telemetry refreshes.
- **Bilingual (English / Persian) & Full RTL Support**: Seamless language switching with `i18next`, `stylis-plugin-rtl`, and the bundled `Vazirmatn` font.
- **Progressive Web App (PWA)**: Installable on desktop and mobile with offline caching, runtime asset caching, install prompts, and app shortcuts.
- **Accounts & Authentication**: Email/password login & registration plus Google OAuth2 sign-in with JWT sessions unlocking advanced features.
- **Token-Free Basemaps & Reverse Proxy**: Built-in `/map-proxy/*` routes for Carto and Esri alongside direct domestic `tiles.raah.ir` (Balad) tiles.
- **Optimized for Scale**: Virtualized fleet directories, manual vendor chunk splitting, and dual-channel React state subscriptions keep the UI smooth at 60 FPS.

---

## Features

### 🗺️ Map & Visualization Engine
- **4 Basemap Styles**:
  - **Balad** (default vector style via `tiles.raah.ir`)
  - **Streets** (Carto Voyager vector basemap)
  - **Dark** (Carto Dark Matter vector basemap)
  - **Satellite** (High-resolution satellite imagery via `/styles/satellite.json`)
- **3D Globe Projection** *(authenticated)*: Toggle between flat 2D Mercator map and interactive 3D globe view.
- **deck.gl 9 WebGL Layering**:
  - High-performance `IconLayer`, `PathLayer`, `ScatterplotLayer`, and `TextLayer`
  - Rotated aircraft sprite atlas dynamically mapped to ICAO aircraft types
  - Airports and ground radar / ADS-B stations with contextual detail popups
- **Interactive Map Controls**:
  - Fly-home (Iran airspace) & Middle East viewpoint presets
  - Zoom in/out, pitch/compass reset, fullscreen toggle, and geolocation (`LocateUser`)
  - Rectangular box-zoom selection & flat 2D view lock
- **Flight Tracks & Layers Panels**: Toggle visibility of layers, search entities, and trace historical/projected trajectories.
- **Live Status UI**: Viewport aircraft counter badge and cursor coordinates in Decimal Degrees (Lat/Lon) with click-to-copy mode.

### 🔍 Filtering & Spatial Search *(authenticated)*
- **Advanced Filter Panel**: Filter aircraft by airline, aircraft type, origin, destination, country, squawk, altitude range, speed range, and airborne/ground status.
- **Spatial Filtering**: Filter visible aircraft directly inside drawn map shapes via `SpatialFilterContext`.

### ✏️ Drawing Tools

| Tool | Description |
|------|-------------|
| **Marker** | Place custom named markers with selectable icon shape (star/circle/square), color, size, and opacity |
| **Line** | Multi-segment polylines with customizable stroke color, width, and opacity |
| **Free Draw** | Smooth freehand pencil strokes with dynamic stroke styling |
| **Rectangle** | Drag-to-draw bounding rectangles with interactive resize handles |
| **Polygon** | Multi-vertex polygonal area creation with auto-closing |
| **Circle** | Center-point radial circle drawing with real-time radius display (km) |
| **Intersection** | Multi-line drawing with automatic geometric intersection detection and marking |

### 🛠️ Extra Tactical Tools

| Tool | Description |
|------|-------------|
| **Go To** | Direct navigation to coordinates in Decimal Degrees (Lat/Lon) or UTM (Zone, Hemisphere, Easting, Northing) |
| **Ruler** | Multi-segment geodesic distance measurement with per-segment and cumulative kilometer labels |
| **Image Overlay** | Georeferenced JPG/PNG map projection with scale, rotation, and opacity adjustments |
| **Capture Area** | Drag-select any map region and export a high-resolution PNG snapshot |

### ✈️ Fleet Management & Auth Pages
- **Fleet Directory (`/airplane`)**: Virtualized grid powered by `@tanstack/react-virtual`, live telemetry summary header, full-text search, and sorting.
- **Aircraft Detail (`/airplane/:id`)**: Live sensor telemetry (altitude, ground speed, squawk, vertical rate, heading), route details, and one-click **View on Map**.
- **Authentication (`/auth`)**: Sign in, create an account, or continue with Google OAuth2.

### ⚙️ Customizable Settings
- Basemap style switcher & language toggle (`EN` / `FA`)
- Airplane icon size scaling
- Aircraft altitude label & tooltip toggles
- Settings persisted automatically via `redux-persist`

---

## Tech Stack

- **Framework & Language**: [React 19](https://react.dev/) + [TypeScript 5](https://www.typescriptlang.org/)
- **Build System & PWA**: [Vite 5](https://vitejs.dev/) + [vite-plugin-pwa](https://vite-pwa-org.netlify.app/)
- **Mapping Engine**: [MapLibre GL JS 5](https://maplibre.org/) via [react-map-gl/maplibre 8](https://visgl.github.io/react-map-gl/)
- **Geospatial Visualization**: [deck.gl 9](https://deck.gl/)
- **UI & Styling**: [Material UI 7](https://mui.com/), [Emotion](https://emotion.sh/), [stylis-plugin-rtl](https://github.com/styled-components/stylis-plugin-rtl), [Vazirmatn](https://github.com/rastikerdar/vazirmatn)
- **State & Persistence**: [Redux Toolkit](https://redux-toolkit.js.org/) + `redux-persist` + React Context
- **Data Fetching & Caching**: [TanStack React Query 5](https://tanstack.com/query/latest)
- **Virtualization**: [TanStack Virtual 3](https://tanstack.com/virtual/latest)
- **Internationalization**: [i18next](https://www.i18next.com/) + `react-i18next`
- **Routing**: [React Router 7](https://reactrouter.com/)
- **Notifications**: [Sonner](https://sonner.emilkowal.ski/)
- **Asset Generation**: [Resvg](https://github.com/RazrFalcon/resvg-js) + [Sharp](https://sharp.pixelplumbing.com/)

---

## Getting Started

### Prerequisites
- **Node.js**: v18.0+ (v20+ recommended)
- **npm** or **yarn**

### Installation & Setup

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd ase
   ```

2. **Install dependencies:**
   ```bash
   npm install
   # or
   yarn install
   ```

3. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   Key variables:
   ```env
   # Optional: Mapbox access token (Balad, Streets, Dark, Satellite work without it)
   VITE_MAPBOX_TOKEN=

   # Backend API and WebSocket URLs
   VITE_API_BASE_URL=/api/v1
   VITE_WS_BASE_URL=ws://localhost:8000/api/v1/ws/live

   # Optional: Override Vite dev proxy backend target (defaults to production Render backend)
   VITE_BACKEND_TARGET=http://localhost:8000
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.

---

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Starts the Vite dev server with API & map tile proxies |
| `npm run build` | Builds the production bundle and PWA service worker into `dist/` |
| `npm run preview` | Serves the production build locally |
| `npm run lint` | Runs ESLint across the codebase |
| `npm run build:aircraft-icons` | Generates the aircraft sprite atlas from SVG sources using Sharp & Resvg |
| `npm run build:pwa-icons` | Generates PWA icons into `public/pwa/` |

---

## Backend API Integration

This frontend connects to the separate **Asemanyar Backend** (`FastAPI`) repository. Core endpoints consumed:

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/health` | Health check & cache/quota status |
| `POST` | `/api/v1/auth/register` | Register a new user account |
| `POST` | `/api/v1/auth/login` | Sign in with email & password |
| `GET` | `/api/v1/auth/me` | Get current authenticated user |
| `GET` | `/api/v1/auth/google/login` | Start Google OAuth2 sign-in flow |
| `GET` | `/api/v1/aircraft` | Live aircraft list with filters (bbox, search, airline, type, altitude, speed, etc.) |
| `GET` | `/api/v1/aircraft/{id}` | Full telemetry & route details for one aircraft |
| `GET` | `/api/v1/aircraft/{id}/track` | Flight trajectory waypoints |
| `GET` | `/api/v1/aircraft/cache/status` | Cache health & 24h quota status |
| `GET` | `/api/v1/airports` | Airport database |
| `GET` | `/api/v1/antennas` | Ground radar & ADS-B receiver stations |
| `GET` | `/api/v1/stats` | Airspace metrics |
| `WS`  | `/api/v1/ws/live` | Real-time WebSocket flight stream |

---

## Project Structure

```
ase/
├── public/                       # Static assets, logo, PWA icons, datasets & styles
│   ├── Asemanyar-logo.png        # Brand logo
│   ├── aircraft/                 # Generated aircraft sprite atlas & SVG sources
│   ├── data/                     # Static aviation datasets
│   ├── fonts/                    # Map / UI fonts
│   ├── icons/                    # UI & map marker icons
│   ├── images/                   # Static images
│   ├── pwa/                      # Generated PWA app icons
│   ├── sprites/                  # MapLibre sprites
│   └── styles/                   # Satellite & custom map styles
├── scripts/
│   ├── build-aircraft-icons.mjs  # Aircraft sprite atlas generator
│   ├── build-world-aviation-data.py # World aviation dataset builder
│   └── generate-pwa-icons.mjs    # PWA icon generator
├── src/
│   ├── components/
│   │   ├── layout/               # AppShell (persistent map across routes)
│   │   ├── map/                  # AsemanhaMap, draw/extra tools, navigator, controls
│   │   ├── pwa/                  # PWA install banner & dialog
│   │   └── utils/                # Sidebar & MapTools accordion panels
│   ├── context/                  # AuthContext & PwaContext
│   ├── hooks/                    # Query hooks, globe projection, touch detection
│   ├── i18n/                     # i18next config, LanguageContext & en/fa locales
│   ├── pages/
│   │   ├── Aircraft/             # Fleet list & aircraft detail pages
│   │   ├── Auth/                 # Login / Register / Google OAuth page
│   │   ├── Home/                 # Live map view, layers, tracks, filter panels
│   │   ├── Settings/             # Settings sidebar panel
│   │   └── Shop/                 # Shop page
│   ├── services/                 # apiClient, authApi, flightApi, queryClient, WebSocket
│   ├── store/                    # Redux Toolkit store, settingsSlice & mapStyles
│   ├── App.tsx                   # Providers, routing & sidebar configuration
│   └── main.tsx                  # Application bootstrap
├── vercel.json                   # Deployment & reverse-proxy configuration
├── vite.config.ts                # Vite, PWA, chunking & dev proxy config
└── package.json
```

---

## Architecture Highlights

1. **Persistent Map Shell**: The map mounts once inside `AppShell` and persists across routes (`/`, `/airplane`, `/airplane/:id`, `/auth`), avoiding expensive WebGL context teardowns.
2. **Dual-Frequency Subscription Model**:
   - `subscribeMotion`: Fires at ~20 Hz for smooth deck.gl aircraft motion without triggering full React re-renders.
   - `subscribeFleet`: Fires only when aircraft membership or telemetry states change, keeping lists and badges efficient.
3. **Exclusive Interactive Tools**: `MapToolContext` ensures only one drawing, measuring, or selection tool captures map pointer events at a time.
4. **Network Resilience**: Same-origin `/map-proxy/*` rewrites allow Carto and Esri map resources to load smoothly alongside direct domestic `tiles.raah.ir` requests.

---

## License

This project is private and proprietary. Unauthorized copying, modification, or distribution is prohibited.
