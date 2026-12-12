import { Close, Lock } from "@mui/icons-material";
import {
  Box,
  Divider,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";
import { useLanguage } from "../../../i18n/LanguageContext";

export const COLLAPSED_WIDTH = 76;
export const EXPANDED_WIDTH = 364;
const PANEL_WIDTH = EXPANDED_WIDTH - COLLAPSED_WIDTH;

export interface SidebarItemConfig {
  id: string;
  textButton: string;
  icon: ReactNode;
  position?: "top" | "bottom";
  section?: "pages" | "tools" | "account" | "system";
  navigate?: string;
  component?: ReactNode;
  onClick?: () => void;
  active?: boolean;
  locked?: boolean;
  /** Routes where this item is enabled. If omitted, enabled on all routes. */
  allowedRoutes?: string[];
  disabledTooltip?: string;
  tooltip?: string;
  variant?: "default" | "auth";
  badgeDot?: boolean;
}

interface SidebarContextValue {
  isExpanded: boolean;
  sidebarWidth: number;
  activeComponentId: string | null;
  openSidebar: (id: string) => void;
  closeSidebar: () => void;
  toggleSidebar: (id: string) => void;
}

const SidebarContext = createContext<SidebarContextValue | null>(null);

export const useSidebar = () => {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider");
  }
  return context;
};

function isRouteAllowed(pathname: string, allowedRoutes?: string[]): boolean {
  if (!allowedRoutes || allowedRoutes.length === 0) return true;
  return allowedRoutes.some((route) =>
    route === "/" ? pathname === "/" : pathname === route || pathname.startsWith(`${route}/`)
  );
}

interface SidebarProviderProps {
  children: ReactNode;
  config: SidebarItemConfig[];
}

export const SidebarProvider = ({ children, config }: SidebarProviderProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const { isRtl } = useLanguage();

  const [isExpanded, setIsExpanded] = useState(false);
  const [activeComponentId, setActiveComponentId] = useState<string | null>(null);

  const openSidebar = useCallback(
    (id: string) => {
      const item = config.find((i) => i.id === id);
      if (!item || !item.component) return;
      if (!isRouteAllowed(location.pathname, item.allowedRoutes)) return;
      setIsExpanded(true);
      setActiveComponentId(id);
    },
    [config, location.pathname]
  );

  const closeSidebar = useCallback(() => {
    setIsExpanded(false);
    setActiveComponentId(null);
  }, []);

  const toggleSidebar = useCallback(
    (id: string) => {
      if (isExpanded && activeComponentId === id) {
        closeSidebar();
      } else {
        openSidebar(id);
      }
    },
    [isExpanded, activeComponentId, closeSidebar, openSidebar]
  );

  // Close an open panel automatically if the user navigates to a route where it is disabled
  useEffect(() => {
    if (!activeComponentId) return;
    const current = config.find((i) => i.id === activeComponentId);
    if (current && !isRouteAllowed(location.pathname, current.allowedRoutes)) {
      setIsExpanded(false);
      setActiveComponentId(null);
    }
  }, [activeComponentId, config, location.pathname]);

  const handleSidebarClick = useCallback(
    (item: SidebarItemConfig) => {
      if (!isRouteAllowed(location.pathname, item.allowedRoutes)) {
        return;
      }
      if (item.onClick) {
        item.onClick();
      } else if (item.navigate) {
        closeSidebar();
        flushSync(() => {
          navigate(item.navigate!);
        });
      } else if (item.component) {
        toggleSidebar(item.id);
      }
    },
    [closeSidebar, location.pathname, navigate, toggleSidebar]
  );

  const pageItems = config.filter(
    (item) => (item.position === "top" || !item.position) && item.section === "pages"
  );
  const toolItems = config.filter(
    (item) => (item.position === "top" || !item.position) && item.section !== "pages"
  );
  const bottomItems = config.filter((item) => item.position === "bottom");

  const activeItem = config.find((i) => i.id === activeComponentId);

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
        const disabled = !isRouteAllowed(location.pathname, item.allowedRoutes);
        const isRouteItem = Boolean(item.navigate);
        const isAuthItem = item.variant === "auth";

        const isRouteActive =
          Boolean(item.navigate) &&
          (location.pathname === item.navigate ||
            (item.navigate !== "/" && location.pathname.startsWith(`${item.navigate}/`)));
        const isPanelActive = !disabled && activeComponentId === item.id;
        const isActive = isRouteActive || isPanelActive || (!disabled && Boolean(item.active));

        const tooltipTitle = disabled
          ? item.disabledTooltip || t("sidebar.onlyOnHome", { item: item.textButton })
          : item.tooltip || "";

        const buttonNode = (
          <ListItemButton
            disabled={disabled}
            onClick={() => handleSidebarClick(item)}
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
            {/* Left pill indicator for active page navigation items */}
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

            {/* Online/signed-in status dot for Auth button */}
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

            {/* Lock indicator for auth-gated items */}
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
              <Tooltip title={tooltipTitle} placement={isRtl ? "left" : "right"} arrow>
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

  const contextValue = useMemo(
    () => ({
      isExpanded,
      sidebarWidth: COLLAPSED_WIDTH,
      activeComponentId,
      openSidebar,
      closeSidebar,
      toggleSidebar,
    }),
    [isExpanded, activeComponentId, openSidebar, closeSidebar, toggleSidebar]
  );

  return (
    <SidebarContext.Provider value={contextValue}>
      <Box sx={{ display: "flex", height: "100%", width: "100%", overflow: "hidden" }}>
        <Box
          sx={{
            width: COLLAPSED_WIDTH,
            flexShrink: 0,
            height: "100%",
            position: "relative",
            zIndex: 1400,
          }}
        >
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
                    onClick={closeSidebar}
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
                  {activeItem.component}
                </Box>
              </>
            )}
          </Box>
        </Box>

        <Box
          component="main"
          sx={{
            flex: 1,
            minWidth: 0,
            height: "100%",
            overflow: "hidden",
            bgcolor: "background.default",
          }}
        >
          {children}
        </Box>
      </Box>
    </SidebarContext.Provider>
  );
};
