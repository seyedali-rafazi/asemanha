import {
  CropFree,
  CropSquare,
  DeleteOutline,
  FilterCenterFocus,
  PentagonOutlined,
  RadioButtonUnchecked,
} from "@mui/icons-material";
import {
  Box,
  Chip,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import { useTranslation } from "react-i18next";
import { formatNumber } from "../../../shared/i18n/formatters";
import { useLanguage } from "../../../shared/i18n/LanguageContext";
import type {
  SpatialFilterMode,
  SpatialFilterShape,
  SpatialShapeType,
} from "../utils/spatialGeometry";

interface SpatialDrawSectionProps {
  drawTool: SpatialShapeType | null;
  onDrawToolChange: (tool: SpatialShapeType | null) => void;
  shape: SpatialFilterShape | null;
  spatialMode: SpatialFilterMode;
  onSpatialModeChange: (mode: SpatialFilterMode) => void;
  hasSpatialFilter: boolean;
  onClearShape: () => void;
}

export function SpatialDrawSection({
  drawTool,
  onDrawToolChange,
  shape,
  spatialMode,
  onSpatialModeChange,
  hasSpatialFilter,
  onClearShape,
}: SpatialDrawSectionProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();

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
            onDelete={onClearShape}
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
        onChange={(_, value: SpatialShapeType | null) => onDrawToolChange(value)}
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
          if (value) onSpatialModeChange(value);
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
  );
}
