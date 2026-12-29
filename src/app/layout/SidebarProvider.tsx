import { Box } from "@mui/material";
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
import { useLocation, useNavigate } from "react-router-dom";
import { useLanguage } from "../../shared/i18n/LanguageContext";
import { SidebarDrawerPanel } from "./SidebarDrawerPanel";
import { SidebarRail } from "./SidebarRail";
import {
  COLLAPSED_WIDTH,
  EXPANDED_WIDTH,
  isRouteAllowed,
  type SidebarItemConfig,
} from "./sidebar.types";

export { COLLAPSED_WIDTH, EXPANDED_WIDTH, isRouteAllowed };
export type { SidebarItemConfig };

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

interface SidebarProviderProps {
  children: ReactNode;
  config: SidebarItemConfig[];
}

export const SidebarProvider = ({ children, config }: SidebarProviderProps) => {
  const navigate = useNavigate();
  const location = useLocation();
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

  const pageItems = useMemo(
    () =>
      config.filter(
        (item) => (item.position === "top" || !item.position) && item.section === "pages"
      ),
    [config]
  );
  const toolItems = useMemo(
    () =>
      config.filter(
        (item) => (item.position === "top" || !item.position) && item.section !== "pages"
      ),
    [config]
  );
  const bottomItems = useMemo(
    () => config.filter((item) => item.position === "bottom"),
    [config]
  );

  const activeItem = config.find((i) => i.id === activeComponentId);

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
          <SidebarRail
            pageItems={pageItems}
            toolItems={toolItems}
            bottomItems={bottomItems}
            pathname={location.pathname}
            activeComponentId={activeComponentId}
            isRtl={isRtl}
            onItemClick={handleSidebarClick}
          />
          <SidebarDrawerPanel
            isExpanded={isExpanded}
            isRtl={isRtl}
            activeItem={activeItem}
            onClose={closeSidebar}
          />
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
