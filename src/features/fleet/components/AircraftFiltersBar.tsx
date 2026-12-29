import { FilterList, Search } from "@mui/icons-material";
import {
  Box,
  Collapse,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  Slider,
  Stack,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { formatNumber } from "../../../shared/i18n/formatters";
import { useLanguage } from "../../../shared/i18n/LanguageContext";
import type {
  AircraftFilters,
  SortDirection,
  SortField,
} from "../utils/aircraftFilters";

interface AircraftFiltersBarProps {
  filters: AircraftFilters;
  onFiltersChange: (filters: AircraftFilters) => void;
  sortField: SortField;
  sortDirection: SortDirection;
  onSortFieldChange: (field: SortField) => void;
  onSortDirectionChange: (direction: SortDirection) => void;
  airlines: string[];
  aircraftTypes: string[];
  resultCount: number;
  totalCount: number;
}

const filterIconButtonSx = (active: boolean) => ({
  width: 42,
  height: 42,
  flexShrink: 0,
  alignSelf: "center",
  borderRadius: 2,
  border: "1px solid",
  borderColor: active ? "primary.main" : "rgba(255,255,255,0.12)",
  bgcolor: active ? "primary.main" : "rgba(255,255,255,0.06)",
  color: active ? "#fff" : "text.secondary",
  transition: "all 0.2s ease",
  "&:hover": {
    bgcolor: active ? "primary.dark" : "rgba(255,255,255,0.1)",
    borderColor: active ? "primary.dark" : "rgba(255,255,255,0.2)",
  },
  "& .MuiSvgIcon-root": {
    fontSize: 22,
  },
});

export default function AircraftFiltersBar({
  filters,
  onFiltersChange,
  sortField,
  sortDirection,
  onSortFieldChange,
  onSortDirectionChange,
  airlines,
  aircraftTypes,
  resultCount,
  totalCount,
}: AircraftFiltersBarProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const update = (patch: Partial<AircraftFilters>) => {
    onFiltersChange({ ...filters, ...patch });
  };

  const altitudeSlider = (
    <Box>
      <Typography variant="caption" color="text.secondary" gutterBottom>
        {t("fleet.altitudeRange")}
      </Typography>
      <Slider
        value={[filters.minAltitude, filters.maxAltitude]}
        onChange={(_, value) => {
          const [min, max] = value as number[];
          update({ minAltitude: min, maxAltitude: max });
        }}
        min={0}
        max={45000}
        step={1000}
        valueLabelDisplay="auto"
        valueLabelFormat={(v) => `${formatNumber(v, language)} ${t("common.ft")}`}
        sx={{ mt: 1 }}
      />
    </Box>
  );

  const filterSelects = (
    <>
      <FormControl size="small" fullWidth={isMobile} sx={{ minWidth: isMobile ? undefined : 150 }}>
        <InputLabel>{t("fleet.airline")}</InputLabel>
        <Select
          label={t("fleet.airline")}
          value={filters.airline}
          onChange={(e) => update({ airline: e.target.value })}
        >
          <MenuItem value="all">{t("fleet.allAirlines")}</MenuItem>
          {airlines.map((a) => (
            <MenuItem key={a} value={a}>
              {a}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      <FormControl size="small" fullWidth={isMobile} sx={{ minWidth: isMobile ? undefined : 130 }}>
        <InputLabel>{t("fleet.type")}</InputLabel>
        <Select
          label={t("fleet.type")}
          value={filters.aircraftType}
          onChange={(e) => update({ aircraftType: e.target.value })}
        >
          <MenuItem value="all">{t("fleet.allTypes")}</MenuItem>
          {aircraftTypes.map((tItem) => (
            <MenuItem key={tItem} value={tItem}>
              {tItem}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      <FormControl size="small" fullWidth={isMobile} sx={{ minWidth: isMobile ? undefined : 140 }}>
        <InputLabel>{t("fleet.sortBy")}</InputLabel>
        <Select
          label={t("fleet.sortBy")}
          value={sortField}
          onChange={(e) => onSortFieldChange(e.target.value as SortField)}
        >
          <MenuItem value="callsign">{t("fleet.callsign")}</MenuItem>
          <MenuItem value="airline">{t("fleet.airline")}</MenuItem>
          <MenuItem value="altitude">{t("fleet.altitude")}</MenuItem>
          <MenuItem value="speed">{t("fleet.speed")}</MenuItem>
          <MenuItem value="lastUpdate">{t("fleet.lastUpdate")}</MenuItem>
        </Select>
      </FormControl>

      <FormControl size="small" fullWidth={isMobile} sx={{ minWidth: isMobile ? undefined : 110 }}>
        <InputLabel>{t("fleet.order")}</InputLabel>
        <Select
          label={t("fleet.order")}
          value={sortDirection}
          onChange={(e) => onSortDirectionChange(e.target.value as SortDirection)}
        >
          <MenuItem value="asc">{t("fleet.ascending")}</MenuItem>
          <MenuItem value="desc">{t("fleet.descending")}</MenuItem>
        </Select>
      </FormControl>
    </>
  );

  if (isMobile) {
    return (
      <Box
        sx={{
          bgcolor: "#1a1d1f",
          borderRadius: 2.5,
          border: "1px solid rgba(255,255,255,0.08)",
          p: 2,
          mb: 3,
        }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          <TextField
            size="small"
            placeholder={t("fleet.searchMobile")}
            value={filters.search}
            onChange={(e) => update({ search: e.target.value })}
            sx={{ flex: 1, minWidth: 0 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search sx={{ fontSize: 20, color: "text.secondary" }} />
                </InputAdornment>
              ),
            }}
          />
          <Tooltip title={mobileFiltersOpen ? t("fleet.hideFilters") : t("fleet.showFilters")}>
            <IconButton
              onClick={() => setMobileFiltersOpen((v) => !v)}
              aria-label={t("fleet.showFilters")}
              sx={filterIconButtonSx(mobileFiltersOpen)}
            >
              <FilterList />
            </IconButton>
          </Tooltip>
        </Stack>

        <Collapse in={mobileFiltersOpen}>
          <Stack
            spacing={1.5}
            sx={{ mt: 2, pt: 2, borderTop: "1px solid rgba(255,255,255,0.08)" }}
          >
            {filterSelects}
            {altitudeSlider}
          </Stack>
        </Collapse>

        <Typography variant="caption" color="text.secondary" sx={{ mt: 1.5, display: "block" }}>
          {t("fleet.showingCount", {
            result: formatNumber(resultCount, language),
            total: formatNumber(totalCount, language),
          })}
        </Typography>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        bgcolor: "#1a1d1f",
        borderRadius: 2.5,
        border: "1px solid rgba(255,255,255,0.08)",
        p: 2,
        mb: 3,
      }}
    >
      <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
        <TextField
          size="small"
          placeholder={t("fleet.searchDesktop")}
          value={filters.search}
          onChange={(e) => update({ search: e.target.value })}
          sx={{ flex: 1, minWidth: 200 }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Search sx={{ fontSize: 20, color: "text.secondary" }} />
              </InputAdornment>
            ),
          }}
        />

        {filterSelects}

        <Tooltip title={showAdvanced ? t("fleet.hideAltitudeFilter") : t("fleet.showAltitudeFilter")}>
          <IconButton
            onClick={() => setShowAdvanced((v) => !v)}
            aria-label={t("fleet.showAltitudeFilter")}
            sx={filterIconButtonSx(showAdvanced)}
          >
            <FilterList />
          </IconButton>
        </Tooltip>
      </Stack>

      <Collapse in={showAdvanced}>
        <Box sx={{ mt: 2, pt: 2, borderTop: "1px solid rgba(255,255,255,0.08)" }}>
          {altitudeSlider}
        </Box>
      </Collapse>

      <Typography variant="caption" color="text.secondary" sx={{ mt: 1.5, display: "block" }}>
        {t("fleet.showingCount", { result: resultCount, total: totalCount })}
      </Typography>
    </Box>
  );
}
