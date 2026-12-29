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
import { formatNumber } from "../../../shared/i18n/formatters";
import { useLanguage } from "../../../shared/i18n/LanguageContext";
import {
  useMapLayers,
  type LayerCategory,
} from "../context/MapLayersContext";
import { useLiveAircraftFleetSnapshot } from "../../telemetry/context/LiveAircraftContext";
import { getLayerItemLabel, matchesLayerSearch } from "../utils/layerSearch";
import { SelectedEntitySummary } from "./SelectedEntitySummary";

const CATEGORY_CONFIG: Record<
  LayerCategory,
  { label: string; icon: ReactNode; color: string }
> = {
  airplanes: {
    label: "Airplanes",
    icon: <AirplanemodeActive fontSize="small" />,
    color: "#f2fa0a",
  },
  airports: {
    label: "Airports",
    icon: <Flight fontSize="small" />,
    color: "#60a5fa",
  },
  antennas: {
    label: "Antennas",
    icon: <CellTower fontSize="small" />,
    color: "#a78bfa",
  },
};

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
      matchesLayerSearch(activeCategory, item, searchQuery[activeCategory])
    );
  }, [activeCategory, liveAirplanes, airports, antennas, searchQuery]);

  const visibleCount = useMemo(
    () =>
      items.reduce(
        (acc, item) => acc + (isItemVisible(activeCategory, item.id) ? 1 : 0),
        0
      ),
    [items, isItemVisible, activeCategory]
  );

  const selectedData = selectedEntity
    ? getEntityData(selectedEntity.category, selectedEntity.id)
    : null;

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
        <Box
          sx={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            py: 4,
          }}
        >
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

              const { primary, secondary } = getLayerItemLabel(activeCategory, item);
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
        <SelectedEntitySummary
          selectedEntity={selectedEntity}
          selectedData={selectedData}
          categoryIcon={CATEGORY_CONFIG[selectedEntity.category].icon}
        />
      )}
    </Box>
  );
}
