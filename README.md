<div align="center">

# Asemanyar (آسمان‌یار)

**Next-generation flight tracking, airspace surveillance, and interactive aviation mapping platform**

Real-time telemetry streaming, high-frequency flight interpolation, rich tactical drawing tools, and layered geospatial data — built with React, MapLibre GL, deck.gl, and FastAPI.

[![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5-646cff?logo=vite&logoColor=white)](https://vitejs.dev/)
[![MapLibre GL](https://img.shields.io/badge/MapLibre%20GL-5-29323c?logo=maplibre&logoColor=white)](https://maplibre.org/)
[![deck.gl](https://img.shields.io/badge/deck.gl-9-29323c)](https://deck.gl/)
[![MUI](https://img.shields.io/badge/MUI-7-007fff?logo=mui&logoColor=white)](https://mui.com/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.10+-3776ab?logo=python&logoColor=white)](https://www.python.org/)

</div>

---

## 🌐 Live Demo

- **Production URL:** [https://www.asemanyar.ir/](https://www.asemanyar.ir/)
- **Live API Endpoint:** [https://www.asemanyar.ir/api/v1](https://www.asemanyar.ir/api/v1)
- **Backend Swagger Docs:** [https://asemanyar-backend.onrender.com/docs](https://asemanyar-backend.onrender.com/docs)

---

## Overview

**Asemanyar** ("Sky Companion") is an interactive aviation map and situational awareness platform centered on Iranian and Middle Eastern airspace. It delivers real-time flight tracking, airport traffic, and ground radar sensor coverage through a dark-themed geospatial interface.

### Key Highlights
- **Real-Time ADS-B & AirLabs Telemetry**: Integrates live flight vectors via an asynchronous FastAPI backend service with in-memory caching and disk-backed quota protection.
- **High-Frequency Motion Smoothing (~20 Hz)**: Client-side mathematical interpolation calculates dynamic heading, pitch, and speed adjustments between telemetry updates using haversine math.
- **100% Token-Free Basemaps**: Fully functional out of the box with zero external API key requirements.
- **Rich Tactical Drawing & Geospatial Utilities**: Comprehensive set of measuring, drawing, coordinate navigation, and map capture tools.
- **Optimized for Scale**: Virtualized fleet directories and dual-channel React state subscriptions guarantee smooth 60 FPS performance regardless of fleet size.

---

## Features

### 🗺️ Map & Visualization Engine
- **4 Token-Free Basemap Styles**:
  - **Balad** (default vector style via `tiles.raah.ir`)
  - **Streets** (Carto Voyager vector basemap)
  - **Dark** (Carto Dark Matter vector basemap)
  - **Satellite** (High-resolution global satellite imagery)
- **deck.gl 9 WebGL Layering**:
  - High-performance `IconLayer`, `PathLayer`, `ScatterplotLayer`, and `TextLayer`
  - Rotated aircraft sprite atlas dynamically mapped to ICAO aircraft categories/types
  - Ground airports with runway data and elevation indicators
  - Ground radar & ADS-B stations with frequency and operational status
- **Interactive Map Controls**:
  - Fly-home (Iran airspace) & Middle East viewpoint presets (desktop & mobile responsive bounds)
  - Zoom in/out, pitch/compass reset, and fullscreen toggling
  - IP-based geolocation (`LocateUser`)
  - Rectangular box-zoom selection
  - Flat 2D view enforcer (locks camera pitch and roll for tactical precision)
- **Flight Tracks**: Interactive trajectory tracing showing historical and projected flight paths.
- **Entity Popups**: Contextual modals detailing callsign, altitude (ft), ground speed (kts), heading (°), vertical rate, origin/destination, and hardware sensors.
- **Viewport Aircraft Badge**: Real-time counter of aircraft currently visible in the active viewport.
- **Coordinate Display**: Real-time cursor coordinates in Decimal Degrees (Lat/Lon) with click-to-copy pick mode.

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

### ✈️ Fleet Management Pages
- **Fleet Directory (`/airplane`)**:
  - Virtualized grid powered by `@tanstack/react-virtual` for fast rendering
  - Real-time global telemetry summary header (Total Airborne, Ground Count, Top Airlines)
  - Full-text search by callsign, ICAO24, airline, or aircraft model
  - Sorting by altitude, speed, and heading
- **Aircraft Detail (`/airplane/:id`)**:
  - Live sensor telemetry (barometric altitude, ground speed, squawk, vertical speed, heading)
  - Flight route origins, destinations, and waypoints
  - One-click **"View on Map"** shortcut focusing directly on the aircraft

### ⚙️ Customizable Settings
- Basemap style switcher
- Airplane icon size scaling (16px to 64px)
- Aircraft altitude label toggle on the map
- Tooltip & label performance toggles

---

## Tech Stack

### Frontend
- **Framework & Language**: [React 19](https://react.dev/) + [TypeScript 5](https://www.typescriptlang.org/)
- **Build System**: [Vite 5](https://vitejs.dev/)
- **Mapping Engine**: [MapLibre GL JS 5](https://maplibre.org/) via [react-map-gl/maplibre 8](https://visgl.github.io/react-map-gl/)
- **Geospatial Visualization**: [deck.gl 9](https://deck.gl/)
- **UI Components & Styling**: [Material UI 7](https://mui.com/) + [Emotion](https://emotion.sh/)
- **State Management**: [Redux Toolkit](https://redux-toolkit.js.org/) + React Context
- **Data Fetching & Cache**: [TanStack React Query 5](https://tanstack.com/query/latest)
- **Virtualization**: [TanStack Virtual 3](https://tanstack.com/virtual/latest)
- **Routing**: [React Router 7](https://reactrouter.com/)
- **Notifications**: [Sonner](https://sonner.emilkowal.ski/)
- **Asset Generation**: [Resvg](https://github.com/RazrFalcon/resvg-js) + [Sharp](https://sharp.pixelplumbing.com/)

### Backend
- **Framework**: [FastAPI](https://fastapi.tiangolo.com/) (Asynchronous Python API)
- **ASGI Server**: [Uvicorn](https://www.uvicorn.org/)
- **Data Providers**: AirLabs API & OpenSky Network REST API
- **Caching & Resilience**: In-memory TTL caching with disk snapshot fallback
- **Real-Time Streaming**: Native WebSockets
- **Documentation**: Swagger UI & ReDoc

---

## Getting Started

### Prerequisites
- **Node.js**: v18.0+ (v20+ recommended)
- **npm** or **yarn**
- **Python**: 3.10+ (for backend development)

---

### Frontend Setup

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

3. **Configure environment:**
   ```bash
   cp .env.example .env
   ```
   *(Optional)* Configure custom API URLs:
   ```env
   VITE_API_BASE_URL=/api/v1
   VITE_WS_BASE_URL=wss://asemanyar-backend.onrender.com/api/v1/ws/live
   ```

4. **Start development server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.

---

### Backend Setup (Optional for Local API Development)

1. **Navigate to the backend directory:**
   ```bash
   cd backend
   ```

2. **Create a virtual environment & install dependencies:**
   ```bash
   python -m venv .venv
   source .venv/bin/activate  # On Windows: .venv\Scripts\activate
   pip install -r requirements.txt
   ```

3. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   Provide your `AIRLABS_API_KEY` (or leave empty to use built-in cache/sample fallback data).

4. **Run the backend server:**
   ```bash
   python run.py
   # or
   uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
   ```

   Interactive docs will be available at:
   - **Swagger UI**: `http://localhost:8000/docs`
   - **ReDoc**: `http://localhost:8000/redoc`

---

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Starts the Vite dev server with proxy to backend |
| `npm run build` | Compiles TypeScript and builds production bundle into `dist/` |
| `npm run preview` | Serves the production build locally |
| `npm run lint` | Runs ESLint across the codebase |
| `npm run build:aircraft-icons` | Generates aircraft sprite atlas from SVG sources using Sharp & Resvg |

---

## Backend API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Health check & cache status |
| `GET` | `/api/v1/aircraft` | Enriched live aircraft with filters (bbox, search, airline, altitude) |
| `GET` | `/api/v1/aircraft/{id}` | Telemetry, position, and sensor details for a single aircraft |
| `GET` | `/api/v1/aircraft/{id}/track` | Trajectory waypoints for a specific aircraft |
| `GET` | `/api/v1/airports` | Iran and regional airport database |
| `GET` | `/api/v1/airports/{code}` | Airport details by ICAO/IATA code |
| `GET` | `/api/v1/antennas` | Radar & ADS-B ground stations |
| `GET` | `/api/v1/stats` | Airspace metrics (airborne count, ground count, active airlines) |
| `WS`  | `/api/v1/ws/live` | WebSocket real-time live flight streaming |

> **Postman Collection**: A pre-configured collection is available at [`backend/asemanha_postman_collection.json`](file:///d:/web%20project/closed%20project/asemenaha/ase/backend/asemanha_postman_collection.json).

---

## Project Structure

```
ase/
├── backend/                      # FastAPI Python backend
│   ├── app/
│   │   ├── api/v1/               # API endpoints & WebSocket handlers
│   │   ├── core/                 # Config & logging
│   │   ├── data/                 # Airport/antenna JSON & cached flight data
│   │   ├── models/               # Pydantic schemas
│   │   └── services/             # AirLabs service, cache manager & sync worker
│   ├── requirements.txt
│   └── run.py
├── public/                       # Static assets & map styles
│   ├── aircraft/                 # Generated aircraft sprite atlas & icons
│   └── styles/                   # Offline/raster tile style definitions
├── scripts/
│   └── build-aircraft-icons.mjs  # SVG sprite atlas generator
├── src/
│   ├── components/
│   │   ├── layout/               # AppShell (persistent map across routes)
│   │   ├── map/                  # MapLibre core & controls
│   │   │   ├── AsemanhaMap.tsx   # Primary map component
│   │   │   ├── components/
│   │   │   │   ├── MapDrawTool/       # Marker, Line, Polygon, Circle, etc.
│   │   │   │   ├── ExtraMapTools/     # Ruler, GoTo, Capture, Image Overlay
│   │   │   │   ├── MapNavigator/      # Fly-home, Middle East view, Locate
│   │   │   │   ├── MapStyleSynchronizer/
│   │   │   │   └── CoordinateDisplay/
│   │   │   └── context/          # MapToolContext (exclusive tool activation)
│   │   └── utils/                # Sidebar, Accordion tool panels
│   ├── pages/
│   │   ├── Home/                 # Main map view, Deck.gl layers, popups
│   │   │   ├── components/
│   │   │   │   ├── AircraftLayer/ # Motion simulation, sprites, tracks
│   │   │   │   ├── AirportLayer/  # Airport markers & details
│   │   │   │   ├── AntennaLayer/  # Ground radar stations
│   │   │   │   └── LayersPanel/   # Visibility toggles & search
│   │   ├── Aircraft/             # Fleet table & aircraft detail pages
│   │   └── Settings/             # Configuration sidebar panel
│   ├── services/                 # API client, flight API queries, WebSockets
│   ├── store/                    # Redux Toolkit (settings, basemaps)
│   ├── App.tsx                   # Providers, dark theme, route definitions
│   └── main.tsx                  # Application bootstrap
├── vercel.json                   # Edge reverse-proxy configuration
├── vite.config.ts                # Vite config & dev server proxy
└── package.json
```

---

## Architecture Highlights

1. **Persistent Map Shell**: The map container mounts once within `AppShell` and stays active across routes (`/`, `/airplane`, `/airplane/:id`). Simulation pauses in background routes to avoid costly WebGL context teardowns.
2. **Dual-Frequency Subscription Model**:
   - `subscribeMotion`: Fires at ~20 Hz for smooth deck.gl aircraft position/heading interpolation without triggering React component tree re-renders.
   - `subscribeFleet`: Fires only when aircraft membership or telemetry states change, keeping UI tables and badges performant.
3. **Smart Quota Caching**: The backend sync worker periodically updates flight state snapshots to respect upstream API quotas, falling back seamlessly to disk cache if rate limits or offline conditions occur.
4. **Exclusive Interactive Tools**: `MapToolContext` guarantees that only one active drawing, measuring, or selection tool claims mouse events at any given time.

---

## License

This project is private and proprietary. Unauthorized copying, modification, or distribution is prohibited.
