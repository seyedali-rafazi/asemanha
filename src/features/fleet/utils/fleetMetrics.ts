import type { Aircraft } from "../../telemetry/types/aircraft.types";
import type { FleetStats } from "../../telemetry/types/telemetry.types";

export interface FleetMetrics {
  total: number;
  airborne: number;
  onGround: number;
  avgAltitude: number;
  avgSpeed: number;
}

export function computeFleetMetrics(
  allAircraft: Aircraft[],
  responseTotal?: number,
  stats?: FleetStats
): FleetMetrics {
  const totalCount =
    responseTotal ?? (stats?.total_aircraft ?? allAircraft.length);

  if (allAircraft.length > 0) {
    const airborneAircraft = allAircraft.filter(
      (a) => !a.on_ground && (a.altitude_ft ?? 0) > 500
    );
    const onGroundAircraft = allAircraft.filter(
      (a) => a.on_ground || (a.altitude_ft ?? 0) <= 500
    );

    const airborne = stats?.airborne ?? airborneAircraft.length;
    const onGround = stats?.on_ground ?? onGroundAircraft.length;

    const altFlights =
      airborneAircraft.length > 0
        ? airborneAircraft.filter((a) => (a.altitude_ft ?? 0) > 0)
        : allAircraft.filter((a) => (a.altitude_ft ?? 0) > 0);

    const computedAvgAlt =
      altFlights.length > 0
        ? Math.round(
            altFlights.reduce((sum, a) => sum + (a.altitude_ft || 0), 0) /
              altFlights.length
          )
        : 0;
    const avgAltitude = stats?.avg_altitude_ft || computedAvgAlt;

    const spdFlights = allAircraft.filter((a) => (a.speed_kts ?? 0) > 0);
    const computedAvgSpd =
      spdFlights.length > 0
        ? Math.round(
            spdFlights.reduce((sum, a) => sum + (a.speed_kts || 0), 0) /
              spdFlights.length
          )
        : 0;
    const avgSpeed = stats?.avg_speed_kts || computedAvgSpd;

    return {
      total: totalCount,
      airborne,
      onGround,
      avgAltitude,
      avgSpeed,
    };
  }

  return {
    total: stats?.total_aircraft ?? totalCount,
    airborne: stats?.airborne ?? 0,
    onGround: stats?.on_ground ?? 0,
    avgAltitude: stats?.avg_altitude_ft ?? 0,
    avgSpeed: stats?.avg_speed_kts ?? 0,
  };
}
