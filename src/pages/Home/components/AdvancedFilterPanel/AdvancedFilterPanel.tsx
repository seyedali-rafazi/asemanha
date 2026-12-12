import {
  AirplanemodeActive,
  CropFree,
  CropSquare,
  DeleteOutline,
  FilterAlt,
  FilterCenterFocus,
  PentagonOutlined,
  Public,
  RadioButtonUnchecked,
  RestartAlt,
  Search,
  TravelExplore,
} from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  InputAdornment,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { formatNumber } from "../../../../i18n/formatters";
import { useLanguage } from "../../../../i18n/LanguageContext";
import {
  useLiveAircraftEngine,
  useLiveAircraftFleetSnapshot,
  useLiveAircraftStatus,
  type AdvancedAircraftFilters,
} from "../AircraftLayer/context/LiveAircraftContext";
import {
  useSpatialFilter,
  type SpatialFilterMode,
  type SpatialFilterShape,
  type SpatialShapeType,
} from "../../context/SpatialFilterContext";

type GroundStatus = "all" | "airborne" | "ground";
type SearchScope = "global" | "viewport";

interface FilterFormState {
  search: string;
  airline: string;
  aircraft_type: string;
  origin: string;
  destination: string;
  country: string;
  squawk: string;
  min_altitude: string;
  max_altitude: string;
  min_speed: string;
  max_speed: string;
  groundStatus: GroundStatus;
  scope: SearchScope;
}

const EMPTY_FORM: FilterFormState = {
  search: "",
  airline: "",
  aircraft_type: "",
  origin: "",
  destination: "",
  country: "",
  squawk: "",
  min_altitude: "",
  max_altitude: "",
  min_speed: "",
  max_speed: "",
  groundStatus: "all",
  scope: "global",
};

function filtersToFormState(
  filters: AdvancedAircraftFilters | null
): FilterFormState {
  if (!filters) return EMPTY_FORM;
  return {
    search: filters.search ?? "",
    airline: filters.airline ?? "",
    aircraft_type: filters.aircraft_type ?? "",
    origin: filters.origin ?? "",
    destination: filters.destination ?? "",
    country: filters.country ?? "",
    squawk: filters.squawk ?? "",
    min_altitude:
      filters.min_altitude !== undefined ? String(filters.min_altitude) : "",
    max_altitude:
      filters.max_altitude !== undefined ? String(filters.max_altitude) : "",
    min_speed:
      filters.min_speed !== undefined ? String(filters.min_speed) : "",
    max_speed:
      filters.max_speed !== undefined ? String(filters.max_speed) : "",
    groundStatus:
      filters.on_ground === true
        ? "ground"
        : filters.on_ground === false
          ? "airborne"
          : "all",
    scope: filters.scope ?? "global",
  };
}

function parseOptionalInt(value: string): number | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const parsed = Number.parseInt(trimmed, 10);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function formStateToFilters(form: FilterFormState): AdvancedAircraftFilters {
  const filters: AdvancedAircraftFilters = {
    scope: form.scope,
  };
  if (form.search.trim()) filters.search = form.search.trim();
  if (form.airline.trim()) filters.airline = form.airline.trim();
  if (form.aircraft_type.trim()) filters.aircraft_type = form.aircraft_type.trim();
  if (form.origin.trim()) filters.origin = form.origin.trim();
  if (form.destination.trim()) filters.destination = form.destination.trim();
  if (form.country.trim()) filters.country = form.country.trim();
  if (form.squawk.trim()) filters.squawk = form.squawk.trim();

  const minAlt = parseOptionalInt(form.min_altitude);
  const maxAlt = parseOptionalInt(form.max_altitude);
  if (minAlt !== undefined) filters.min_altitude = minAlt;
  if (maxAlt !== undefined) filters.max_altitude = maxAlt;

  const minSpd = parseOptionalInt(form.min_speed);
  const maxSpd = parseOptionalInt(form.max_speed);
  if (minSpd !== undefined) filters.min_speed = minSpd;
  if (maxSpd !== undefined) filters.max_speed = maxSpd;

  if (form.groundStatus === "airborne") filters.on_ground = false;
  if (form.groundStatus === "ground") filters.on_ground = true;

  return filters;
}

function countActiveFields(filters: AdvancedAircraftFilters | null): number {
  if (!filters) return 0;
  let count = 0;
  if (filters.search) count += 1;
  if (filters.airline) count += 1;
  if (filters.aircraft_type) count += 1;
  if (filters.origin) count += 1;
  if (filters.destination) count += 1;
  if (filters.country) count += 1;
  if (filters.squawk) count += 1;
  if (filters.min_altitude !== undefined || filters.max_altitude !== undefined) {
    count += 1;
  }
  if (filters.min_speed !== undefined || filters.max_speed !== undefined) {
    count += 1;
  }
  if (filters.on_ground !== undefined) count += 1;
  return count;
}

const compactFieldSx = {
  "& .MuiInputBase-input": {
    fontSize: "0.82rem",
    py: 0.9,
  },
  "& .MuiInputLabel-root": {
    fontSize: "0.8rem",
  },
};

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

  const updateField = <K extends keyof FilterFormState>(
    key: K,
    value: FilterFormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    applyAdvancedFilters(formStateToFilters(form));
  };

  const handleReset = () => {
    setForm(EMPTY_FORM);
    clearAdvancedFilters();
    clearShape();
  };

  const formatShapeLabel = (currentShape: SpatialFilterShape): string => {
    if (currentShape.type === "circle") {
      return t("filter.shapeCircleSummary", {
        radius: formatNumber(Math.round(currentShape.radiusKm), language),
      });
    }
    if (currentShape.type === "rectangle") {
      return t("filter.shapeRectSummary");
    }
    return t("filter.shapePolygonSummary", {
      count: formatNumber(currentShape.vertices.length, language) as unknown as number,
    });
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
      {/* Header status row */}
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

      {/* Scrollable Filter Inputs */}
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
          "&::-webkit-scrollbar": {
            width: 6,
          },
          "&::-webkit-scrollbar-track": {
            background: "transparent",
          },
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
          {/* Draw Shape Spatial Filter */}
          <Box
            sx={{
              p: 1.25,
              borderRadius: 2,
              bgcolor: "rgba(255, 255, 255, 0.03)",
              border: "1px solid",
              borderColor:
                drawTool || hasSpatialFilter
                  ? spatialMode === "inside"
                    ? "rgba(56, 189, 248, 0.45)"
                    : "rgba(245, 158, 11, 0.45)"
                  : "rgba(255, 255, 255, 0.08)",
            }}
          >
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              sx={{ mb: 0.9 }}
            >
              <Typography
                variant="caption"
                fontWeight={700}
                color="text.secondary"
                sx={{ fontSize: "0.7rem", letterSpacing: "0.04em" }}
              >
                {t("filter.drawAreaHeader")}
              </Typography>
              {shape && (
                <Chip
                  label={formatShapeLabel(shape)}
                  size="small"
                  onDelete={clearShape}
                  deleteIcon={<DeleteOutline sx={{ fontSize: "14px !important" }} />}
                  sx={{
                    height: 20,
                    fontSize: "0.64rem",
                    fontWeight: 600,
                    bgcolor:
                      spatialMode === "inside"
                        ? "rgba(56, 189, 248, 0.16)"
                        : "rgba(245, 158, 11, 0.16)",
                    color: spatialMode === "inside" ? "#38bdf8" : "#fbbf24",
                    "& .MuiChip-deleteIcon": {
                      color: "inherit",
                      opacity: 0.8,
                      "&:hover": { opacity: 1 },
                    },
                  }}
                />
              )}
            </Stack>

            <ToggleButtonGroup
              value={drawTool}
              exclusive
              fullWidth
              size="small"
              onChange={(_, value: SpatialShapeType | null) => {
                setDrawTool(value);
              }}
              sx={{ mb: 1 }}
            >
              <ToggleButton
                value="circle"
                sx={{ py: 0.5, fontSize: "0.68rem", gap: 0.4, textTransform: "none" }}
              >
                <RadioButtonUnchecked sx={{ fontSize: 14 }} />
                {t("filter.circle")}
              </ToggleButton>
              <ToggleButton
                value="rectangle"
                sx={{ py: 0.5, fontSize: "0.68rem", gap: 0.4, textTransform: "none" }}
              >
                <CropSquare sx={{ fontSize: 14 }} />
                {t("filter.rect")}
              </ToggleButton>
              <ToggleButton
                value="polygon"
                sx={{ py: 0.5, fontSize: "0.68rem", gap: 0.4, textTransform: "none" }}
              >
                <PentagonOutlined sx={{ fontSize: 14 }} />
                {t("filter.polygon")}
              </ToggleButton>
            </ToggleButtonGroup>

            {drawTool && (
              <Typography
                variant="caption"
                sx={{
                  display: "block",
                  mb: 1,
                  px: 0.75,
                  py: 0.5,
                  borderRadius: 1,
                  bgcolor: "rgba(56, 189, 248, 0.12)",
                  color: "#7dd3fc",
                  fontSize: "0.68rem",
                  lineHeight: 1.35,
                }}
              >
                {drawTool === "polygon"
                  ? t("filter.polygonHint")
                  : t("filter.shapeDragHint", {
                      shape: drawTool === "circle" ? t("filter.circle") : t("filter.rect"),
                    })}
              </Typography>
            )}

            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: "block", mb: 0.5, fontSize: "0.68rem" }}
            >
              {t("filter.showItems")}
            </Typography>
            <ToggleButtonGroup
              value={spatialMode}
              exclusive
              fullWidth
              size="small"
              onChange={(_, value: SpatialFilterMode | null) => {
                if (value) setSpatialMode(value);
              }}
            >
              <ToggleButton
                value="inside"
                sx={{
                  py: 0.5,
                  px: 1,
                  fontSize: "0.72rem",
                  gap: 0.5,
                  textTransform: "none",
                  whiteSpace: "nowrap",
                  "&.Mui-selected": {
                    color: "#38bdf8",
                    bgcolor: "rgba(56, 189, 248, 0.14)",
                    borderColor: "rgba(56, 189, 248, 0.5)",
                  },
                }}
              >
                <FilterCenterFocus sx={{ fontSize: 14, flexShrink: 0 }} />
                {t("filter.inside")}
              </ToggleButton>
              <ToggleButton
                value="outside"
                sx={{
                  py: 0.5,
                  px: 1,
                  fontSize: "0.72rem",
                  gap: 0.5,
                  textTransform: "none",
                  whiteSpace: "nowrap",
                  "&.Mui-selected": {
                    color: "#fbbf24",
                    bgcolor: "rgba(245, 158, 11, 0.14)",
                    borderColor: "rgba(245, 158, 11, 0.5)",
                  },
                }}
              >
                <CropFree sx={{ fontSize: 14, flexShrink: 0 }} />
                {t("filter.outside")}
              </ToggleButton>
            </ToggleButtonGroup>
          </Box>

          <TextField
            size="small"
            fullWidth
            label={t("filter.callsignLabel")}
            placeholder={t("filter.callsignPlaceholder")}
            value={form.search}
            onChange={(e) => updateField("search", e.target.value)}
            sx={compactFieldSx}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search sx={{ fontSize: 16, color: "text.secondary" }} />
                </InputAdornment>
              ),
            }}
          />

          <TextField
            size="small"
            fullWidth
            label={t("filter.airlineLabel")}
            placeholder={t("filter.airlinePlaceholder")}
            value={form.airline}
            onChange={(e) => updateField("airline", e.target.value)}
            sx={compactFieldSx}
          />

          <TextField
            size="small"
            fullWidth
            label={t("filter.aircraftTypeLabel")}
            placeholder={t("filter.aircraftTypePlaceholder")}
            value={form.aircraft_type}
            onChange={(e) => updateField("aircraft_type", e.target.value)}
            sx={compactFieldSx}
          />

          <Stack direction="row" spacing={1}>
            <TextField
              size="small"
              fullWidth
              label={t("filter.originLabel")}
              placeholder={t("filter.originPlaceholder")}
              value={form.origin}
              onChange={(e) => updateField("origin", e.target.value)}
              sx={compactFieldSx}
            />
            <TextField
              size="small"
              fullWidth
              label={t("filter.destinationLabel")}
              placeholder={t("filter.destinationPlaceholder")}
              value={form.destination}
              onChange={(e) => updateField("destination", e.target.value)}
              sx={compactFieldSx}
            />
          </Stack>

          <Stack direction="row" spacing={1}>
            <TextField
              size="small"
              fullWidth
              label={t("filter.countryLabel")}
              placeholder={t("filter.countryPlaceholder")}
              value={form.country}
              onChange={(e) => updateField("country", e.target.value)}
              sx={compactFieldSx}
            />
            <TextField
              size="small"
              fullWidth
              label={t("filter.squawkLabel")}
              placeholder={t("filter.squawkPlaceholder")}
              value={form.squawk}
              onChange={(e) => updateField("squawk", e.target.value)}
              sx={compactFieldSx}
            />
          </Stack>

          <Box>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: "block", mb: 0.5, fontSize: "0.72rem" }}
            >
              {t("filter.altitudeLabel")}
            </Typography>
            <Stack direction="row" spacing={1}>
              <TextField
                size="small"
                fullWidth
                type="number"
                placeholder={t("filter.min")}
                value={form.min_altitude}
                onChange={(e) => updateField("min_altitude", e.target.value)}
                inputProps={{ min: 0, max: 60000, step: 1000 }}
                sx={compactFieldSx}
              />
              <TextField
                size="small"
                fullWidth
                type="number"
                placeholder={t("filter.max")}
                value={form.max_altitude}
                onChange={(e) => updateField("max_altitude", e.target.value)}
                inputProps={{ min: 0, max: 60000, step: 1000 }}
                sx={compactFieldSx}
              />
            </Stack>
          </Box>

          <Box>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: "block", mb: 0.5, fontSize: "0.72rem" }}
            >
              {t("filter.speedLabel")}
            </Typography>
            <Stack direction="row" spacing={1}>
              <TextField
                size="small"
                fullWidth
                type="number"
                placeholder={t("filter.min")}
                value={form.min_speed}
                onChange={(e) => updateField("min_speed", e.target.value)}
                inputProps={{ min: 0, max: 1000, step: 25 }}
                sx={compactFieldSx}
              />
              <TextField
                size="small"
                fullWidth
                type="number"
                placeholder={t("filter.max")}
                value={form.max_speed}
                onChange={(e) => updateField("max_speed", e.target.value)}
                inputProps={{ min: 0, max: 1000, step: 25 }}
                sx={compactFieldSx}
              />
            </Stack>
          </Box>

          <Box>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: "block", mb: 0.5, fontSize: "0.72rem" }}
            >
              {t("filter.flightStatus")}
            </Typography>
            <ToggleButtonGroup
              value={form.groundStatus}
              exclusive
              fullWidth
              size="small"
              onChange={(_, value: GroundStatus | null) => {
                if (value) updateField("groundStatus", value);
              }}
            >
              <ToggleButton value="all" sx={{ py: 0.45, fontSize: "0.72rem" }}>
                {t("common.all")}
              </ToggleButton>
              <ToggleButton
                value="airborne"
                sx={{ py: 0.45, fontSize: "0.72rem" }}
              >
                {t("filter.airborne")}
              </ToggleButton>
              <ToggleButton
                value="ground"
                sx={{ py: 0.45, fontSize: "0.72rem" }}
              >
                {t("filter.ground")}
              </ToggleButton>
            </ToggleButtonGroup>
          </Box>

          <Box>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: "block", mb: 0.5, fontSize: "0.72rem" }}
            >
              {t("filter.searchArea")}
            </Typography>
            <ToggleButtonGroup
              value={form.scope}
              exclusive
              fullWidth
              size="small"
              onChange={(_, value: SearchScope | null) => {
                if (value) updateField("scope", value);
              }}
            >
              <ToggleButton
                value="global"
                sx={{ py: 0.45, fontSize: "0.72rem", gap: 0.5 }}
              >
                <Public sx={{ fontSize: 14 }} />
                {t("filter.worldwide")}
              </ToggleButton>
              <ToggleButton
                value="viewport"
                sx={{ py: 0.45, fontSize: "0.72rem", gap: 0.5 }}
              >
                <TravelExplore sx={{ fontSize: 14 }} />
                {t("filter.mapView")}
              </ToggleButton>
            </ToggleButtonGroup>
          </Box>

          {error && (
            <Alert severity="error" sx={{ py: 0, fontSize: "0.75rem" }}>
              {t("filter.fetchError")}
            </Alert>
          )}
        </Stack>
      </Box>

      {/* Footer Actions & Match Count */}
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
