import {
  AirplanemodeActive,
  CellTower,
  Flight,
  Search,
  Visibility,
  VisibilityOff,
} from "@mui/icons-material";
import {
  Box,
  Chip,
  Divider,
  IconButton,
  InputAdornment,
  ListItemButton,
  ListItemText,
  Stack,
  Switch,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useMemo, useRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { formatNumber } from "../../../../i18n/formatters";
import { useLanguage } from "../../../../i18n/LanguageContext";
import type { Aircraft } from "../AircraftLayer/types/Aircraft";
import type { Airport } from "../AirportLayer/types/Airport";
import type { Antenna } from "../AntennaLayer/types/Antenna";
import {
  useMapLayers,
  type LayerCategory,
} from "../../context/MapLayersContext";
import { useLiveAircraftFleetSnapshot } from "../AircraftLayer/context/LiveAircraftContext";

const CATEGORY_CONFIG: Record<
  LayerCategory,
  { label: string; icon: ReactNode; color: string }
> = {
  airplanes: { label: "Airplanes", icon: <AirplanemodeActive fontSize="small" />, color: "#f2fa0a" },
  airports: { label: "Airports", icon: <Flight fontSize="small" />, color: "#60a5fa" },
  antennas: { label: "Antennas", icon: <CellTower fontSize="small" />, color: "#a78bfa" },
};

function getItemLabel(category: LayerCategory, item: Aircraft | Airport | Antenna) {
  if (category === "airplanes") {
    const a = item as Aircraft;
    return { primary: a.callsign, secondary: `${a.airline} · ${a.aircraftType}` };
  }
  if (category === "airports") {
    const a = item as Airport;
    const codes = [a.iata, a.icao].filter(Boolean).join(" / ");
    const location = [a.city, a.country].filter(Boolean).join(", ");
    return {
      primary: a.name,
      secondary: [codes, location].filter(Boolean).join(" · "),
    };
  }
  const a = item as Antenna;
  return {
    primary: a.name,
    secondary: [a.type, a.country || a.operator, a.range_km ? `${a.range_km} km` : ""]
      .filter(Boolean)
      .join(" · "),
  };
}

function matchesSearch(
  category: LayerCategory,
  item: Aircraft | Airport | Antenna,
  query: string
) {
  const q = query.toLowerCase().trim();
  if (!q) return true;
  const { primary, secondary } = getItemLabel(category, item);
  if (
    primary.toLowerCase().includes(q) ||
    secondary.toLowerCase().includes(q) ||
    item.id.toLowerCase().includes(q)
  ) {
    return true;
  }
  if (category === "antennas") {
    const a = item as Antenna;
    return Boolean(
      a.frequency?.toLowerCase().includes(q) ||
        a.operator?.toLowerCase().includes(q)
    );
  }
  return false;
}

export default function LayersPanel() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const {
    activeCategory,
    setActiveCategory,
    categoryEnabled,
    toggleCategory,
    isItemVisible,
    toggleItemVisibility,
    setCategoryItemsVisibility,
    searchQuery,
    setSearchQuery,
    selectedEntity,
    focusEntity,
    airports,
    antennas,
    getEntityData,
  } = useMapLayers();

  // Fleet membership only (~every REST refresh), not 20 Hz animation ticks.
  const liveAirplanes = useLiveAircraftFleetSnapshot();
  const parentRef = useRef<HTMLDivElement>(null);

  const items = useMemo(() => {
    const data =
      activeCategory === "airplanes"
        ? liveAirplanes
        : activeCategory === "airports"
          ? airports
          : antennas;
    return data.filter((item) =>
      matchesSearch(activeCategory, item, searchQuery[activeCategory])
    );
  }, [activeCategory, liveAirplanes, airports, antennas, searchQuery]);

  const visibleCount = useMemo(
    () => items.reduce((acc, item) => acc + (isItemVisible(activeCategory, item.id) ? 1 : 0), 0),
    [items, isItemVisible, activeCategory]
  );

  const selectedData = selectedEntity
    ? getEntityData(selectedEntity.category, selectedEntity.id)
    : null;

  // TanStack Virtual for virtualizing the dynamic items list
  const rowVirtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 52,
    overscan: 6,
  });

  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <ToggleButtonGroup
        value={activeCategory}
        exclusive
        fullWidth
        size="small"
        onChange={(_, value: LayerCategory | null) => {
          if (value) setActiveCategory(value);
        }}
        sx={{ mb: 2 }}
      >
        {(Object.keys(CATEGORY_CONFIG) as LayerCategory[]).map((cat) => (
          <ToggleButton key={cat} value={cat} sx={{ py: 0.75, fontSize: "0.7rem" }}>
            <Stack alignItems="center" spacing={0.25}>
              {CATEGORY_CONFIG[cat].icon}
              <span>{t(`layers.categories.${cat}`)}</span>
            </Stack>
          </ToggleButton>
        ))}
      </ToggleButtonGroup>

      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ mb: 1.5 }}
      >
        <Stack direction="row" alignItems="center" spacing={1}>
          <Switch
            size="small"
            checked={categoryEnabled[activeCategory]}
            onChange={() => toggleCategory(activeCategory)}
          />
          <Typography variant="caption" color="text.secondary">
            {t("layers.showCategory", {
              category: t(`layers.categories.${activeCategory}`),
            })}
          </Typography>
        </Stack>
        <Typography variant="caption" color="text.secondary">
          {formatNumber(visibleCount, language)}/{formatNumber(items.length, language)}
        </Typography>
      </Stack>

      <Stack direction="row" spacing={0.5} sx={{ mb: 1.5 }}>
        <IconButton
          size="small"
          title={t("layers.showAll")}
          onClick={() => setCategoryItemsVisibility(activeCategory, true)}
          sx={{ bgcolor: "grey.A100" }}
        >
          <Visibility fontSize="small" />
        </IconButton>
        <IconButton
          size="small"
          title={t("layers.hideAll")}
          onClick={() => setCategoryItemsVisibility(activeCategory, false)}
          sx={{ bgcolor: "grey.A100" }}
        >
          <VisibilityOff fontSize="small" />
        </IconButton>
      </Stack>

      <TextField
        size="small"
        placeholder={t("layers.searchPlaceholder", {
          category: t(`layers.categories.${activeCategory}`).toLowerCase(),
        })}
        value={searchQuery[activeCategory]}
        onChange={(e) => setSearchQuery(activeCategory, e.target.value)}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <Search sx={{ fontSize: 18, color: "text.secondary" }} />
            </InputAdornment>
          ),
        }}
        sx={{ mb: 1.5 }}
      />

      {items.length === 0 ? (
        <Box sx={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", py: 4 }}>
          <Typography variant="body2" color="text.secondary">
            {t("layers.notFound", {
              category: t(`layers.categories.${activeCategory}`).toLowerCase(),
            })}
          </Typography>
        </Box>
      ) : (
        <Box
          ref={parentRef}
          sx={{
            flex: 1,
            overflowY: "auto",
            overflowX: "hidden",
            mx: -0.5,
            mb: selectedData ? 1 : 0,
            position: "relative",
          }}
        >
          <div
            style={{
              height: `${rowVirtualizer.getTotalSize()}px`,
              width: "100%",
              position: "relative",
            }}
          >
            {rowVirtualizer.getVirtualItems().map((virtualRow) => {
              const item = items[virtualRow.index];
              if (!item) return null;

              const { primary, secondary } = getItemLabel(activeCategory, item);
              const visible = isItemVisible(activeCategory, item.id);
              const isSelected =
                selectedEntity?.category === activeCategory &&
                selectedEntity?.id === item.id;

              return (
                <div
                  key={item.id}
                  data-index={virtualRow.index}
                  ref={rowVirtualizer.measureElement}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    transform: `translateY(${virtualRow.start}px)`,
                    paddingBottom: 4,
                  }}
                >
                  <ListItemButton
                    selected={isSelected}
                    onClick={() => focusEntity(activeCategory, item.id)}
                    sx={{
                      borderRadius: 1.5,
                      py: 0.75,
                      opacity: visible ? 1 : 0.45,
                      border: "1px solid",
                      borderColor: isSelected ? "primary.main" : "transparent",
                    }}
                  >
                    <ListItemText
                      primary={
                        <Typography variant="body2" fontWeight={600} noWrap>
                          {primary}
                        </Typography>
                      }
                      secondary={
                        <Typography variant="caption" color="text.secondary" noWrap>
                          {secondary}
                        </Typography>
                      }
                      sx={{ pr: 1 }}
                    />
                    <IconButton
                      size="small"
                      edge="end"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleItemVisibility(activeCategory, item.id);
                      }}
                      sx={{ color: visible ? "primary.main" : "text.secondary" }}
                    >
                      {visible ? (
                        <Visibility fontSize="small" />
                      ) : (
                        <VisibilityOff fontSize="small" />
                      )}
                    </IconButton>
                  </ListItemButton>
                </div>
              );
            })}
          </div>
        </Box>
      )}

      {selectedData && selectedEntity && (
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
              {CATEGORY_CONFIG[selectedEntity.category].icon}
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
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                  {(selectedData as Aircraft).origin_city} → {(selectedData as Aircraft).destination_city}
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block">
                  {t("layers.alt")}: {(selectedData as Aircraft).altitude_ft != null ? `${formatNumber((selectedData as Aircraft).altitude_ft, language)} ${t("common.ft")}` : "—"} · {(selectedData as Aircraft).speed_kts != null ? formatNumber((selectedData as Aircraft).speed_kts, language) : "—"} {t("common.kts")}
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
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                  {(selectedData as Airport).city} · {t("layers.runways", { count: formatNumber((selectedData as Airport).runways, language) as unknown as number })}
                </Typography>
              </>
            )}
            {selectedEntity.category === "antennas" && (
              <>
                <Typography variant="body2" fontWeight={700}>
                  {(selectedData as Antenna).name}
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block">
                  {(selectedData as Antenna).type} · {(selectedData as Antenna).frequency}
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                  {t("layers.range")}: {formatNumber((selectedData as Antenna).range_km, language)} {t("common.km")} · {(selectedData as Antenna).status}
                </Typography>
              </>
            )}
          </Box>
        </>
      )}
    </Box>
  );
}
