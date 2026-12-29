import type { IControl, Map as MapLibreMap } from "maplibre-gl";
import { useControl, type ControlPosition } from "react-map-gl/maplibre";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState, type ReactNode } from "react";

interface ControlMargin {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

class ControlBoxHandler implements IControl {
  private _position: ControlPosition;
  private _margin: ControlMargin;
  private _container: HTMLDivElement | null = null;

  constructor(position: ControlPosition, margin: ControlMargin) {
    this._position = position;
    this._margin = margin;
  }

  onAdd(_map: MapLibreMap): HTMLElement {
    void _map;
    this._container = document.createElement("div");
    this._container.className = "maplibregl-ctrl mapboxgl-ctrl";

    const { top, bottom, left, right } = this._margin;
    const marginStyles: Record<ControlPosition, string> = {
      "top-left": `margin: ${top}px 0 0 ${left}px;`,
      "top-right": `margin: ${top}px ${right}px 0 0;`,
      "bottom-left": `margin: 0 0 ${bottom}px ${left}px;`,
      "bottom-right": `margin: 0 ${right}px ${bottom}px 0;`,
    };

    this._container.style.cssText = `
      position: relative;
      z-index: 10;
      background: transparent;
      border: none;
      box-shadow: none;
      padding: 0;
      ${marginStyles[this._position] ?? "margin: 10px;"}
    `;

    return this._container;
  }

  onRemove(): void {
    if (this._container && this._container.parentNode) {
      this._container.parentNode.removeChild(this._container);
    }
    this._container = null;
  }

  getDefaultPosition(): ControlPosition {
    return this._position;
  }

  getContainer(): HTMLDivElement | null {
    return this._container;
  }
}

const MapControlBox = ({
  position = "top-right",
  margin = { top: 10, bottom: 10, left: 10, right: 10 },
  children,
}: {
  position?: ControlPosition;
  margin?: ControlMargin;
  children?: ReactNode;
}) => {
  const controlRef = useRef<ControlBoxHandler | null>(null);
  const [container, setContainer] = useState<HTMLDivElement | null>(null);

  if (!controlRef.current) {
    controlRef.current = new ControlBoxHandler(position, margin);
  }

  useControl(() => controlRef.current!, { position });

  useEffect(() => {
    const ctrl = controlRef.current;
    if (ctrl) {
      setContainer(ctrl.getContainer());
    }
  }, []);

  if (!container) return null;

  return createPortal(children, container);
};

export default MapControlBox;
