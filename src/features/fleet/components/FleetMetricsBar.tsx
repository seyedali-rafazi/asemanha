import { FlightLand, FlightTakeoff, Speed, Terrain } from "@mui/icons-material";
import { Box, Grid, Skeleton, Stack, Typography } from "@mui/material";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { formatNumber } from "../../../shared/i18n/formatters";
import { useLanguage } from "../../../shared/i18n/LanguageContext";
import type { FleetMetrics } from "../utils/fleetMetrics";

interface MetricCardProps {
  icon: ReactNode;
  label: string;
  value: string;
  loading: boolean;
  skeletonWidth?: number;
  valueColor?: string;
}

function MetricCard({
  icon,
  label,
  value,
  loading,
  skeletonWidth = 60,
  valueColor = "rgba(255,255,255,0.92)",
}: MetricCardProps) {
  return (
    <Box
      sx={{
        p: 2,
        borderRadius: 2,
        bgcolor: "#1d1f20",
        border: "1px solid rgba(255,255,255,0.08)",
      }}
    >
      <Stack direction="row" alignItems="center" spacing={1}>
        {icon}
        <Typography variant="caption" color="text.secondary">
          {label}
        </Typography>
      </Stack>
      {loading ? (
        <Skeleton
          variant="text"
          width={skeletonWidth}
          height={32}
          sx={{ mt: 0.5, bgcolor: "rgba(255,255,255,0.08)" }}
        />
      ) : (
        <Typography variant="h5" fontWeight={700} sx={{ mt: 0.5, color: valueColor }}>
          {value}
        </Typography>
      )}
    </Box>
  );
}

interface FleetMetricsBarProps {
  metrics: FleetMetrics;
  showSkeleton: boolean;
}

export function FleetMetricsBar({ metrics, showSkeleton }: FleetMetricsBarProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();

  return (
    <Grid container spacing={2} sx={{ mb: 3, mt: 1 }}>
      <Grid size={{ xs: 6, sm: 4, md: 2.4 }}>
        <MetricCard
          icon={<FlightTakeoff sx={{ color: "primary.main", fontSize: 18 }} />}
          label={t("fleet.totalFleet")}
          value={formatNumber(metrics.total, language)}
          loading={showSkeleton}
        />
      </Grid>

      <Grid size={{ xs: 6, sm: 4, md: 2.4 }}>
        <MetricCard
          icon={<FlightTakeoff sx={{ color: "#4ade80", fontSize: 18 }} />}
          label={t("fleet.airborne")}
          value={formatNumber(metrics.airborne, language)}
          loading={showSkeleton}
          valueColor="#4ade80"
        />
      </Grid>

      <Grid size={{ xs: 6, sm: 4, md: 2.4 }}>
        <MetricCard
          icon={<FlightLand sx={{ color: "#facc15", fontSize: 18 }} />}
          label={t("fleet.onGround")}
          value={formatNumber(metrics.onGround, language)}
          loading={showSkeleton}
        />
      </Grid>

      <Grid size={{ xs: 6, sm: 6, md: 2.4 }}>
        <MetricCard
          icon={<Terrain sx={{ color: "primary.light", fontSize: 18 }} />}
          label={t("fleet.avgAltitude")}
          value={
            metrics.avgAltitude > 0
              ? `${formatNumber(metrics.avgAltitude, language)} ${t("common.ft")}`
              : "—"
          }
          loading={showSkeleton}
          skeletonWidth={70}
        />
      </Grid>

      <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
        <MetricCard
          icon={<Speed sx={{ color: "primary.light", fontSize: 18 }} />}
          label={t("fleet.avgSpeed")}
          value={
            metrics.avgSpeed > 0
              ? `${formatNumber(metrics.avgSpeed, language)} ${t("common.kts")}`
              : "—"
          }
          loading={showSkeleton}
          skeletonWidth={70}
        />
      </Grid>
    </Grid>
  );
}
