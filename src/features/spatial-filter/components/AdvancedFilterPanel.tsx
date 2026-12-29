import {
  AirplanemodeActive,
  FilterAlt,
  RestartAlt,
  Search,
} from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Stack,
  Typography,
} from "@mui/material";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { formatNumber } from "../../../shared/i18n/formatters";
import { useLanguage } from "../../../shared/i18n/LanguageContext";
import {
  useLiveAircraftEngine,
  useLiveAircraftFleetSnapshot,
  useLiveAircraftStatus,
} from "../../telemetry/context/LiveAircraftContext";
import { useSpatialFilter } from "../context/SpatialFilterContext";
import {
  countActiveFields,
  EMPTY_FILTER_FORM,
  filtersToFormState,
  formStateToFilters,
  type FilterFormState,
} from "../utils/filterFormState";
import { SpatialDrawSection } from "./SpatialDrawSection";
import { TelemetryFilterFields } from "./TelemetryFilterFields";

export default function AdvancedFilterPanel() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const {
    advancedFilters,
    hasActiveFilters,
    applyAdvancedFilters,
    clearAdvancedFilters,
  } = useLiveAircraftEngine();
  const { isFilterApplying, error } = useLiveAircraftStatus();
  const liveAirplanes = useLiveAircraftFleetSnapshot();
  const {
    drawTool,
    setDrawTool,
    shape,
    mode: spatialMode,
    setMode: setSpatialMode,
    clearShape,
    hasSpatialFilter,
    matchesSpatialFilter,
  } = useSpatialFilter();

  const [form, setForm] = useState<FilterFormState>(() =>
    filtersToFormState(advancedFilters)
  );

  useEffect(() => {
    setForm(filtersToFormState(advancedFilters));
  }, [advancedFilters]);

  const activeFieldCount = useMemo(
    () => countActiveFields(advancedFilters) + (hasSpatialFilter ? 1 : 0),
    [advancedFilters, hasSpatialFilter]
  );

  const visibleMatchCount = useMemo(() => {
    if (!hasSpatialFilter) return liveAirplanes.length;
    let count = 0;
    for (const ac of liveAirplanes) {
      if (matchesSpatialFilter(ac.lat, ac.lon)) count += 1;
    }
    return count;
  }, [liveAirplanes, hasSpatialFilter, matchesSpatialFilter]);

  const updateField = useCallback(
    <K extends keyof FilterFormState>(key: K, value: FilterFormState[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    applyAdvancedFilters(formStateToFilters(form));
  };

  const handleReset = () => {
    setForm(EMPTY_FILTER_FORM);
    clearAdvancedFilters();
    clearShape();
  };

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      sx={{
        display: "flex",
        flexDirection: "column",
        flex: 1,
        height: "100%",
        minHeight: 0,
        overflow: "hidden",
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ mb: 1, flexShrink: 0 }}
      >
        <Stack direction="row" alignItems="center" spacing={0.75}>
          <FilterAlt sx={{ fontSize: 16, color: "primary.light" }} />
          <Typography variant="caption" fontWeight={700} color="text.secondary">
            {t("filter.header")}
          </Typography>
        </Stack>
        {activeFieldCount > 0 && (
          <Chip
            label={t("filter.activeCount", {
              count: formatNumber(activeFieldCount, language) as unknown as number,
            })}
            size="small"
            color="primary"
            sx={{ height: 18, fontSize: "0.65rem", fontWeight: 700 }}
          />
        )}
      </Stack>

      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          overflowX: "hidden",
          pt: 1,
          pr: 1,
          pb: 1.5,
          scrollbarWidth: "thin",
          scrollbarColor: "rgba(255, 255, 255, 0.28) transparent",
          "&::-webkit-scrollbar": { width: 6 },
          "&::-webkit-scrollbar-track": { background: "transparent" },
          "&::-webkit-scrollbar-thumb": {
            backgroundColor: "rgba(255, 255, 255, 0.24)",
            borderRadius: 3,
          },
          "&::-webkit-scrollbar-thumb:hover": {
            backgroundColor: "rgba(255, 255, 255, 0.4)",
          },
        }}
      >
        <Stack spacing={1.4}>
          <SpatialDrawSection
            drawTool={drawTool}
            onDrawToolChange={setDrawTool}
            shape={shape}
            spatialMode={spatialMode}
            onSpatialModeChange={setSpatialMode}
            hasSpatialFilter={hasSpatialFilter}
            onClearShape={clearShape}
          />
          <TelemetryFilterFields form={form} onUpdateField={updateField} />
          {error && (
            <Alert severity="error" sx={{ py: 0, fontSize: "0.75rem" }}>
              {t("filter.fetchError")}
            </Alert>
          )}
        </Stack>
      </Box>

      <Box sx={{ flexShrink: 0, pt: 1 }}>
        <Divider sx={{ mb: 1.25 }} />
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          sx={{ mb: 1.25 }}
        >
          <Stack direction="row" alignItems="center" spacing={0.5}>
            <AirplanemodeActive sx={{ fontSize: 15, color: "#f2fa0a" }} />
            <Typography variant="caption" color="text.secondary">
              {hasActiveFilters || hasSpatialFilter
                ? t("filter.matchingOnMap")
                : t("filter.activeOnMap")}
            </Typography>
          </Stack>
          <Stack direction="row" alignItems="center" spacing={0.75}>
            {isFilterApplying && <CircularProgress size={12} />}
            <Typography variant="caption" fontWeight={700} color="text.primary">
              {formatNumber(visibleMatchCount, language)}
            </Typography>
          </Stack>
        </Stack>

        <Stack direction="row" spacing={1}>
          <Button
            type="submit"
            variant="contained"
            size="small"
            fullWidth
            disabled={isFilterApplying}
            startIcon={
              isFilterApplying ? (
                <CircularProgress size={14} color="inherit" />
              ) : (
                <Search fontSize="small" />
              )
            }
            sx={{ fontWeight: 700, textTransform: "none", py: 0.85 }}
          >
            {isFilterApplying ? t("filter.filtering") : t("filter.applyFilter")}
          </Button>
          <Button
            type="button"
            variant="outlined"
            size="small"
            color="inherit"
            onClick={handleReset}
            title={t("filter.clearAll")}
            sx={{
              minWidth: 42,
              px: 1.25,
              borderColor: "rgba(255,255,255,0.16)",
              color: "text.secondary",
            }}
          >
            <RestartAlt fontSize="small" />
          </Button>
        </Stack>
      </Box>
    </Box>
  );
}
