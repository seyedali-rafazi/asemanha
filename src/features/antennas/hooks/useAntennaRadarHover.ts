import { useCallback, useEffect, useRef, useState } from "react";
import type { Antenna } from "../types/antenna.types";

const SWEEP_PERIOD_MS = 2400;
const PULSE_PERIOD_MS = 1800;
const FRAME_INTERVAL_MS = 22; // ~45 FPS smooth radar sweep
const LEAVE_DEBOUNCE_MS = 100;

export interface AntennaRadarHoverState {
  hoveredAntenna: Antenna | null;
  sweepPhase: number;
  pulsePhase: number;
  handleAntennaHover: (antenna: Antenna | null) => void;
}

export function useAntennaRadarHover(
  enabled: boolean
): AntennaRadarHoverState {
  const [hoveredAntenna, setHoveredAntenna] = useState<Antenna | null>(null);
  const [phases, setPhases] = useState({ sweepPhase: 0, pulsePhase: 0 });
  const leaveTimerRef = useRef<number | null>(null);
  const currentIdRef = useRef<string | null>(null);

  const handleAntennaHover = useCallback(
    (antenna: Antenna | null) => {
      if (!enabled) {
        if (currentIdRef.current !== null) {
          currentIdRef.current = null;
          setHoveredAntenna(null);
        }
        return;
      }

      const nextId = antenna?.id ?? null;

      if (leaveTimerRef.current !== null) {
        window.clearTimeout(leaveTimerRef.current);
        leaveTimerRef.current = null;
      }

      if (nextId) {
        if (currentIdRef.current !== nextId) {
          currentIdRef.current = nextId;
          setHoveredAntenna(antenna);
        }
        return;
      }

      if (currentIdRef.current !== null) {
        leaveTimerRef.current = window.setTimeout(() => {
          currentIdRef.current = null;
          setHoveredAntenna(null);
          leaveTimerRef.current = null;
        }, LEAVE_DEBOUNCE_MS);
      }
    },
    [enabled]
  );

  // Clear hover immediately if map becomes inactive or a drawing tool takes over
  useEffect(() => {
    if (!enabled) {
      if (leaveTimerRef.current !== null) {
        window.clearTimeout(leaveTimerRef.current);
        leaveTimerRef.current = null;
      }
      if (currentIdRef.current !== null) {
        currentIdRef.current = null;
        setHoveredAntenna(null);
      }
    }
  }, [enabled]);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (leaveTimerRef.current !== null) {
        window.clearTimeout(leaveTimerRef.current);
        leaveTimerRef.current = null;
      }
    };
  }, []);

  // Run radar sweep rAF loop ONLY while an antenna is hovered
  useEffect(() => {
    if (!enabled || !hoveredAntenna) return;

    let rafId = 0;
    const startTime = performance.now();
    let lastPublish = 0;

    const tick = (now: number) => {
      if (now - lastPublish >= FRAME_INTERVAL_MS) {
        lastPublish = now;
        const elapsed = now - startTime;
        setPhases({
          sweepPhase: (elapsed % SWEEP_PERIOD_MS) / SWEEP_PERIOD_MS,
          pulsePhase: (elapsed % PULSE_PERIOD_MS) / PULSE_PERIOD_MS,
        });
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [enabled, hoveredAntenna]);

  return {
    hoveredAntenna,
    sweepPhase: phases.sweepPhase,
    pulsePhase: phases.pulsePhase,
    handleAntennaHover,
  };
}
