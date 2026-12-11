// src/components/map/AsemanhaMap.tsx
import "maplibre-gl/dist/maplibre-gl.css";
import maplibregl from "maplibre-gl";
import { Map, Source, Layer } from "react-map-gl/maplibre";
import CoordinateDisplay from "./components/CoordinateDisplay/CoordinateDisplay";
import MapControlBox from "./components/MapControlBox";
import MapNavigator from "./components/MapNavigator/MapNavigator";
import { useMediaQuery, useTheme } from "@mui/material";
import MapDrawTools from "./components/MapDrawTool/MapDrawTools";
import ExtraMapTools from "./components/ExtraMapTools/ExtraMapTools";
import MapView from "./components/MapView/MapView";
import MapResizeHandler from "./components/MapResizeHandler/MapResizeHandler";
import { useMemo, useRef, type FC, type ReactNode } from "react";
import { useAppSelector } from "../../store/hooks";
import {
  getMapDimColor,
  getMapStyleUrl,
  transformMapRequest,
} from "../../store/mapStyles";
import { useAuth } from "../../context/AuthContext";
import MapProjectionController from "./components/MapProjectionController/MapProjectionController";
import MapStyleSynchronizer from "./components/MapStyleSynchronizer/MapStyleSynchronizer";
import MapViewportSync from "./components/MapViewportSync/MapViewportSync";
import { MapToolProvider } from "./context/MapToolContext";
import { AccordionGroupProvider } from "../utils/MapTools/AccordionGroupContext";
import MapAircraftBadge from "../../pages/Home/components/MapAircraftBadge/MapAircraftBadge";

import {
  MIDDLE_EAST_DESKTOP_VIEW,
  MIDDLE_EAST_MOBILE_VIEW,
} from "./utils/mapDefaults";

export { MIDDLE_EAST_DESKTOP_VIEW, MIDDLE_EAST_MOBILE_VIEW };

const ZOOM_BOX_POSITION = "top-left";
const COORDINATE_POSITION = "bottom-left";
const TOOLBAR_POSITION = "top-right";
const MAP_VIEW = "bottom-right";

export interface AsemanhaMapProps {
  children?: ReactNode;
}
export type MapboxMapProps = AsemanhaMapProps;

// ✅ Create a polygon that covers the entire world
const worldPolygon = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [-180, 90],
            [180, 90],
            [180, -90],
            [-180, -90],
            [-180, 90],
          ],
        ],
      },
    },
  ],
};

const GLOBE_SPACE_BACKGROUND = [
  "radial-gradient(1.5px 1.5px at 20px 30px, rgba(255,255,255,0.85), transparent)",
  "radial-gradient(1px 1px at 90px 40px, rgba(255,255,255,0.7), transparent)",
  "radial-gradient(1.5px 1.5px at 160px 120px, rgba(200,225,255,0.8), transparent)",
  "radial-gradient(1px 1px at 230px 70px, rgba(255,255,255,0.6), transparent)",
  "radial-gradient(1.2px 1.2px at 50px 160px, rgba(255,255,255,0.75), transparent)",
  "radial-gradient(1px 1px at 130px 190px, rgba(190,220,255,0.65), transparent)",
  "radial-gradient(1.5px 1.5px at 270px 170px, rgba(255,255,255,0.8), transparent)",
  "radial-gradient(circle at 50% 50%, #06142e 0%, #030a18 55%, #01040c 100%)",
].join(", ");

const AsemanhaMap: FC<AsemanhaMapProps> = ({ children }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const { isAuthenticated } = useAuth();
  const mapStyleId = useAppSelector((state) => state.settings.mapStyleId);
  const mapProjection = useAppSelector((state) => state.settings.mapProjection);
  const isGlobeActive = isAuthenticated && mapProjection === "globe";
  const dimColor = getMapDimColor(mapStyleId);
  const bootMapStyleRef = useRef<string | null>(null);
  if (bootMapStyleRef.current === null) {
    bootMapStyleRef.current = getMapStyleUrl(mapStyleId);
  }

  const initialViewState = useMemo(() => {
    const isSmallScreen =
      typeof window !== "undefined" ? window.innerWidth < 600 : isMobile;
    return isSmallScreen ? MIDDLE_EAST_MOBILE_VIEW : MIDDLE_EAST_DESKTOP_VIEW;
  }, [isMobile]);

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        position: "relative",
        overflow: "hidden",
        backgroundColor: isGlobeActive ? "#030a18" : undefined,
        backgroundImage: isGlobeActive ? GLOBE_SPACE_BACKGROUND : undefined,
        backgroundSize: isGlobeActive
          ? "300px 220px, 300px 220px, 300px 220px, 300px 220px, 300px 220px, 300px 220px, 300px 220px, 100% 100%"
          : undefined,
      }}
    >
      <Map
        mapLib={maplibregl}
        initialViewState={initialViewState}
        mapStyle={bootMapStyleRef.current}
        transformRequest={transformMapRequest}
        dragRotate={isGlobeActive}
        pitchWithRotate={isGlobeActive}
        touchPitch={isGlobeActive}
        maxPitch={isGlobeActive ? 60 : 0}
        preserveDrawingBuffer={true}
        style={{ width: "100%", height: "100%" }}
      >
        <MapProjectionController />
        <MapStyleSynchronizer />
        <MapResizeHandler />
        <MapViewportSync />
        {/* ✅ Mapbox-native Dark Shadow Layer */}
        {/* This creates the shadow INSIDE the map context, allowing your Deck.gl layer to sit on top */}
        <Source
          id="dark-shadow-source"
          type="geojson"
          data={worldPolygon as any}
        >
          <Layer
            id="dark-shadow-layer"
            type="fill"
            paint={{
              "fill-color": dimColor,
            }}
          />
        </Source>

        <MapToolProvider>
          <AccordionGroupProvider>
            {children}

            {/* Map Controls */}
            <MapControlBox position={ZOOM_BOX_POSITION}>
              <MapNavigator />
            </MapControlBox>

            <MapControlBox position={TOOLBAR_POSITION}>
              <MapDrawTools />
            </MapControlBox>

            <MapControlBox position={TOOLBAR_POSITION}>
              <ExtraMapTools />
            </MapControlBox>

            <MapControlBox position={MAP_VIEW}>
              <MapAircraftBadge />
              <MapView />
            </MapControlBox>

            {!isMobile && (
              <MapControlBox position={COORDINATE_POSITION}>
                <CoordinateDisplay />
              </MapControlBox>
            )}
          </AccordionGroupProvider>
        </MapToolProvider>
      </Map>
    </div>
  );
};

export const MapboxMap = AsemanhaMap;
export default AsemanhaMap;
