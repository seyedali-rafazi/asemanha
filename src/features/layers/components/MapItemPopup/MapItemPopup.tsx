import { Box } from "@mui/material";
import { useEffect, useMemo, useRef, useState } from "react";
import { useMap } from "react-map-gl/maplibre";
import { useLiveAircraftEngine } from "../../../telemetry/context/LiveAircraftContext";
import type { Aircraft } from "../../../telemetry/types/aircraft.types";
import type { Airport } from "../../../airports/types/airport.types";
import type { Antenna } from "../../../antennas/types/antenna.types";
import { useMapLayers } from "../../context/MapLayersContext";
import { usePopupScreenPosition } from "../../../flights/hooks/usePopupScreenPosition";
import { POPUP_WIDTH } from "../../../flights/utils/getPopupScreenPosition";
import { AircraftPopupContent } from "./AircraftPopupContent";
import { AirportPopupContent } from "./AirportPopupContent";
import { AntennaPopupContent } from "./AntennaPopupContent";

export default function MapItemPopup() {
  const { current: mapRef } = useMap();
  const { selectedEntity, selectEntity, getEntityData } = useMapLayers();
  const { getAircraftById } = useLiveAircraftEngine();
  const skipCloseRef = useRef(false);

  const [frozenAircraft, setFrozenAircraft] = useState<{
    id: string;
    anchor: { lon: number; lat: number };
    aircraft: Aircraft;
  } | null>(null);

  const activeData = useMemo(() => {
    if (!selectedEntity) return null;

    if (selectedEntity.category === "airports") {
      const airport = getEntityData("airports", selectedEntity.id) as Airport | null;
      if (!airport || airport.lat == null || airport.lon == null) return null;
      return {
        category: "airports" as const,
        anchor: { lon: airport.lon, lat: airport.lat },
        airport,
      };
    }

    if (selectedEntity.category === "antennas") {
      const antenna = getEntityData("antennas", selectedEntity.id) as Antenna | null;
      if (!antenna || antenna.lat == null || antenna.lon == null) return null;
      return {
        category: "antennas" as const,
        anchor: { lon: antenna.lon, lat: antenna.lat },
        antenna,
      };
    }

    if (selectedEntity.category === "airplanes") {
      if (frozenAircraft && frozenAircraft.id === selectedEntity.id) {
        return {
          category: "airplanes" as const,
          anchor: frozenAircraft.anchor,
          aircraft: frozenAircraft.aircraft,
        };
      }
      const live = getAircraftById(selectedEntity.id);
      const fallback = getEntityData("airplanes", selectedEntity.id) as Aircraft | null;
      const aircraft = live ?? fallback;
      if (!aircraft || aircraft.lat == null || aircraft.lon == null) return null;
      return {
        category: "airplanes" as const,
        anchor: { lon: aircraft.lon, lat: aircraft.lat },
        aircraft,
      };
    }

    return null;
  }, [selectedEntity, getEntityData, getAircraftById, frozenAircraft]);

  useEffect(() => {
    if (!selectedEntity || selectedEntity.category !== "airplanes") {
      if (frozenAircraft) setFrozenAircraft(null);
      return;
    }
    if (frozenAircraft?.id !== selectedEntity.id) {
      const live = getAircraftById(selectedEntity.id);
      const fallback = getEntityData("airplanes", selectedEntity.id) as Aircraft | null;
      const aircraft = live ?? fallback;
      if (aircraft && aircraft.lat != null && aircraft.lon != null) {
        setFrozenAircraft({
          id: selectedEntity.id,
          anchor: { lon: aircraft.lon, lat: aircraft.lat },
          aircraft: { ...aircraft },
        });
      }
    }
  }, [selectedEntity, frozenAircraft, getAircraftById, getEntityData]);

  const position = usePopupScreenPosition(activeData?.anchor ?? null);

  useEffect(() => {
    if (!selectedEntity) return;

    skipCloseRef.current = true;
    const timer = window.setTimeout(() => {
      skipCloseRef.current = false;
    }, 150);

    const map = mapRef?.getMap();
    if (!map || (map as { _removed?: boolean })._removed) {
      return () => window.clearTimeout(timer);
    }

    const handleMapClick = () => {
      if (skipCloseRef.current) return;
      selectEntity(selectedEntity.category, null);
    };

    map.on("click", handleMapClick);
    return () => {
      window.clearTimeout(timer);
      if (!(map as { _removed?: boolean })._removed) {
        map.off("click", handleMapClick);
      }
    };
  }, [selectedEntity, mapRef, selectEntity]);

  if (!selectedEntity || !activeData || !position) return null;

  const handleClose = () => selectEntity(selectedEntity.category, null);

  return (
    <Box
      style={{
        left: position.left,
        top: position.top,
      }}
      sx={{
        position: "absolute",
        width: POPUP_WIDTH,
        zIndex: 10,
        pointerEvents: "auto",
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <Box
        sx={{
          bgcolor: "#1d1f20",
          borderRadius: 2,
          overflow: "hidden",
          border: "1px solid rgba(255,255,255,0.1)",
          boxShadow: "0 8px 32px rgba(0,0,0,0.45)",
        }}
      >
        {activeData.category === "airplanes" && (
          <AircraftPopupContent aircraft={activeData.aircraft} onClose={handleClose} />
        )}
        {activeData.category === "airports" && (
          <AirportPopupContent airport={activeData.airport} onClose={handleClose} />
        )}
        {activeData.category === "antennas" && (
          <AntennaPopupContent antenna={activeData.antenna} onClose={handleClose} />
        )}
      </Box>
    </Box>
  );
}
