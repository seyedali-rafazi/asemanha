import { Close } from "@mui/icons-material";
import { Box, IconButton, Typography } from "@mui/material";
import { Suspense } from "react";
import LazyFallback from "../../shared/components/LazyFallback";
import {
  COLLAPSED_WIDTH,
  EXPANDED_WIDTH,
  type SidebarItemConfig,
} from "./sidebar.types";

const PANEL_WIDTH = EXPANDED_WIDTH - COLLAPSED_WIDTH;

interface SidebarDrawerPanelProps {
  isExpanded: boolean;
  isRtl: boolean;
  activeItem?: SidebarItemConfig;
  onClose: () => void;
}

export function SidebarDrawerPanel({
  isExpanded,
  isRtl,
  activeItem,
  onClose,
}: SidebarDrawerPanelProps) {
  return (
    <Box
      style={{
        left: isRtl ? "auto" : COLLAPSED_WIDTH,
        right: isRtl ? COLLAPSED_WIDTH : "auto",
        transform: isExpanded
          ? "translateX(0)"
          : isRtl
            ? `translateX(${PANEL_WIDTH}px)`
            : `translateX(-${PANEL_WIDTH}px)`,
        boxShadow: isExpanded
          ? isRtl
            ? "-8px 0 32px rgba(0,0,0,0.45)"
            : "8px 0 32px rgba(0,0,0,0.45)"
          : "none",
      }}
      sx={{
        position: "fixed",
        top: 0,
        bottom: 0,
        width: PANEL_WIDTH,
        zIndex: 1,
        display: "flex",
        flexDirection: "column",
        bgcolor: "#1a1d1f",
        borderRight: "1px solid",
        borderColor: "rgba(255, 255, 255, 0.08)",
        visibility: isExpanded ? "visible" : "hidden",
        transition:
          "transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.3s ease, visibility 0.3s",
        pointerEvents: isExpanded ? "auto" : "none",
        overflow: "hidden",
      }}
    >
      {activeItem && (
        <>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              px: 2.5,
              py: 2,
              borderBottom: "1px solid",
              borderColor: "rgba(255, 255, 255, 0.08)",
              flexShrink: 0,
            }}
          >
            <Typography variant="subtitle1" fontWeight={700} color="text.primary">
              {activeItem.textButton}
            </Typography>
            <IconButton
              size="small"
              onClick={onClose}
              sx={{
                color: "text.secondary",
                bgcolor: "rgba(255, 255, 255, 0.06)",
                "&:hover": { bgcolor: "rgba(255, 255, 255, 0.12)" },
              }}
            >
              <Close fontSize="small" />
            </IconButton>
          </Box>
          <Box
            sx={{
              flex: 1,
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              px: 2.5,
              py: 2,
              color: "text.primary",
              minHeight: 0,
            }}
          >
            <Suspense fallback={<LazyFallback fullHeight />}>
              {activeItem.component}
            </Suspense>
          </Box>
        </>
      )}
    </Box>
  );
}
