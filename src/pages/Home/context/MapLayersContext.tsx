import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import airportData from "../components/AirportLayer/data/iran_airports.json";
import antennaData from "../components/AntennaLayer/data/iran_antennas.json";
import type { Aircraft } from "../components/AircraftLayer/types/Aircraft";
import type { Airport } from "../components/AirportLayer/types/Airport";
import type { Antenna } from "../components/AntennaLayer/types/Antenna";
import {
  useLiveAircraftEngine,
} from "../components/AircraftLayer/context/LiveAircraftContext";
import { useAirportsQuery, useAntennasQuery } from "../../../hooks/useAircraftQueries";

export type LayerCategory = "airplanes" | "airports" | "antennas";

export type MapEntity = Aircraft | Airport | Antenna;

type ItemVisibility = Record<LayerCategory, Record<string, boolean>>;

interface MapLayersContextValue {
  activeCategory: LayerCategory;
  setActiveCategory: (category: LayerCategory) => void;
  categoryEnabled: Record<LayerCategory, boolean>;
  toggleCategory: (category: LayerCategory) => void;
  itemVisibility: ItemVisibility;
  toggleItemVisibility: (category: LayerCategory, id: string) => void;
  isItemVisible: (category: LayerCategory, id: string) => boolean;
  setCategoryItemsVisibility: (category: LayerCategory, visible: boolean) => void;
  searchQuery: Record<LayerCategory, string>;
  setSearchQuery: (category: LayerCategory, query: string) => void;
  selectedEntity: { category: LayerCategory; id: string } | null;
  selectEntity: (category: LayerCategory, id: string | null) => void;
  focusRequest: { category: LayerCategory; id: string; nonce: number } | null;
  focusEntity: (category: LayerCategory, id: string) => void;
  getEntityData: (category: LayerCategory, id: string) => MapEntity | null;
  getSelectedEntityData: () => MapEntity | null;
  airplanes: Aircraft[];
  airports: Airport[];
  antennas: Antenna[];
}

const MapLayersContext = createContext<MapLayersContextValue | null>(null);

export function MapLayersProvider({ children }: { children: ReactNode }) {
  const { getAircraftById } = useLiveAircraftEngine();

  const [airports, setAirports] = useState<Airport[]>(() => airportData as Airport[]);
  const [antennas, setAntennas] = useState<Antenna[]>(() => antennaData as Antenna[]);

  const airportsQuery = useAirportsQuery();
  const antennasQuery = useAntennasQuery();

  useEffect(() => {
    if (airportsQuery.data && airportsQuery.data.length > 0) {
      setAirports(airportsQuery.data);
    }
  }, [airportsQuery.data]);

  useEffect(() => {
    if (antennasQuery.data && antennasQuery.data.length > 0) {
      setAntennas(antennasQuery.data);
    }
  }, [antennasQuery.data]);

  // O(1) lookup maps for worldwide datasets (9,700+ airports, 11,000+ antennas)
  const airportsById = useMemo(
    () => new Map(airports.map((a) => [a.id, a])),
    [airports]
  );
  const antennasById = useMemo(
    () => new Map(antennas.map((a) => [a.id, a])),
    [antennas]
  );

  const [activeCategory, setActiveCategory] =
    useState<LayerCategory>("airplanes");
  const [categoryEnabled, setCategoryEnabled] = useState<
    Record<LayerCategory, boolean>
  >({
    airplanes: true,
    airports: true,
    antennas: true,
  });

  // Sparse visibility model: default per category + only explicit per-item overrides
  const [categoryDefaultVisible, setCategoryDefaultVisible] = useState<
    Record<LayerCategory, boolean>
  >({
    airplanes: true,
    airports: true,
    antennas: true,
  });
  const [itemVisibility, setItemVisibility] = useState<ItemVisibility>({
    airplanes: {},
    airports: {},
    antennas: {},
  });

  const [searchQuery, setSearchQueryState] = useState<
    Record<LayerCategory, string>
  >({
    airplanes: "",
    airports: "",
    antennas: "",
  });
  const [selectedEntity, setSelectedEntity] = useState<{
    category: LayerCategory;
    id: string;
  } | null>(null);
  const [focusRequest, setFocusRequest] = useState<{
    category: LayerCategory;
    id: string;
    nonce: number;
  } | null>(null);
  const focusNonceRef = useRef(0);

  const toggleCategory = useCallback((category: LayerCategory) => {
    setCategoryEnabled((prev) => ({
      ...prev,
      [category]: !prev[category],
    }));
  }, []);

  const toggleItemVisibility = useCallback(
    (category: LayerCategory, id: string) => {
      setItemVisibility((prev) => {
        const current = prev[category]?.[id] ?? categoryDefaultVisible[category];
        return {
          ...prev,
          [category]: {
            ...prev[category],
            [id]: !current,
          },
        };
      });
    },
    [categoryDefaultVisible]
  );

  const isItemVisible = useCallback(
    (category: LayerCategory, id: string) => {
      if (!categoryEnabled[category]) return false;
      const override = itemVisibility[category]?.[id];
      return override !== undefined ? override : categoryDefaultVisible[category];
    },
    [categoryEnabled, itemVisibility, categoryDefaultVisible]
  );

  const setCategoryItemsVisibility = useCallback(
    (category: LayerCategory, visible: boolean) => {
      setCategoryDefaultVisible((prev) => ({
        ...prev,
        [category]: visible,
      }));
      setItemVisibility((prev) => ({
        ...prev,
        [category]: {},
      }));
    },
    []
  );

  const setSearchQuery = useCallback(
    (category: LayerCategory, query: string) => {
      setSearchQueryState((prev) => ({ ...prev, [category]: query }));
    },
    []
  );

  const getEntityData = useCallback(
    (category: LayerCategory, id: string): MapEntity | null => {
      if (category === "airplanes") {
        return getAircraftById(id) || null;
      }
      if (category === "airports") {
        return airportsById.get(id) ?? null;
      }
      return antennasById.get(id) ?? null;
    },
    [getAircraftById, airportsById, antennasById]
  );

  const selectEntity = useCallback(
    (category: LayerCategory, id: string | null) => {
      setSelectedEntity(id ? { category, id } : null);
      if (id) {
        setActiveCategory(category);
      }
    },
    []
  );

  const focusEntity = useCallback(
    (category: LayerCategory, id: string) => {
      setSelectedEntity({ category, id });
      setActiveCategory(category);
      focusNonceRef.current += 1;
      setFocusRequest({ category, id, nonce: focusNonceRef.current });
    },
    []
  );

  const getSelectedEntityData = useCallback((): MapEntity | null => {
    if (!selectedEntity) return null;
    return getEntityData(selectedEntity.category, selectedEntity.id);
  }, [selectedEntity, getEntityData]);

  const value = useMemo(
    () => ({
      activeCategory,
      setActiveCategory,
      categoryEnabled,
      toggleCategory,
      itemVisibility,
      toggleItemVisibility,
      isItemVisible,
      setCategoryItemsVisibility,
      searchQuery,
      setSearchQuery,
      selectedEntity,
      selectEntity,
      focusRequest,
      focusEntity,
      getEntityData,
      getSelectedEntityData,
      airplanes: [] as Aircraft[],
      airports,
      antennas,
    }),
    [
      activeCategory,
      categoryEnabled,
      toggleCategory,
      itemVisibility,
      toggleItemVisibility,
      isItemVisible,
      setCategoryItemsVisibility,
      searchQuery,
      setSearchQuery,
      selectedEntity,
      selectEntity,
      focusRequest,
      focusEntity,
      getEntityData,
      getSelectedEntityData,
      airports,
      antennas,
    ]
  );

  return (
    <MapLayersContext.Provider value={value}>
      {children}
    </MapLayersContext.Provider>
  );
}

export function useMapLayers() {
  const context = useContext(MapLayersContext);
  if (!context) {
    throw new Error("useMapLayers must be used within a MapLayersProvider");
  }
  return context;
}
