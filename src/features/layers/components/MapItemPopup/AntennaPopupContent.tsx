import { CellTower, Close } from "@mui/icons-material";
import { Box, Chip, IconButton, Stack, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { formatDigits, formatNumber } from "../../../../shared/i18n/formatters";
import { useLanguage } from "../../../../shared/i18n/LanguageContext";
import type { Antenna } from "../../../antennas/types/antenna.types";
import { PopupInfoRow } from "./PopupInfoRow";

export function AntennaPopupContent({
  antenna,
  onClose,
}: {
  antenna: Antenna;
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
          bgcolor: "rgba(124,58,237,0.15)",
          borderBottom: "1px solid",
          borderColor: "divider",
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
          <Box>
            <Stack direction="row" spacing={0.5} alignItems="center" mb={0.5}>
              <CellTower sx={{ color: "#a78bfa", fontSize: 18 }} />
              <Typography color="text.secondary" variant="subtitle2" fontWeight={700}>
                {antenna?.name || t("popup.antenna")}
              </Typography>
            </Stack>
            <Chip
              label={antenna?.type || t("popup.antenna")}
              size="small"
              sx={{
                height: 18,
                fontSize: "0.65rem",
                bgcolor: "#7c3aed",
                color: "#fff",
              }}
            />
          </Box>
          <IconButton size="small" onClick={onClose} sx={{ color: "text.secondary" }}>
            <Close sx={{ fontSize: 16 }} />
          </IconButton>
        </Stack>
      </Box>
      <Box sx={{ px: 1.5, py: 1.25 }}>
        <PopupInfoRow label={t("popup.frequency")} value={antenna?.frequency || "—"} />
        <PopupInfoRow
          label={t("popup.range")}
          value={
            antenna?.range_km != null
              ? `${formatNumber(antenna.range_km, language)} ${t("common.km")}`
              : "—"
          }
        />
        <PopupInfoRow label={t("popup.operator")} value={antenna?.operator || "—"} />
        {antenna?.country && (
          <PopupInfoRow label={t("popup.country")} value={antenna.country} />
        )}
        <PopupInfoRow label={t("popup.status")} value={antenna?.status || "—"} />
        <PopupInfoRow
          label={t("popup.position")}
          value={
            antenna?.lat != null && antenna?.lon != null
              ? formatDigits(
                  `${antenna.lat.toFixed(3)}°, ${antenna.lon.toFixed(3)}°`,
                  language
                )
              : "—"
          }
        />
      </Box>
    </>
  );
}
