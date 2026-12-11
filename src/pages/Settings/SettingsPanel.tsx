import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import MapIcon from "@mui/icons-material/Map";
import PublicIcon from "@mui/icons-material/Public";
import LockIcon from "@mui/icons-material/Lock";
import AirplanemodeActiveIcon from "@mui/icons-material/AirplanemodeActive";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Divider,
  FormControlLabel,
  Slider,
  Switch,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from "@mui/material";
import { useGlobeProjection } from "../../hooks/useGlobeProjection";
import { MAP_STYLE_OPTIONS, type MapStyleId } from "../../store/mapStyles";
import {
  setAirplaneSize,
  setMapStyleId,
  setShowAirplaneAltitude,
  type MapProjection,
} from "../../store/settingsSlice";
import { useAppDispatch, useAppSelector } from "../../store/hooks";

export default function SettingsPanel() {
  const dispatch = useAppDispatch();
  const { mapStyleId, airplaneSize, showAirplaneAltitude } =
    useAppSelector((state) => state.settings);
  const {
    isHomeRoute,
    isAuthenticated,
    effectiveProjection,
    disabledTooltip,
    setProjection,
  } = useGlobeProjection();

  const handleProjectionChange = (
    _: React.MouseEvent<HTMLElement>,
    value: MapProjection | null
  ) => {
    if (!value) return;
    setProjection(value);
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        Manage map appearance and aircraft display options.
      </Typography>

      <Accordion
        disableGutters
        elevation={0}
        sx={{
          bgcolor: "transparent",
          "&:before": { display: "none" },
          border: "1px solid",
          borderColor: "divider",
          borderRadius: "10px !important",
          overflow: "hidden",
        }}
      >
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <MapIcon fontSize="small" sx={{ mr: 1.5, color: "primary.light" }} />
          <Typography variant="subtitle2">Map Style</Typography>
        </AccordionSummary>
        <AccordionDetails>
          <Typography variant="caption" color="text.secondary" sx={{ mb: 1.5, display: "block" }}>
            Choose the base map tile style.
          </Typography>
          <ToggleButtonGroup
            value={mapStyleId}
            exclusive
            fullWidth
            size="small"
            onChange={(_, value: MapStyleId | null) => {
              if (value) dispatch(setMapStyleId(value));
            }}
            sx={{
              flexWrap: "wrap",
              gap: 0.5,
              // ToggleButtonGroup normally merges adjacent borders (drops left
              // borders / inner radii). That looks broken once buttons wrap into
              // a grid, so give every button its own complete border + radius.
              "& .MuiToggleButtonGroup-grouped": {
                flex: "1 1 45%",
                textTransform: "none",
                fontSize: "0.75rem",
                m: 0,
                border: "1px solid",
                borderColor: "divider",
                borderRadius: "8px",
                "&:not(:first-of-type)": {
                  ml: 0,
                  borderLeft: "1px solid",
                  borderColor: "divider",
                  borderRadius: "8px",
                },
                "&:not(:last-of-type)": {
                  borderRadius: "8px",
                },
                "&.Mui-selected": {
                  borderColor: "primary.main",
                },
              },
            }}
          >
            {MAP_STYLE_OPTIONS.map((style) => (
              <ToggleButton key={style.id} value={style.id}>
                {style.label}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>

          <Divider sx={{ my: 2 }} />

          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1 }}>
            <Typography variant="caption" color="text.secondary">
              Map Projection
            </Typography>
            {!isAuthenticated && (
              <Typography
                variant="caption"
                sx={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 0.4,
                  color: "warning.light",
                  fontSize: "0.7rem",
                }}
              >
                <LockIcon sx={{ fontSize: 12 }} />
                Login for Globe
              </Typography>
            )}
          </Box>
          <Tooltip
            title={!isHomeRoute ? disabledTooltip : ""}
            placement="top"
            arrow
          >
            <Box component="span" sx={{ display: "block" }}>
              <ToggleButtonGroup
                value={effectiveProjection}
                exclusive
                fullWidth
                size="small"
                disabled={!isHomeRoute}
                onChange={handleProjectionChange}
                sx={{
                  gap: 0.5,
                  "& .MuiToggleButtonGroup-grouped": {
                    textTransform: "none",
                    fontSize: "0.75rem",
                    m: 0,
                    border: "1px solid",
                    borderColor: "divider",
                    borderRadius: "8px",
                    gap: 0.5,
                    "&:not(:first-of-type)": {
                      ml: 0,
                      borderLeft: "1px solid",
                      borderColor: "divider",
                      borderRadius: "8px",
                    },
                    "&:not(:last-of-type)": {
                      borderRadius: "8px",
                    },
                    "&.Mui-selected": {
                      borderColor: "primary.main",
                    },
                    "&.Mui-disabled": {
                      opacity: 0.42,
                      cursor: "not-allowed",
                      pointerEvents: "auto",
                    },
                  },
                }}
              >
                <ToggleButton value="mercator">
                  <MapIcon sx={{ fontSize: 15 }} />
                  Flat
                </ToggleButton>
                <ToggleButton value="globe">
                  <PublicIcon sx={{ fontSize: 15 }} />
                  Globe
                  {!isAuthenticated && (
                    <LockIcon sx={{ fontSize: 13, color: "warning.light" }} />
                  )}
                </ToggleButton>
              </ToggleButtonGroup>
            </Box>
          </Tooltip>
        </AccordionDetails>
      </Accordion>

      <Accordion
        disableGutters
        elevation={0}
        sx={{
          bgcolor: "transparent",
          "&:before": { display: "none" },
          border: "1px solid",
          borderColor: "divider",
          borderRadius: "10px !important",
          overflow: "hidden",
        }}
      >
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <AirplanemodeActiveIcon
            fontSize="small"
            sx={{ mr: 1.5, color: "primary.light" }}
          />
          <Typography variant="subtitle2">Airplane Settings</Typography>
        </AccordionSummary>
        <AccordionDetails sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
          <Box>
            <Typography variant="caption" color="text.secondary">
              Icon size: {airplaneSize}px
            </Typography>
            <Slider
              value={airplaneSize}
              onChange={(_, value) =>
                dispatch(setAirplaneSize(value as number))
              }
              min={16}
              max={64}
              step={2}
              valueLabelDisplay="auto"
              size="small"
            />
          </Box>

          <FormControlLabel
            control={
              <Switch
                checked={showAirplaneAltitude}
                onChange={(e) =>
                  dispatch(setShowAirplaneAltitude(e.target.checked))
                }
                size="small"
              />
            }
            label={
              <Typography variant="body2">
                Show altitude labels
              </Typography>
            }
          />
        </AccordionDetails>
      </Accordion>
    </Box>
  );
}
