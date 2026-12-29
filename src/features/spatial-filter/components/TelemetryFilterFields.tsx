import { Public, Search, TravelExplore } from "@mui/icons-material";
import {
  Box,
  InputAdornment,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import { useTranslation } from "react-i18next";
import type {
  FilterFormState,
  GroundStatus,
  SearchScope,
} from "../utils/filterFormState";

const compactFieldSx = {
  "& .MuiInputBase-input": {
    fontSize: "0.82rem",
    py: 0.9,
  },
  "& .MuiInputLabel-root": {
    fontSize: "0.8rem",
  },
};

interface TelemetryFilterFieldsProps {
  form: FilterFormState;
  onUpdateField: <K extends keyof FilterFormState>(
    key: K,
    value: FilterFormState[K]
  ) => void;
}

export function TelemetryFilterFields({
  form,
  onUpdateField,
}: TelemetryFilterFieldsProps) {
  const { t } = useTranslation();

  return (
    <>
      <TextField
        size="small"
        fullWidth
        label={t("filter.callsignLabel")}
        placeholder={t("filter.callsignPlaceholder")}
        value={form.search}
        onChange={(e) => onUpdateField("search", e.target.value)}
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
        onChange={(e) => onUpdateField("airline", e.target.value)}
        sx={compactFieldSx}
      />

      <TextField
        size="small"
        fullWidth
        label={t("filter.aircraftTypeLabel")}
        placeholder={t("filter.aircraftTypePlaceholder")}
        value={form.aircraft_type}
        onChange={(e) => onUpdateField("aircraft_type", e.target.value)}
        sx={compactFieldSx}
      />

      <Stack direction="row" spacing={1}>
        <TextField
          size="small"
          fullWidth
          label={t("filter.originLabel")}
          placeholder={t("filter.originPlaceholder")}
          value={form.origin}
          onChange={(e) => onUpdateField("origin", e.target.value)}
          sx={compactFieldSx}
        />
        <TextField
          size="small"
          fullWidth
          label={t("filter.destinationLabel")}
          placeholder={t("filter.destinationPlaceholder")}
          value={form.destination}
          onChange={(e) => onUpdateField("destination", e.target.value)}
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
          onChange={(e) => onUpdateField("country", e.target.value)}
          sx={compactFieldSx}
        />
        <TextField
          size="small"
          fullWidth
          label={t("filter.squawkLabel")}
          placeholder={t("filter.squawkPlaceholder")}
          value={form.squawk}
          onChange={(e) => onUpdateField("squawk", e.target.value)}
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
            onChange={(e) => onUpdateField("min_altitude", e.target.value)}
            inputProps={{ min: 0, max: 60000, step: 1000 }}
            sx={compactFieldSx}
          />
          <TextField
            size="small"
            fullWidth
            type="number"
            placeholder={t("filter.max")}
            value={form.max_altitude}
            onChange={(e) => onUpdateField("max_altitude", e.target.value)}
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
            onChange={(e) => onUpdateField("min_speed", e.target.value)}
            inputProps={{ min: 0, max: 1000, step: 25 }}
            sx={compactFieldSx}
          />
          <TextField
            size="small"
            fullWidth
            type="number"
            placeholder={t("filter.max")}
            value={form.max_speed}
            onChange={(e) => onUpdateField("max_speed", e.target.value)}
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
            if (value) onUpdateField("groundStatus", value);
          }}
        >
          <ToggleButton value="all" sx={{ py: 0.45, fontSize: "0.72rem" }}>
            {t("common.all")}
          </ToggleButton>
          <ToggleButton value="airborne" sx={{ py: 0.45, fontSize: "0.72rem" }}>
            {t("filter.airborne")}
          </ToggleButton>
          <ToggleButton value="ground" sx={{ py: 0.45, fontSize: "0.72rem" }}>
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
            if (value) onUpdateField("scope", value);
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
    </>
  );
}
