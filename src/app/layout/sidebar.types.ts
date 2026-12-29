import type { ReactNode } from "react";

export const COLLAPSED_WIDTH = 76;
export const EXPANDED_WIDTH = 364;

export interface SidebarItemConfig {
  id: string;
  textButton: string;
  icon: ReactNode;
  position?: "top" | "bottom";
  section?: "pages" | "tools" | "account" | "system";
  navigate?: string;
  component?: ReactNode;
  onClick?: () => void;
  active?: boolean;
  locked?: boolean;
  /** Routes where this item is enabled. If omitted, enabled on all routes. */
  allowedRoutes?: string[];
  disabledTooltip?: string;
  tooltip?: string;
  variant?: "default" | "auth";
  badgeDot?: boolean;
}

export function isRouteAllowed(
  pathname: string,
  allowedRoutes?: string[]
): boolean {
  if (!allowedRoutes || allowedRoutes.length === 0) return true;
  return allowedRoutes.some((route) =>
    route === "/"
      ? pathname === "/"
      : pathname === route || pathname.startsWith(`${route}/`)
  );
}
