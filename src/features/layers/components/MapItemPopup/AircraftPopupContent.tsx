import {
  AirplanemodeActive,
  Close,
  Delete,
  Route,
  Speed,
  Terrain,
} from "@mui/icons-material";
import {
  Box,
  Button,
  Chip,
  Divider,
  IconButton,
  Stack,
  Typography,
} from "@mui/material";
import { useTranslation } from "react-i18next";
import { formatDigits, formatNumber } from "../../../../shared/i18n/formatters";
import { useLanguage } from "../../../../shared/i18n/LanguageContext";
import { useAircraft } from "../../../flights/context/AircraftContext";
import AircraftThumb from "../../../flights/components/AircraftThumb";
import { formatHeading } from "../../../telemetry/processors/aircraftMovement";
import type { Aircraft } from "../../../telemetry/types/aircraft.types";
import { POPUP_MUTED, POPUP_TEXT, PopupInfoRow } from "./PopupInfoRow";

export function AircraftPopupContent({
  aircraft,
  onClose,
}: {
  aircraft: Aircraft;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { addTrack, removeTrack, hasTrack } = useAircraft();
  const trackExists = hasTrack(aircraft.id);

  return (
    <>
      <Box sx={{ position: "relative", height: 90 }}>
        <AircraftThumb aircraftType={aircraft.aircraftType} iconSize={110} />
        <Box
          sx={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(to top, rgba(29,31,32,0.9) 0%, transparent 70%)",
          }}
        />
        <IconButton
          size="small"
          onClick={onClose}
          sx={{
            position: "absolute",
            top: 4,
            right: 4,
            bgcolor: "rgba(0,0,0,0.5)",
            color: "#fff",
            p: 0.5,
          }}
        >
          <Close sx={{ fontSize: 16 }} />
        </IconButton>
        <Box sx={{ position: "absolute", bottom: 8, left: 10 }}>
          <Stack direction="row" spacing={0.5} alignItems="center">
            <AirplanemodeActive sx={{ color: "primary.main", fontSize: 16 }} />
            <Typography variant="subtitle2" fontWeight={700} color="#fff">
              {aircraft.callsign}
            </Typography>
            <Chip
              label={aircraft.aircraftType}
              size="small"
              sx={{ height: 18, fontSize: "0.65rem" }}
            />
          </Stack>
          <Typography variant="caption" color="rgba(255,255,255,0.75)">
            {aircraft.airline}
          </Typography>
        </Box>
      </Box>
      <Box sx={{ px: 1.5, py: 1.25 }}>
        <Stack direction="row" spacing={1} mb={1}>
          <Box
            sx={{
              flex: 1,
              p: 0.75,
              borderRadius: 1.5,
              bgcolor: "rgba(255,255,255,0.06)",
              textAlign: "center",
            }}
          >
            <Terrain sx={{ color: "primary.main", fontSize: 14 }} />
            <Typography
              variant="caption"
              display="block"
              fontSize="0.6rem"
              sx={{ color: POPUP_MUTED }}
            >
              {t("popup.alt")}
            </Typography>
            <Typography variant="caption" fontWeight={700} sx={{ color: POPUP_TEXT }}>
              {aircraft?.altitude_ft != null
                ? `${formatNumber(aircraft.altitude_ft, language)} ${t("common.ft")}`
                : "—"}
            </Typography>
          </Box>
          <Box
            sx={{
              flex: 1,
              p: 0.75,
              borderRadius: 1.5,
              bgcolor: "rgba(255,255,255,0.06)",
              textAlign: "center",
            }}
          >
            <Speed sx={{ color: "primary.main", fontSize: 14 }} />
            <Typography
              variant="caption"
              display="block"
              fontSize="0.6rem"
              sx={{ color: POPUP_MUTED }}
            >
              {t("popup.speed")}
            </Typography>
            <Typography variant="caption" fontWeight={700} sx={{ color: POPUP_TEXT }}>
              {aircraft?.speed_kts != null
                ? `${formatNumber(aircraft.speed_kts, language)} ${t("common.kts")}`
                : "—"}
            </Typography>
          </Box>
          <Box
            sx={{
              flex: 1,
              p: 0.75,
              borderRadius: 1.5,
              bgcolor: "rgba(255,255,255,0.06)",
              textAlign: "center",
            }}
          >
            <Route sx={{ color: "primary.main", fontSize: 14 }} />
            <Typography
              variant="caption"
              display="block"
              fontSize="0.6rem"
              sx={{ color: POPUP_MUTED }}
            >
              {t("popup.hdg")}
            </Typography>
            <Typography variant="caption" fontWeight={700} sx={{ color: POPUP_TEXT }}>
              {aircraft?.heading_deg != null
                ? `${formatDigits(formatHeading(aircraft.heading_deg), language)}°`
                : "—"}
            </Typography>
          </Box>
        </Stack>
        <Divider sx={{ mb: 0.75 }} />
        <PopupInfoRow label={t("popup.flightId")} value={aircraft.id} />
        <PopupInfoRow label={t("popup.origin")} value={aircraft.origin_city || "—"} />
        <PopupInfoRow
          label={t("popup.destination")}
          value={aircraft.destination_city || "—"}
        />
        <PopupInfoRow
          label={t("popup.position")}
          value={
            aircraft?.lat != null && aircraft?.lon != null
              ? formatDigits(
                  `${aircraft.lat.toFixed(3)}°, ${aircraft.lon.toFixed(3)}°`,
                  language
                )
              : "—"
          }
        />
        <Button
          fullWidth
          size="small"
          variant={trackExists ? "outlined" : "contained"}
          color={trackExists ? "error" : "primary"}
          startIcon={trackExists ? <Delete /> : <Route />}
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            if (trackExists) {
              removeTrack(aircraft.id);
            } else {
              addTrack(aircraft.id);
            }
          }}
          sx={{ mt: 1.25, py: 0.75, fontWeight: 600 }}
        >
          {trackExists ? t("popup.deleteTrack") : t("popup.drawTrack")}
        </Button>
      </Box>
    </>
  );
}
