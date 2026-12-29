import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { AppLanguage } from "../../../shared/i18n/index";
import type { MapStyleId } from "../../map/utils/mapStyles";

export type MapProjection = "mercator" | "globe";

export interface SettingsState {
  language: AppLanguage;
  mapStyleId: MapStyleId;
  mapProjection: MapProjection;
  airplaneSize: number;
  showAirplaneAltitude: boolean;
}

const initialState: SettingsState = {
  language: "en",
  mapStyleId: "balad",
  mapProjection: "mercator",
  airplaneSize: 32,
  showAirplaneAltitude: false,
};

const settingsSlice = createSlice({
  name: "settings",
  initialState,
  reducers: {
    setLanguage(state, action: PayloadAction<AppLanguage>) {
      state.language = action.payload;
    },
    setMapStyleId(state, action: PayloadAction<MapStyleId>) {
      state.mapStyleId = action.payload;
    },
    setMapProjection(state, action: PayloadAction<MapProjection>) {
      state.mapProjection = action.payload;
    },
    setAirplaneSize(state, action: PayloadAction<number>) {
      state.airplaneSize = action.payload;
    },
    setShowAirplaneAltitude(state, action: PayloadAction<boolean>) {
      state.showAirplaneAltitude = action.payload;
    },
    toggleShowAirplaneAltitude(state) {
      state.showAirplaneAltitude = !state.showAirplaneAltitude;
    },
  },
});

export const {
  setLanguage,
  setMapStyleId,
  setMapProjection,
  setAirplaneSize,
  setShowAirplaneAltitude,
  toggleShowAirplaneAltitude,
} = settingsSlice.actions;

export default settingsSlice.reducer;
