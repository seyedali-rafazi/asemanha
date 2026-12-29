import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import MapIcon from "@mui/icons-material/Map";
import PublicIcon from "@mui/icons-material/Public";
import LockIcon from "@mui/icons-material/Lock";
import TranslateIcon from "@mui/icons-material/Translate";
import AirplanemodeActiveIcon from "@mui/icons-material/AirplanemodeActive";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import InstallMobileIcon from "@mui/icons-material/InstallMobile";
import SystemUpdateAltIcon from "@mui/icons-material/SystemUpdateAlt";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Chip,
  Divider,
  FormControlLabel,
  Slider,
  Switch,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from "@mui/material";
import { useTranslation } from "react-i18next";
import { formatDigits } from "../../../shared/i18n/formatters";
import { useLanguage } from "../../../shared/i18n/LanguageContext";
import type { AppLanguage } from "../../../shared/i18n/index";
import { useGlobeProjection } from "../../map/hooks/useGlobeProjection";
import { MAP_STYLE_OPTIONS, type MapStyleId } from "../../map/utils/mapStyles";
import {
  setAirplaneSize,
  setMapStyleId,
  setShowAirplaneAltitude,
  type MapProjection,
} from "../store/settingsSlice";
import { useAppDispatch, useAppSelector } from "../../../shared/store/hooks";
import { usePwa } from "../../pwa/context/PwaContext";

export default function SettingsPanel() {
  const { t } = useTranslation();
  const { language, switchLanguage } = useLanguage();
  const { isInstalled, needRefresh, promptInstall, applyUpdate } = usePwa();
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

  const handleLanguageChange = (
    _: React.MouseEvent<HTMLElement>,
    value: AppLanguage | null
  ) => {
    if (!value) return;
    switchLanguage(value);
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        {t("settings.description")}
      </Typography>

      <Accordion
        defaultExpanded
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
          <TranslateIcon fontSize="small" sx={{ mr: 1.5, color: "primary.light" }} />
          <Typography variant="subtitle2">{t("settings.language.title")}</Typography>
        </AccordionSummary>
        <AccordionDetails>
          <Typography variant="caption" color="text.secondary" sx={{ mb: 1.5, display: "block" }}>
            {t("settings.language.subtitle")}
          </Typography>
          <ToggleButtonGroup
            value={language}
            exclusive
            fullWidth
            size="small"
            onChange={handleLanguageChange}
            sx={{
              gap: 0.5,
              "& .MuiToggleButtonGroup-grouped": {
                textTransform: "none",
                fontSize: "0.78rem",
                fontWeight: 600,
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
            <ToggleButton value="en">{t("settings.language.en")}</ToggleButton>
            <ToggleButton value="fa">{t("settings.language.fa")}</ToggleButton>
          </ToggleButtonGroup>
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
          <MapIcon fontSize="small" sx={{ mr: 1.5, color: "primary.light" }} />
          <Typography variant="subtitle2">{t("settings.mapStyle.title")}</Typography>
        </AccordionSummary>
        <AccordionDetails>
          <Typography variant="caption" color="text.secondary" sx={{ mb: 1.5, display: "block" }}>
            {t("settings.mapStyle.subtitle")}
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
                {t(`settings.mapStyle.${style.id}`, style.label)}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>

          <Divider sx={{ my: 2 }} />

          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1 }}>
            <Typography variant="caption" color="text.secondary">
              {t("settings.mapStyle.projection")}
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
                {t("settings.mapStyle.loginForGlobe")}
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
                  {t("settings.mapStyle.flat")}
                </ToggleButton>
                <ToggleButton value="globe">
                  <PublicIcon sx={{ fontSize: 15 }} />
                  {t("settings.mapStyle.globe")}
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
          <Typography variant="subtitle2">{t("settings.airplane.title")}</Typography>
        </AccordionSummary>
        <AccordionDetails sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
          <Box>
            <Typography variant="caption" color="text.secondary">
              {t("settings.airplane.iconSize", {
                size: formatDigits(airplaneSize, language),
              })}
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
              valueLabelFormat={(v) => formatDigits(v, language)}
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
                {t("settings.airplane.showAltitude")}
              </Typography>
            }
          />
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
          <InstallMobileIcon
            fontSize="small"
            sx={{ mr: 1.5, color: "primary.light" }}
          />
          <Typography variant="subtitle2">{t("pwa.settingsTitle")}</Typography>
        </AccordionSummary>
        <AccordionDetails sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
          <Typography variant="caption" color="text.secondary">
            {t("pwa.settingsSubtitle")}
          </Typography>

          {isInstalled ? (
            <Chip
              icon={<CheckCircleOutlineIcon sx={{ fontSize: 16 }} />}
              label={t("pwa.alreadyInstalled")}
              color="success"
              variant="outlined"
              size="small"
              sx={{ alignSelf: "flex-start", fontWeight: 600 }}
            />
          ) : (
            <Button
              variant="contained"
              size="small"
              fullWidth
              startIcon={<InstallMobileIcon sx={{ fontSize: 17 }} />}
              onClick={() => {
                void promptInstall();
              }}
              sx={{
                borderRadius: 2,
                textTransform: "none",
                fontWeight: 600,
              }}
            >
              {t("pwa.installNow")}
            </Button>
          )}

          {needRefresh && (
            <Button
              variant="outlined"
              size="small"
              fullWidth
              startIcon={<SystemUpdateAltIcon sx={{ fontSize: 17 }} />}
              onClick={() => {
                void applyUpdate();
              }}
              sx={{
                borderRadius: 2,
                textTransform: "none",
                fontWeight: 600,
              }}
            >
              {t("pwa.updateNow")}
            </Button>
          )}
        </AccordionDetails>
      </Accordion>
    </Box>
  );
}
