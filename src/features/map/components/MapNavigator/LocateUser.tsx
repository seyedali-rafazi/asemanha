import { MyLocation } from "@mui/icons-material";
import {
  Box,
  IconButton,
  Tooltip,
  CircularProgress,
  useTheme,
} from "@mui/material";
import { useMap } from "react-map-gl/maplibre";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

const LocateUser = () => {
  const { t } = useTranslation();
  const { current: map } = useMap();
  const [loading, setLoading] = useState(false);
  const theme = useTheme();

  const flyToPosition = (longitude: number, latitude: number) => {
    if (!map) return;
    map.flyTo({
      center: [longitude, latitude],
      zoom: 12,
      speed: 1.5,
      curve: 1,
    });
  };

  const getBrowserPosition = (): Promise<{ latitude: number; longitude: number }> =>
    new Promise((resolve, reject) => {
      if (typeof navigator === "undefined" || !navigator.geolocation) {
        reject(new Error("Geolocation not supported"));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          resolve({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          }),
        (err) => reject(err),
        { enableHighAccuracy: false, timeout: 6000, maximumAge: 300000 }
      );
    });

  const handleLocate = async () => {
    if (!map) return;

    setLoading(true);
    try {
      // Prefer native browser geolocation first (works without any external API).
      const coords = await getBrowserPosition();
      flyToPosition(coords.longitude, coords.latitude);
      setLoading(false);
      return;
    } catch {
      // Fall back to IP-based lookup with a short timeout.
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 6000);
    try {
      const response = await fetch("https://ipapi.co/json/", {
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();

      if (data.latitude && data.longitude) {
        flyToPosition(data.longitude, data.latitude);
      } else {
        toast.error(t("mapTools.locationUnavailable"));
      }
    } catch {
      toast.error(t("mapTools.locationError"));
    } finally {
      window.clearTimeout(timer);
      setLoading(false);
    }
  };

  return (
    <Box>
      <Tooltip title={t("mapTools.locateMe")} placement="left" arrow>
        <IconButton
          onClick={handleLocate}
          disabled={loading}
          size="medium"
          sx={{
            width: 36,
            height: 36,
            borderRadius: "8px",
            color: "text.secondary",
            backgroundColor: "transparent",
            transition: "all 0.2s ease",
            "&:hover": {
              backgroundColor: `${theme.palette.primary.main} !important`,
              color: "white",
              transform: "scale(1.1)",
              borderRadius: "24px",
            },
          }}
        >
          {loading ? (
            <CircularProgress size={18} sx={{ color: "text.secondary" }} />
          ) : (
            <MyLocation fontSize="small" />
          )}
        </IconButton>
      </Tooltip>
    </Box>
  );
};

export default LocateUser;
