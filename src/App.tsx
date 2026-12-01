import { lazy, Suspense, type ReactNode } from "react";
import {
  AirplanemodeActive,
  HomeOutlined,
  Layers,
  Route as RouteIcon,
  Settings,
} from "@mui/icons-material";
import {
  Box,
  CircularProgress,
  createTheme,
  CssBaseline,
  ThemeProvider,
} from "@mui/material";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Provider } from "react-redux";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { store } from "./store";
import { queryClient } from "./services/queryClient";
import AppShell from "./components/layout/AppShell";
import { SidebarProvider } from "./components/utils/Sidebar/SidebarProvider";
import { AircraftProvider } from "./pages/Home/components/AircraftLayer/context/AircraftContext";
import { LiveAircraftProvider } from "./pages/Home/components/AircraftLayer/context/LiveAircraftContext";
import { MapLayersProvider } from "./pages/Home/context/MapLayersContext";

const SettingsPanel = lazy(() => import("./pages/Settings/SettingsPanel"));
const TracksPanel = lazy(
  () => import("./pages/Home/components/AircraftLayer/components/TracksPanel/TracksPanel")
);
const LayersPanel = lazy(
  () => import("./pages/Home/components/LayersPanel/LayersPanel")
);
const AircraftListPage = lazy(() => import("./pages/Aircraft/AircraftListPage"));
const AircraftDetailPage = lazy(() => import("./pages/Aircraft/AircraftDetailPage"));

function LazyFallback({ fullHeight = false }: { fullHeight?: boolean }) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        height: fullHeight ? "100%" : 120,
      }}
    >
      <CircularProgress size={24} />
    </Box>
  );
}

function withSuspense(node: ReactNode, fullHeight = false) {
  return <Suspense fallback={<LazyFallback fullHeight={fullHeight} />}>{node}</Suspense>;
}

const theme = createTheme({
  palette: {
    mode: "dark",
    background: {
      default: "#0f1113",
      paper: "#1d1f20",
    },
    primary: {
      main: "#1976d2",
      light: "#42a5f5",
    },
    divider: "rgba(255, 255, 255, 0.08)",
    text: {
      primary: "rgba(255, 255, 255, 0.92)",
      secondary: "rgba(255, 255, 255, 0.55)",
    },
    grey: { A100: "#2a2d30" },
  },
  shape: {
    borderRadius: 10,
  },
  transitions: {
    easing: {
      easeInOut: "cubic-bezier(0.4, 0, 0.2, 1)",
    },
  },
});

const sidebarConfig = [
  {
    id: "home",
    textButton: "Home",
    position: "top",
    navigate: "/",
    icon: <HomeOutlined />,
  },
  {
    id: "airplane",
    textButton: "Airplane",
    position: "top",
    navigate: "/airplane",
    icon: <AirplanemodeActive />,
  },
  {
    id: "layers",
    textButton: "Layers",
    position: "top",
    component: withSuspense(<LayersPanel />),
    icon: <Layers />,
  },
  {
    id: "tracks",
    textButton: "Tracks",
    position: "top",
    component: withSuspense(<TracksPanel />),
    icon: <RouteIcon />,
  },
  {
    id: "setting",
    textButton: "Setting",
    component: withSuspense(<SettingsPanel />),
    position: "bottom",
    icon: <Settings />,
  },
];

export default function App() {
  return (
    <BrowserRouter>
      <Toaster richColors position="top-right" />
      <CssBaseline />
      <ThemeProvider theme={theme}>
        <QueryClientProvider client={queryClient}>
          <Provider store={store}>
            <LiveAircraftProvider>
              <AircraftProvider>
                <MapLayersProvider>
                  <SidebarProvider config={sidebarConfig}>
                    <Routes>
                      <Route element={<AppShell />}>
                        <Route index element={null} />
                        <Route
                          path="airplane"
                          element={withSuspense(<AircraftListPage />, true)}
                        />
                        <Route
                          path="airplane/:id"
                          element={withSuspense(<AircraftDetailPage />, true)}
                        />
                      </Route>
                    </Routes>
                  </SidebarProvider>
                </MapLayersProvider>
              </AircraftProvider>
            </LiveAircraftProvider>
          </Provider>
        </QueryClientProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
