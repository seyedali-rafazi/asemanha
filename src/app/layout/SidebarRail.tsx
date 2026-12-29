import { Lock } from "@mui/icons-material";
import {
  Box,
  Divider,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Tooltip,
  Typography,
} from "@mui/material";
import { useTranslation } from "react-i18next";
import {
  COLLAPSED_WIDTH,
  isRouteAllowed,
  type SidebarItemConfig,
} from "./sidebar.types";

interface SidebarRailProps {
  pageItems: SidebarItemConfig[];
  toolItems: SidebarItemConfig[];
  bottomItems: SidebarItemConfig[];
  pathname: string;
  activeComponentId: string | null;
  isRtl: boolean;
  onItemClick: (item: SidebarItemConfig) => void;
}

export function SidebarRail({
  pageItems,
  toolItems,
  bottomItems,
  pathname,
  activeComponentId,
  isRtl,
  onItemClick,
}: SidebarRailProps) {
  const { t } = useTranslation();

  const renderSectionLabel = (label: string) => (
    <Typography
      variant="overline"
      sx={{
        display: "block",
        textAlign: "center",
        fontSize: "0.56rem",
        fontWeight: 700,
        letterSpacing: isRtl ? 0 : "0.09em",
        color: "rgba(255, 255, 255, 0.36)",
        lineHeight: 1.4,
        mb: 0.5,
        userSelect: "none",
      }}
    >
      {label}
    </Typography>
  );

  const renderList = (items: SidebarItemConfig[]) => (
    <List sx={{ px: 0.75, py: 0 }}>
      {items.map((item) => {
        const disabled = !isRouteAllowed(pathname, item.allowedRoutes);
        const isRouteItem = Boolean(item.navigate);
        const isAuthItem = item.variant === "auth";

        const isRouteActive =
          Boolean(item.navigate) &&
          (pathname === item.navigate ||
            (item.navigate !== "/" && pathname.startsWith(`${item.navigate}/`)));
        const isPanelActive = !disabled && activeComponentId === item.id;
        const isActive =
          isRouteActive || isPanelActive || (!disabled && Boolean(item.active));

        const tooltipTitle = disabled
          ? item.disabledTooltip || t("sidebar.onlyOnHome", { item: item.textButton })
          : item.tooltip || "";

        const buttonNode = (
          <ListItemButton
            disabled={disabled}
            onClick={() => onItemClick(item)}
            sx={{
              position: "relative",
              minHeight: 54,
              justifyContent: "center",
              flexDirection: "column",
              px: 0.5,
              py: 0.9,
              borderRadius: 2,
              transition: "all 0.2s ease",
              bgcolor: isActive
                ? isAuthItem
                  ? "rgba(46, 125, 50, 0.18)"
                  : "rgba(25, 118, 210, 0.16)"
                : "transparent",
              border: "1px solid",
              borderColor: isActive
                ? isAuthItem
                  ? "rgba(102, 187, 106, 0.65)"
                  : "rgba(66, 165, 245, 0.6)"
                : isAuthItem
                  ? "rgba(255, 255, 255, 0.1)"
                  : "transparent",
              "&:hover": {
                bgcolor: disabled
                  ? "transparent"
                  : isActive
                    ? isAuthItem
                      ? "rgba(46, 125, 50, 0.24)"
                      : "rgba(25, 118, 210, 0.22)"
                    : "rgba(255, 255, 255, 0.06)",
              },
              "&.Mui-disabled": {
                opacity: 0.34,
                pointerEvents: "auto",
                cursor: "not-allowed",
              },
              color: isActive
                ? isAuthItem
                  ? "#81c784"
                  : "primary.light"
                : "text.secondary",
              "& .MuiSvgIcon-root": {
                fontSize: 21,
                mb: 0.25,
                transition: "color 0.2s ease",
              },
            }}
          >
            {isRouteItem && isRouteActive && !isAuthItem && (
              <Box
                sx={{
                  position: "absolute",
                  left: -5,
                  top: "50%",
                  transform: "translateY(-50%)",
                  width: 3.5,
                  height: 24,
                  borderRadius: "0 4px 4px 0",
                  bgcolor: "primary.light",
                }}
              />
            )}

            {item.badgeDot && (
              <Box
                sx={{
                  position: "absolute",
                  top: 7,
                  right: 10,
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  bgcolor: "#4caf50",
                  border: "1.5px solid #16181a",
                }}
              />
            )}

            {item.locked && !disabled && (
              <Lock
                sx={{
                  position: "absolute",
                  top: 6,
                  right: 7,
                  fontSize: "12px !important",
                  mb: "0 !important",
                  color: "warning.light",
                }}
              />
            )}

            {item.icon}

            <ListItemText
              primary={item.textButton}
              primaryTypographyProps={{
                variant: "caption",
                fontWeight: isActive || isAuthItem ? 700 : 500,
                fontSize: "0.64rem",
                color: "inherit",
                lineHeight: 1.2,
              }}
              sx={{ m: 0, textAlign: "center" }}
            />
          </ListItemButton>
        );

        return (
          <ListItem key={item.id} disablePadding sx={{ display: "block", mb: 0.6 }}>
            {tooltipTitle ? (
              <Tooltip
                title={tooltipTitle}
                placement={isRtl ? "left" : "right"}
                arrow
              >
                <Box component="span" sx={{ display: "block" }}>
                  {buttonNode}
                </Box>
              </Tooltip>
            ) : (
              buttonNode
            )}
          </ListItem>
        );
      })}
    </List>
  );

  return (
    <Box
      sx={{
        position: "relative",
        zIndex: 2,
        width: COLLAPSED_WIDTH,
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        overflowY: "auto",
        overflowX: "hidden",
        scrollbarWidth: "none",
        "&::-webkit-scrollbar": { display: "none" },
        py: 1.75,
        bgcolor: "#16181a",
        borderRight: "1px solid",
        borderColor: "rgba(255, 255, 255, 0.08)",
      }}
    >
      <Box>
        {pageItems.length > 0 && (
          <Box>
            {renderSectionLabel(t("sidebar.sections.pages"))}
            {renderList(pageItems)}
          </Box>
        )}

        {pageItems.length > 0 && toolItems.length > 0 && (
          <Divider
            sx={{
              my: 1.25,
              mx: 1.5,
              borderColor: "rgba(255, 255, 255, 0.08)",
            }}
          />
        )}

        {toolItems.length > 0 && (
          <Box>
            {renderSectionLabel(t("sidebar.sections.map"))}
            {renderList(toolItems)}
          </Box>
        )}
      </Box>

      <Box>
        <Divider
          sx={{
            mb: 1.25,
            mx: 1.5,
            borderColor: "rgba(255, 255, 255, 0.08)",
          }}
        />
        {renderSectionLabel(t("sidebar.sections.account"))}
        {renderList(bottomItems)}
      </Box>
    </Box>
  );
}
