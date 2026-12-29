import { Box } from "@mui/material";
import { lazy, memo, Suspense, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import AsemanhaMap from "../features/map/components/AsemanhaMap";
import MapActivityController from "../features/map/components/MapActivityController";
import MapEntitiesLayer from "../features/layers/components/MapEntitiesLayer";
import MapFocusController from "../features/layers/components/MapFocusController";
import MapItemPopup from "../features/layers/components/MapItemPopup/MapItemPopup";
import { useMapLayers } from "../features/layers/context/MapLayersContext";
import { useSpatialFilter } from "../features/spatial-filter/context/SpatialFilterContext";

const SpatialFilterLayer = lazy(
  () => import("../features/spatial-filter/components/SpatialFilterLayer")
);

interface HomePageProps {
  mapActive?: boolean;
}

const HomePage = ({ mapActive = true }: HomePageProps) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { focusEntity } = useMapLayers();
  const { drawTool, hasSpatialFilter } = useSpatialFilter();
  const shouldMountSpatialLayer = Boolean(drawTool || hasSpatialFilter);

  useEffect(() => {
    const aircraftId = searchParams.get("select");
    if (!aircraftId) return;

    focusEntity("airplanes", aircraftId);
    setSearchParams({}, { replace: true });
  }, [searchParams, focusEntity, setSearchParams]);

  return (
    <Box sx={{ width: "100%", height: "100%", position: "relative" }}>
      <AsemanhaMap>
        <MapActivityController active={mapActive} />
        <MapFocusController />
        {shouldMountSpatialLayer && (
          <Suspense fallback={null}>
            <SpatialFilterLayer />
          </Suspense>
        )}
        <MapEntitiesLayer active={mapActive} />
        <Box
          sx={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            zIndex: 5,
            overflow: "hidden",
          }}
        >
          <MapItemPopup />
        </Box>
      </AsemanhaMap>
    </Box>
  );
};

export default memo(HomePage);
