import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { MapStyleId } from "./mapStyles";

export type MapProjection = "mercator" | "globe";

export interface SettingsState {
  mapStyleId: MapStyleId;
  mapProjection: MapProjection;
  airplaneSize: number;
  showAirplaneAltitude: boolean;
}

const initialState: SettingsState = {
  mapStyleId: "balad",
  mapProjection: "mercator",
  airplaneSize: 32,
  showAirplaneAltitude: false,
};

const settingsSlice = createSlice({
  name: "settings",
  initialState,
  reducers: {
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
  setMapStyleId,
  setMapProjection,
  setAirplaneSize,
  setShowAirplaneAltitude,
  toggleShowAirplaneAltitude,
} = settingsSlice.actions;

export default settingsSlice.reducer;
