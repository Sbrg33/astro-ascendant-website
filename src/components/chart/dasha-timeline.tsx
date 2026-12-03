import { useState } from "react";
import { Switcher } from "@/components/chart/switcher";
import { useChartSession } from "@/components/chart/session";
import { DashaOutline } from "@/components/chart/dasha-outline";

const dashaIntros: Record<string, string> = {
  Vimshottari:
    "Planetary periods, four levels deep. The planet running now steers your life.",
  Chara:
    "Chapters ruled by signs. Today's sign shows the area of life in focus.",
  Sthira:
    "Periods through the fixed signs, read for health and stability.",
};

const DASHA_SYSTEMS = [
  { value: "vimshottari", label: "Vimshottari", depth: 4 },
  { value: "chara", label: "Chara", depth: 2 },
  { value: "sthira", label: "Sthira", depth: 2 },
] as const;

type DashaSystemId = (typeof DASHA_SYSTEMS)[number]["value"];

/** Vimshottari, Chara or Sthira, one at a time; Vimshottari runs four levels deep. */
export function ChartDashaTimelines() {
  const {
    state: { result },
    clock,
  } = useChartSession();
  const [system, setSystem] = useState<DashaSystemId>("vimshottari");
  if (!result) {
    return null;
  }
  const chosen = DASHA_SYSTEMS.find((item) => item.value === system)!;
  return (
    <div>
      <Switcher
        label="Dasha system"
        panelId="dasha-panel"
        value={system}
        onChange={setSystem}
        options={DASHA_SYSTEMS}
        info={dashaIntros[chosen.label]}
      />
      <div id="dasha-panel" role="tabpanel" className="mt-6">
        <DashaOutline
          key={system}
          periods={result.dasha[system]}
          now={clock()}
          birth={result.birth.utcIso}
          depth={chosen.depth}
          label={chosen.label}
        />
      </div>
    </div>
  );
}

/**
 * Vimshottari periods for the KP chart. Same engine and same period maths as
 * the Dasha section, but fed by the KP calculation's own Moon position, so the
 * nakshatra balance follows the KP ayanamsa.
 */
export function ChartKpDashaTimeline() {
  const {
    state: { result },
    clock,
  } = useChartSession();
  if (!result) {
    return null;
  }
  return (
    <DashaOutline
      periods={result.kp.dasha.vimshottari}
      now={clock()}
      birth={result.birth.utcIso}
      depth={4}
      label="KP Vimshottari"
    />
  );
}
