import { Box, Chip, Divider, Stack, Typography } from "@mui/material";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { formatNumber } from "../../../shared/i18n/formatters";
import { useLanguage } from "../../../shared/i18n/LanguageContext";
import type { Aircraft } from "../../telemetry/types/aircraft.types";
import type { Airport } from "../../airports/types/airport.types";
import type { Antenna } from "../../antennas/types/antenna.types";
import type { LayerCategory, MapEntity } from "../context/MapLayersContext";

interface SelectedEntitySummaryProps {
  selectedEntity: { category: LayerCategory; id: string };
  selectedData: MapEntity;
  categoryIcon: ReactNode;
}

export function SelectedEntitySummary({
  selectedEntity,
  selectedData,
  categoryIcon,
}: SelectedEntitySummaryProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();

  return (
    <>
      <Divider sx={{ mb: 1 }} />
      <Box
        sx={{
          p: 1.5,
          borderRadius: 2,
          bgcolor: "grey.A100",
          border: "1px solid",
          borderColor: "divider",
        }}
      >
        <Stack direction="row" alignItems="center" spacing={0.5} mb={1}>
          {categoryIcon}
          <Typography variant="caption" fontWeight={700} color="text.secondary">
            {t("layers.selected")}
          </Typography>
          <Chip
            label={selectedEntity.id}
            size="small"
            sx={{ height: 18, fontSize: "0.6rem", ml: "auto" }}
          />
        </Stack>

        {selectedEntity.category === "airplanes" && (
          <>
            <Typography variant="body2" fontWeight={700}>
              {(selectedData as Aircraft).callsign}
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block">
              {(selectedData as Aircraft).airline}
            </Typography>
            <Typography
              variant="caption"
              color="text.secondary"
              display="block"
              sx={{ mt: 0.5 }}
            >
              {(selectedData as Aircraft).origin_city} →{" "}
              {(selectedData as Aircraft).destination_city}
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block">
              {t("layers.alt")}:{" "}
              {(selectedData as Aircraft).altitude_ft != null
                ? `${formatNumber((selectedData as Aircraft).altitude_ft, language)} ${t("common.ft")}`
                : "—"}{" "}
              ·{" "}
              {(selectedData as Aircraft).speed_kts != null
                ? formatNumber((selectedData as Aircraft).speed_kts, language)
                : "—"}{" "}
              {t("common.kts")}
            </Typography>
          </>
        )}

        {selectedEntity.category === "airports" && (
          <>
            <Typography variant="body2" fontWeight={700}>
              {(selectedData as Airport).name}
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block">
              {(selectedData as Airport).iata} / {(selectedData as Airport).icao}
            </Typography>
            <Typography
              variant="caption"
              color="text.secondary"
              display="block"
              sx={{ mt: 0.5 }}
            >
              {(selectedData as Airport).city} ·{" "}
              {t("layers.runways", {
                count: formatNumber(
                  (selectedData as Airport).runways,
                  language
                ) as unknown as number,
              })}
            </Typography>
          </>
        )}

        {selectedEntity.category === "antennas" && (
          <>
            <Typography variant="body2" fontWeight={700}>
              {(selectedData as Antenna).name}
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block">
              {(selectedData as Antenna).type} ·{" "}
              {(selectedData as Antenna).frequency}
            </Typography>
            <Typography
              variant="caption"
              color="text.secondary"
              display="block"
              sx={{ mt: 0.5 }}
            >
              {t("layers.range")}:{" "}
              {formatNumber((selectedData as Antenna).range_km, language)}{" "}
              {t("common.km")} · {(selectedData as Antenna).status}
            </Typography>
          </>
        )}
      </Box>
    </>
  );
}
