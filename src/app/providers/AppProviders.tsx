import type { ReactNode } from "react";
import { BrowserRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { LanguageProvider } from "../../shared/i18n/LanguageContext";
import { persistor, store } from "../../shared/store";
import { queryClient } from "../../shared/services/queryClient";
import { AuthProvider } from "../../features/auth/context/AuthContext";
import { PwaProvider } from "../../features/pwa/context/PwaContext";
import { AircraftProvider } from "../../features/flights/context/AircraftContext";
import { LiveAircraftProvider } from "../../features/telemetry/context/LiveAircraftContext";
import { MapLayersProvider } from "../../features/layers/context/MapLayersContext";
import { SpatialFilterProvider } from "../../features/spatial-filter/context/SpatialFilterContext";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <BrowserRouter>
      <Provider store={store}>
        <PersistGate loading={null} persistor={persistor}>
          <LanguageProvider>
            <PwaProvider>
              <QueryClientProvider client={queryClient}>
                <AuthProvider>
                  <LiveAircraftProvider>
                    <AircraftProvider>
                      <MapLayersProvider>
                        <SpatialFilterProvider>{children}</SpatialFilterProvider>
                      </MapLayersProvider>
                    </AircraftProvider>
                  </LiveAircraftProvider>
                </AuthProvider>
              </QueryClientProvider>
            </PwaProvider>
          </LanguageProvider>
        </PersistGate>
      </Provider>
    </BrowserRouter>
  );
}
