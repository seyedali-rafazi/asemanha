import { Close, Flight } from "@mui/icons-material";
import { Box, IconButton, Stack, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { formatDigits, formatNumber } from "../../../../shared/i18n/formatters";
import { useLanguage } from "../../../../shared/i18n/LanguageContext";
import type { Airport } from "../../../airports/types/airport.types";
import { PopupInfoRow } from "./PopupInfoRow";

export function AirportPopupContent({
  airport,
  onClose,
}: {
  airport: Airport;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  return (
    <>
      <Box
        sx={{
          px: 1.5,
          py: 1.25,
          bgcolor: "rgba(25,118,210,0.15)",
          borderBottom: "1px solid",
          borderColor: "divider",
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
          <Box>
            <Stack direction="row" spacing={0.5} alignItems="center" mb={0.5}>
              <Flight sx={{ color: "primary.main", fontSize: 18 }} />
              <Typography color="text.secondary" variant="subtitle2" fontWeight={700}>
                {airport?.name || t("popup.airport")}
              </Typography>
            </Stack>
            <Typography variant="caption" color="text.secondary">
              {[airport?.city, airport?.country].filter(Boolean).join(", ")}
            </Typography>
          </Box>
          <IconButton size="small" onClick={onClose} sx={{ color: "text.secondary" }}>
            <Close sx={{ fontSize: 16 }} />
          </IconButton>
        </Stack>
      </Box>
      <Box sx={{ px: 1.5, py: 1.25 }}>
        <PopupInfoRow label={t("popup.iata")} value={airport?.iata || "—"} />
        <PopupInfoRow label={t("popup.icao")} value={airport?.icao || "—"} />
        <PopupInfoRow
          label={t("popup.elevation")}
          value={
            airport?.elevation_ft != null
              ? `${formatNumber(airport.elevation_ft, language)} ${t("common.ft")}`
              : "—"
          }
        />
        <PopupInfoRow
          label={t("popup.runways")}
          value={
            airport?.runways != null ? formatNumber(airport.runways, language) : "—"
          }
        />
        <PopupInfoRow
          label={t("popup.position")}
          value={
            airport?.lat != null && airport?.lon != null
              ? formatDigits(
                  `${airport.lat.toFixed(3)}°, ${airport.lon.toFixed(3)}°`,
                  language
                )
              : "—"
          }
        />
      </Box>
    </>
  );
}
