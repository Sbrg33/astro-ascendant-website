import type { ChartDashaPeriod, ChartDivision } from "./chart";
import { findCurrentPeriodIndex } from "./dasha-time";
import { bodyShortName, formatLongitude, SIGNS, signShortName } from "./zodiac";

/** Fixed South Indian rasi boxes, clockwise from Pisces at top-left. */
const SOUTH_INDIAN_LAYOUT = [
  { sign: "Pisces", area: "pisces" },
  { sign: "Aries", area: "aries" },
  { sign: "Taurus", area: "taurus" },
  { sign: "Gemini", area: "gemini" },
  { sign: "Cancer", area: "cancer" },
  { sign: "Leo", area: "leo" },
  { sign: "Virgo", area: "virgo" },
  { sign: "Libra", area: "libra" },
  { sign: "Scorpio", area: "scorpio" },
  { sign: "Sagittarius", area: "sagittarius" },
  { sign: "Capricorn", area: "capricorn" },
  { sign: "Aquarius", area: "aquarius" },
] as const;

export const SOUTH_INDIAN_GRID_TEMPLATE = `
"pisces aries taurus gemini"
"aquarius center center cancer"
"capricorn center center leo"
"sagittarius scorpio libra virgo"
`;

export interface DivisionOccupant {
  body: string;
  short: string;
  degree: string;
  retrograde: boolean;
  isLagna: boolean;
}

export interface DivisionCell {
  sign: string;
  area: string;
  signShort: string;
  house: number | null;
  isLagna: boolean;
  occupants: DivisionOccupant[];
}

export interface DivisionView {
  division: number;
  title: string;
  lagnaSign: string;
  lagnaDegree: string;
  cells: DivisionCell[];
  /** Screen-reader description of the whole chart. */
  label: string;
}

export interface DivisionViewInput {
  readonly lagna: {
    readonly sign: string;
    readonly longitude: number | null;
  };
  readonly division: ChartDivision;
}

/**
 * Sign-fixed South Indian chart: twelve rasi boxes stay in place, lagna
 * and planets sit in the sign they occupy. House numbers are counted
 * from the lagna sign when the division includes house data.
 */
export function buildDivisionView({
  lagna,
  division,
}: DivisionViewInput): DivisionView {
  const lagnaHouse = division.houses.find((house) => house.number === 1);
  const lagnaSign =
    division.division === 1 ? lagna.sign : (lagnaHouse?.sign ?? lagna.sign);
  const lagnaDegree =
    division.division === 1
      ? formatLongitude(lagna.longitude)
      : formatLongitude(division.lagna?.longitude ?? lagnaHouse?.cusp);

  const cells = SOUTH_INDIAN_LAYOUT.map((slot) => {
    const house = division.houses.find((entry) => entry.sign === slot.sign);
    const occupants: DivisionOccupant[] = division.placements
      .filter((planet) => planet.sign === slot.sign)
      .sort(
        (a, b) =>
          (a.longitude ?? Number.POSITIVE_INFINITY) -
          (b.longitude ?? Number.POSITIVE_INFINITY),
      )
      .map((planet) => ({
        body: planet.body,
        short: bodyShortName(planet.body),
        degree: formatLongitude(planet.longitude),
        retrograde: planet.state === "Retrograde",
        isLagna: false,
      }));

    if (slot.sign === lagnaSign) {
      occupants.unshift({
        body: "Lagna",
        short: "As",
        degree: lagnaDegree,
        retrograde: false,
        isLagna: true,
      });
    }

    return {
      sign: slot.sign,
      area: slot.area,
      signShort: signShortName(slot.sign),
      house: house?.number ?? (slot.sign === lagnaSign ? 1 : null),
      isLagna: slot.sign === lagnaSign,
      occupants,
    };
  });

  const title = divisionTitle(division.division);
  return {
    division: division.division,
    title,
    lagnaSign,
    lagnaDegree,
    cells,
    label: describeDivisionView({ title, lagnaSign, lagnaDegree, cells }),
  };
}

/**
 * North Indian chart: the twelve houses stay in place (house 1 in the top
 * diamond, then counter-clockwise) and the signs turn with the lagna. Each
 * entry is a house's label centre as fractions of the square's side.
 * Geometry from the VedaCore pyjhora web chart (web/components/ChartSvg.tsx).
 */
export const NORTH_INDIAN_HOUSE_CENTERS: Readonly<
  Record<number, readonly [x: number, y: number]>
> = {
  1: [0.5, 0.27],
  2: [0.25, 0.13],
  3: [0.13, 0.27],
  4: [0.27, 0.5],
  5: [0.13, 0.73],
  6: [0.25, 0.88],
  7: [0.5, 0.73],
  8: [0.75, 0.88],
  9: [0.88, 0.73],
  10: [0.73, 0.5],
  11: [0.88, 0.27],
  12: [0.75, 0.13],
};

/** Houses 1, 4, 7 and 10 are the large central diamonds; the rest are corner triangles. */
export function isNorthIndianKendra(house: number): boolean {
  return house % 3 === 1;
}

export interface NorthIndianHouse {
  house: number;
  /** 1 for Aries through 12 for Pisces, the number a North Indian chart prints. */
  signNumber: number;
  cell: DivisionCell;
  /** Label centre as fractions of the chart's side. */
  x: number;
  y: number;
}

/**
 * The same cells in North Indian order, house 1 first. Houses count whole
 * signs from the lagna sign, so every division gets all twelve.
 */
export function northIndianHouses(view: DivisionView): NorthIndianHouse[] {
  const lagnaIndex = (SIGNS as readonly string[]).indexOf(view.lagnaSign);
  const start = lagnaIndex === -1 ? 0 : lagnaIndex;
  return Array.from({ length: 12 }, (_, offset) => {
    const house = offset + 1;
    const signIndex = (start + offset) % 12;
    const sign = SIGNS[signIndex];
    const cell = view.cells.find((entry) => entry.sign === sign)!;
    const [x, y] = NORTH_INDIAN_HOUSE_CENTERS[house];
    return { house, signNumber: signIndex + 1, cell, x, y };
  });
}

/**
 * The sixteen Parashari vargas the server calculates, with what each is
 * traditionally read for. `fine` marks the charts whose lagna changes sign
 * within minutes, so they need a birth time accurate to the minute.
 */
export const VARGAS = [
  { division: 1, name: "Rashi", reading: "The sky at your birth: where each planet sat and which sign was rising." },
  { division: 2, name: "Hora", reading: "Read for wealth and resources." },
  { division: 3, name: "Drekkana", reading: "Read for siblings, courage and initiative." },
  { division: 4, name: "Chaturthamsha", reading: "Read for home, property and fixed assets." },
  { division: 7, name: "Saptamsha", reading: "Read for children and creativity." },
  { division: 9, name: "Navamsha", reading: "Read for marriage and for a planet's true strength." },
  { division: 10, name: "Dashamsha", reading: "Read for career, status and public life." },
  { division: 12, name: "Dwadashamsha", reading: "Read for parents and ancestry." },
  { division: 16, name: "Shodashamsha", reading: "Read for vehicles, comforts and happiness." },
  { division: 20, name: "Vimshamsha", reading: "Read for spiritual practice and devotion.", fine: true },
  { division: 24, name: "Chaturvimshamsha", reading: "Read for learning and education.", fine: true },
  { division: 27, name: "Bhamsha", reading: "Read for strengths and weaknesses.", fine: true },
  { division: 30, name: "Trimshamsha", reading: "Read for misfortune, illness and hidden difficulties.", fine: true },
  { division: 40, name: "Khavedamsha", reading: "Read for good and bad effects inherited through the mother's line.", fine: true },
  { division: 45, name: "Akshavedamsha", reading: "Read for character and effects through the father's line.", fine: true },
  { division: 60, name: "Shashtiamsha", reading: "Read for past karma; it refines every other chart.", fine: true },
] as const satisfies readonly {
  division: number;
  name: string;
  reading: string;
  fine?: boolean;
}[];

export type Varga = (typeof VARGAS)[number];

/** The varga's name, e.g. "Dashamsha", or "D<n>" for a division not listed. */
export function divisionTitle(division: number): string {
  return VARGAS.find((varga) => varga.division === division)?.name ?? `D${division}`;
}

/** What the varga is read for, with a birth-time warning on the fine ones. */
export function vargaCaption(varga: Varga): string {
  return "fine" in varga && varga.fine
    ? `${varga.reading} Its lagna changes sign within minutes, so it needs a birth time accurate to the minute.`
    : varga.reading;
}

function describeDivisionCell(cell: DivisionCell): string {
  const house = cell.house === null ? "" : `, house ${cell.house}`;
  if (cell.occupants.length === 0) {
    return `${cell.sign}${house}: empty`;
  }
  const bodies = cell.occupants
    .map((occupant) => {
      const retro = occupant.retrograde ? " retrograde" : "";
      return `${occupant.body}${retro} ${occupant.degree}`.trim();
    })
    .join(", ");
  return `${cell.sign}${house}: ${bodies}`;
}

function describeDivisionView({
  title,
  lagnaSign,
  lagnaDegree,
  cells,
}: Pick<
  DivisionView,
  "title" | "lagnaSign" | "lagnaDegree" | "cells"
>): string {
  return `${title} South Indian chart. Lagna ${lagnaSign} ${lagnaDegree}. ${cells
    .map(describeDivisionCell)
    .join(". ")}`;
}

export interface HeadlineInput {
  readonly lagna: {
    readonly sign: string;
    readonly longitude: number | null;
  };
  readonly d1: ChartDivision | undefined;
  readonly vimshottari: readonly ChartDashaPeriod[];
}

export interface HeadlineFacts {
  ascendant: string;
  moon: string;
  star: string;
  /** The running Mahadasha and its Antardasha, e.g. "Jupiter · Moon". */
  dasha: string;
}

/** Headline facts under the name, with the running dasha evaluated at `now`. */
export function buildHeadlineView(
  { lagna, d1, vimshottari }: HeadlineInput,
  now: string,
): HeadlineFacts {
  const dashaIndex = findCurrentPeriodIndex(vimshottari, now);
  const currentDasha =
    dashaIndex === -1 ? null : (vimshottari[dashaIndex] ?? null);
  const moon =
    d1?.placements.find((placement) => placement.body === "Moon") ?? null;

  return {
    ascendant: `${lagna.sign} ${formatLongitude(lagna.longitude)}`,
    moon: moon ? `${moon.sign} ${formatLongitude(moon.longitude)}` : "-",
    star:
      moon && moon.star !== ""
        ? `${moon.star}${moon.pada ? ` · Pada ${moon.pada}` : ""}`
        : "-",
    dasha: currentDasha
      ? [
          currentDasha.mahadasha,
          currentDasha.antardashas[
            findCurrentPeriodIndex(currentDasha.antardashas, now)
          ]?.antardasha,
        ]
          .filter(Boolean)
          .join(" · ")
      : "-",
  };
}
