export interface Antenna {
  id: string;
  name: string;
  type: string;
  lat: number;
  lon: number;
  frequency: string;
  range_km: number;
  operator: string;
  country?: string;
  power?: "HIGH" | "MEDIUM" | "LOW";
  status: "active" | "inactive";
}
