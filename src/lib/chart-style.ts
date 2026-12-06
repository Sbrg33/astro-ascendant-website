/**
 * The visitor's chart drawing: South Indian (signs fixed) or North Indian
 * (houses fixed). Kept in this browser only, and shared by every chart on
 * the page and by the PDF, so switching one switches them all.
 */
import { useSyncExternalStore } from "react";

export type ChartStyle = "south" | "north";

export const CHART_STYLES: readonly { value: ChartStyle; label: string }[] = [
  { value: "south", label: "South Indian" },
  { value: "north", label: "North Indian" },
];

const STORAGE_KEY = "vedacore-charts:chart-style";
const DEFAULT_STYLE: ChartStyle = "south";
const listeners = new Set<() => void>();
let current: ChartStyle | null = null;

export function isChartStyle(value: unknown): value is ChartStyle {
  return value === "south" || value === "north";
}

function readStored(): ChartStyle {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    return isChartStyle(raw) ? raw : DEFAULT_STYLE;
  } catch {
    return DEFAULT_STYLE;
  }
}

/** The chosen style; the default until this browser has picked one. */
export function getChartStyle(): ChartStyle {
  current ??= readStored();
  return current;
}

export function setChartStyle(style: ChartStyle): void {
  current = style;
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, style);
  } catch {
    // Private mode or storage full: the choice still holds for this visit.
  }
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Server render and first paint use the default, then the stored choice takes over. */
export function useChartStyle(): [ChartStyle, (style: ChartStyle) => void] {
  const style = useSyncExternalStore(
    subscribe,
    getChartStyle,
    () => DEFAULT_STYLE,
  );
  return [style, setChartStyle];
}
