import { AirplanemodeActive } from "@mui/icons-material";
import { Paper, Tooltip, Typography } from "@mui/material";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { formatNumber } from "../../../shared/i18n/formatters";
import { useLanguage } from "../../../shared/i18n/LanguageContext";
import { useMap } from "react-map-gl/maplibre";
import { useLiveAircraftEngine } from "../../telemetry/context/LiveAircraftContext";
import { useMapLayers } from "../../layers/context/MapLayersContext";
import { useSpatialFilter } from "../../spatial-filter/context/SpatialFilterContext";

export default function MapAircraftBadge() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { current: mapRef } = useMap();
  const { getSnapshot } = useLiveAircraftEngine();
  const { isItemVisible } = useMapLayers();
  const { matchesSpatialFilter } = useSpatialFilter();
  const [count, setCount] = useState(0);

  useEffect(() => {
    const map = mapRef?.getMap();
    if (!map) return;

    const recompute = () => {
      const bounds = map.getBounds();
      if (!bounds) return;
      let visible = 0;
      for (const aircraft of getSnapshot()) {
        if (
          isItemVisible("airplanes", aircraft.id) &&
          matchesSpatialFilter(aircraft.lat, aircraft.lon) &&
          bounds.contains([aircraft.lon, aircraft.lat])
        ) {
          visible += 1;
        }
      }
      setCount(visible);
    };

    let lastMoveTs = 0;
    const handleMove = () => {
      const now = performance.now();
      if (now - lastMoveTs < 150) return;
      lastMoveTs = now;
      recompute();
    };

    recompute();
    const interval = window.setInterval(recompute, 1000);
    map.on("move", handleMove);
    map.on("moveend", recompute);

    return () => {
      window.clearInterval(interval);
      map.off("move", handleMove);
      map.off("moveend", recompute);
    };
  }, [mapRef, getSnapshot, isItemVisible, matchesSpatialFilter]);

  return (
    <Tooltip title={t("mapTools.aircraftInView")} placement="left" arrow>
      <Paper
        elevation={4}
        sx={{
          display: "flex",
          flexDirection:'column',
          alignItems: "center",
          justifyContent: "center",
          gap: 0.5,
          minWidth: 36,
          p: 1,
          mb: 1,
          borderRadius: "8px",
          backgroundColor: "background.paper",
          color: "text.secondary",
        }}
      >
        <AirplanemodeActive sx={{ fontSize: 16, transform: "rotate(45deg)" }} />
        <Typography sx={{ fontSize: "0.8rem", fontWeight: 700 }}>
          {formatNumber(count, language)}
        </Typography>
      </Paper>
    </Tooltip>
  );
}
