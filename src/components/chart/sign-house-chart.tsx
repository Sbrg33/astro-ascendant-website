import { useState, type ReactNode } from "react";
import {
  buildDivisionView,
  isNorthIndianKendra,
  northIndianHouses,
  SOUTH_INDIAN_GRID_TEMPLATE,
  type DivisionOccupant,
  type DivisionView,
  VARGAS,
  vargaCaption,
} from "@/lib/chart-view";
import { CHART_STYLES, useChartStyle } from "@/lib/chart-style";
import { useChartSession } from "@/components/chart/session";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { formatLongitude, starAt } from "@/lib/zodiac";
import { SubsectionTitle } from "@/components/subsection-title";
import { Switcher } from "@/components/chart/switcher";
import { InfoTip } from "@/components/info-tip";

function Root({ label, children }: { label: string; children: ReactNode }) {
  return (
    <figure className="flex flex-col gap-4">
      <div
        role="img"
        aria-label={label}
        className="bg-foreground/25 mx-auto grid aspect-square w-full max-w-xl gap-px overflow-hidden border border-foreground/40"
        style={{
          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          gridTemplateRows: "repeat(4, minmax(0, 1fr))",
          gridTemplateAreas: SOUTH_INDIAN_GRID_TEMPLATE,
        }}
      >
        {children}
      </div>
    </figure>
  );
}

function Cell({
  area,
  isLagna,
  children,
}: {
  area: string;
  isLagna: boolean;
  children: ReactNode;
}) {
  return (
    <div
      style={{ gridArea: area }}
      className={cn(
        "bg-background relative flex min-h-0 flex-col overflow-hidden px-1.5 py-1.5 sm:px-2 sm:py-2",
        isLagna && "bg-accent shadow-[inset_0_0_0_1.5px_var(--foreground)]",
      )}
    >
      {children}
    </div>
  );
}

function Header({
  signShort,
  house,
  isLagna,
}: {
  signShort: string;
  house: number | null;
  isLagna: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-1">
      <span
        className={cn(
          "text-[10px] tracking-[0.12em] uppercase",
          isLagna ? "text-foreground/70" : "text-muted-foreground",
        )}
      >
        {signShort}
      </span>
      {house !== null ? (
        <span
          className={cn(
            "font-mono text-[10px] tabular-nums",
            isLagna ? "text-foreground" : "text-muted-foreground",
          )}
        >
          {house}
        </span>
      ) : null}
    </div>
  );
}

function Body({ children }: { children: ReactNode }) {
  return (
    <ul className="flex min-h-0 flex-1 flex-col justify-center gap-0.2">
      {children}
    </ul>
  );
}

function Entry({ entry }: { entry: DivisionOccupant }) {
  return (
    <li
      className={cn(
        "flex items-baseline justify-between gap-1 font-mono text-[11px] leading-tight sm:text-xs",
        entry.isLagna ? "font-medium" : "font-normal",
      )}
    >
      <span>
        {entry.short}
        {entry.retrograde ? (
          <span className="text-muted-foreground"> r</span>
        ) : null}
      </span>
      <span className="text-muted-foreground tabular-nums">{entry.degree}</span>
    </li>
  );
}

function Center({ title }: { title: string }) {
  return (
    <div
      style={{ gridArea: "center" }}
      className="bg-background flex items-center justify-center px-3 text-center"
    >
      <span className="text-sm font-medium tracking-wide">{title}</span>
    </div>
  );
}

/**
 * Compound South Indian chart primitives. Callers compose Cell/Header/Body/
 * Entry pieces instead of passing variant flags through a monolith.
 */
export const SouthIndianChart = Object.assign(Root, {
  Cell,
  Header,
  Body,
  Entry,
  Center,
});

function SignHouseChart({ division }: { division: number }) {
  const {
    state: { result },
  } = useChartSession();
  const [style] = useChartStyle();

  if (!result) {
    return null;
  }

  const divisionData = result.divisions.find(
    (entry) => entry.division === division,
  );
  if (!divisionData) {
    return null;
  }
  const chart = buildDivisionView({
    lagna: result.lagna,
    division: divisionData,
  });

  if (style === "north") {
    return <NorthIndianChart view={chart} />;
  }

  return (
    <SouthIndianChart label={chart.label}>
      {chart.cells.map((cell) => (
        <SouthIndianChart.Cell
          key={cell.sign}
          area={cell.area}
          isLagna={cell.isLagna}
        >
          <SouthIndianChart.Header
            signShort={cell.signShort}
            house={cell.house}
            isLagna={cell.isLagna}
          />
          <SouthIndianChart.Body>
            {cell.occupants.map((occupant) => (
              <SouthIndianChart.Entry
                key={`${occupant.body}-${occupant.degree}`}
                entry={occupant}
              />
            ))}
          </SouthIndianChart.Body>
        </SouthIndianChart.Cell>
      ))}
      <SouthIndianChart.Center title={chart.title} />
    </SouthIndianChart>
  );
}

/** Most occupants a house shows with degrees before it lists names only. */
function fitsDegrees(house: number, count: number): boolean {
  return count <= (isNorthIndianKendra(house) ? 4 : 3);
}

/**
 * North Indian chart: houses fixed, house 1 in the top diamond, each house
 * labelled with its sign number (1 Aries … 12 Pisces). Lines are drawn in
 * SVG; labels are HTML so they use the site's type.
 */
function NorthIndianChart({ view }: { view: DivisionView }) {
  const houses = northIndianHouses(view);
  return (
    <figure className="flex flex-col gap-4">
      <div
        role="img"
        aria-label={view.label.replace(
          "South Indian chart",
          "North Indian chart",
        )}
        className="bg-background relative mx-auto aspect-square w-full max-w-xl overflow-hidden border border-foreground/40"
      >
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="text-foreground/40 absolute inset-0 size-full"
        >
          <polygon points="50,0 75,25 50,50 25,25" fill="var(--accent)" />
          <g
            fill="none"
            stroke="currentColor"
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          >
            <line
              x1={0}
              y1={0}
              x2={100}
              y2={100}
              vectorEffect="non-scaling-stroke"
            />
            <line
              x1={100}
              y1={0}
              x2={0}
              y2={100}
              vectorEffect="non-scaling-stroke"
            />
            <polygon
              points="50,0 100,50 50,100 0,50"
              vectorEffect="non-scaling-stroke"
            />
          </g>
        </svg>
        {houses.map(({ house, signNumber, cell, x, y }) => {
          const withDegrees = fitsDegrees(house, cell.occupants.length);
          return (
            <div
              key={house}
              className={cn(
                "absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5 text-center",
                isNorthIndianKendra(house) ? "w-[30%]" : "w-[22%]",
              )}
              style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
            >
              <span
                className={cn(
                  "font-mono text-[10px] tabular-nums",
                  house === 1 ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {signNumber}
              </span>
              {withDegrees ? (
                <ul className="flex flex-col items-center font-mono text-[10px] leading-tight sm:text-xs">
                  {cell.occupants.map((occupant) => (
                    <li
                      key={`${occupant.body}-${occupant.degree}`}
                      className={cn(
                        "whitespace-nowrap",
                        occupant.isLagna && "font-medium",
                      )}
                    >
                      {occupant.short}
                      {occupant.retrograde ? (
                        <span className="text-muted-foreground"> r</span>
                      ) : null}
                      <span className="text-muted-foreground hidden tabular-nums sm:inline">
                        {" "}
                        {occupant.degree}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="font-mono text-[10px] leading-tight sm:text-xs">
                  {cell.occupants.map((occupant, index) => (
                    <span
                      key={`${occupant.body}-${occupant.degree}`}
                      className={cn(occupant.isLagna && "font-medium")}
                    >
                      {index > 0 ? " " : ""}
                      {occupant.short}
                      {occupant.retrograde ? (
                        <span className="text-muted-foreground">r</span>
                      ) : null}
                    </span>
                  ))}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </figure>
  );
}

/** South or North Indian drawing for every chart on the page and the PDF. */
export function ChartStyleSwitch() {
  const [style, setStyle] = useChartStyle();
  return (
    <div
      role="group"
      aria-label="Chart style"
      className="border-border bg-card inline-flex rounded-full border p-0.5"
    >
      {CHART_STYLES.map((option) => {
        const active = option.value === style;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => setStyle(option.value)}
            className={cn(
              "h-8 rounded-full px-3 text-xs font-medium whitespace-nowrap transition-colors duration-150 ease-out",
              active
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/** Traditional graha order; anything else follows in the order given. */
const BODY_ORDER = [
  "Sun",
  "Moon",
  "Mars",
  "Mercury",
  "Jupiter",
  "Venus",
  "Saturn",
  "Rahu",
  "Ketu",
];

function bodyRank(body: string): number {
  const index = BODY_ORDER.indexOf(body);
  return index === -1 ? BODY_ORDER.length : index;
}

/**
 * One division as a table, read in the order of the chart above it: Lagna
 * first, then each planet's sign, house, degree and star in that division.
 * Rashi stars come from the engine; divisional stars are read from the
 * divisional longitude.
 */
function DivisionTable({ division }: { division: number }) {
  const {
    state: { result },
  } = useChartSession();
  if (!result) {
    return null;
  }
  const divisionData = result.divisions.find(
    (entry) => entry.division === division,
  );
  if (!divisionData) {
    return null;
  }
  const isRashi = division === 1;
  const lagnaHouse = divisionData.houses.find((house) => house.number === 1);
  const lagna = {
    sign: isRashi ? result.lagna.sign : (lagnaHouse?.sign ?? result.lagna.sign),
    longitude: isRashi
      ? result.lagna.longitude
      : (divisionData.lagna?.longitude ?? lagnaHouse?.cusp ?? null),
  };
  const placements = [...divisionData.placements].sort(
    (a, b) => bodyRank(a.body) - bodyRank(b.body),
  );
  const star = (name: string, pada: number | undefined | null) => (
    <>
      {name === "" ? "-" : name}
      {pada ? <span className="text-muted-foreground"> · {pada}</span> : null}
    </>
  );
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Planet</TableHead>
          <TableHead>Sign</TableHead>
          <TableHead>House</TableHead>
          <TableHead>Degree</TableHead>
          <TableHead>Star</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody tone="muted">
        <TableRow>
          <TableCell tone="default">Lagna</TableCell>
          <TableCell>{lagna.sign}</TableCell>
          <TableCell className="tabular-nums">1</TableCell>
          <TableCell className="tabular-nums">
            {formatLongitude(lagna.longitude) || "-"}
          </TableCell>
          <TableCell>
            {isRashi
              ? star(result.lagna.star ?? "", result.lagna.pada)
              : star(starAt(lagna.longitude)?.name ?? "", starAt(lagna.longitude)?.pada)}
          </TableCell>
        </TableRow>
        {placements.map((placement) => (
          <TableRow key={placement.body}>
            <TableCell tone="default">
              {placement.body}
              {placement.state === "Retrograde" ? (
                <span className="text-muted-foreground ms-1" title="Retrograde">
                  (R)
                </span>
              ) : null}
            </TableCell>
            <TableCell>{placement.sign}</TableCell>
            <TableCell className="tabular-nums">
              {placement.house > 0 ? placement.house : "-"}
            </TableCell>
            <TableCell className="tabular-nums">
              {formatLongitude(placement.longitude) || "-"}
            </TableCell>
            <TableCell>
              {isRashi
                ? star(placement.star, placement.pada)
                : star(
                    starAt(placement.longitude)?.name ?? "",
                    starAt(placement.longitude)?.pada,
                  )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

const BIRTH_CAPTIONS = {
  d1: "The sky at your birth: where each planet sat and which sign was rising.",
  d9: "Read for marriage and for a planet's true strength.",
};

const DIVISIONS = [
  { division: 1, name: "Rashi", code: "D1", caption: "d1" },
  { division: 9, name: "Navamsha", code: "D9", caption: "d9" },
] as const;

/**
 * Rashi and Navamsha side by side (stacked on narrower screens), each with
 * its own planets table underneath, so a row never mixes the two charts.
 * `captions` swaps the notes behind each chart's info button; `null` drops them.
 */
export function ChartSignHouseCharts({
  captions = BIRTH_CAPTIONS,
}: {
  captions?: { d1: string; d9: string } | null;
} = {}) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-end">
        <ChartStyleSwitch />
      </div>
      <div className="grid items-start gap-14 lg:grid-cols-2 lg:gap-x-8 lg:gap-y-4">
        {DIVISIONS.map((entry) => (
          // On desktop each column is a subgrid of three shared rows (caption,
          // chart, table), so both charts start level whatever the caption length.
          <section
            key={entry.division}
            className="flex min-w-0 flex-col gap-4 lg:row-span-3 lg:grid lg:grid-rows-subgrid"
          >
            <SubsectionTitle
              label={entry.name}
              info={captions?.[entry.caption]}
              title={
                <>
                  {entry.name}{" "}
                  <span className="text-muted-foreground font-mono text-sm font-normal">
                    {entry.code}
                  </span>
                </>
              }
            />
            <SignHouseChart division={entry.division} />
            <DivisionTable division={entry.division} />
          </section>
        ))}
      </div>
    </div>
  );
}

/** The two pills; every other varga is in the "More vargas" menu. */
const MAIN_VARGAS = new Set<number>([1, 9]);

/**
 * The report's birth charts: Rashi or Navamsha from the pills, or any of
 * the other fourteen vargas from the menu, one at a time, with the chart on
 * the left and its planets on the right, so the pair fits one screen.
 */
export function ChartSignHouseSwitcher() {
  const [division, setDivision] = useState<number>(1);
  const varga = VARGAS.find((item) => item.division === division) ?? VARGAS[0];
  const inMenu = !MAIN_VARGAS.has(varga.division);
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Switcher
            label="Divisional chart"
            panelId="charts-panel"
            value={String(varga.division)}
            onChange={(value) => setDivision(Number(value))}
            options={VARGAS.filter((item) => MAIN_VARGAS.has(item.division)).map(
              (item) => ({
                value: String(item.division),
                label: item.name,
                hint: `D${item.division}`,
              }),
            )}
          />
          <select
            aria-label="More divisional charts"
            aria-controls="charts-panel"
            value={inMenu ? String(varga.division) : ""}
            onChange={(event) => setDivision(Number(event.target.value))}
            className={cn(
              "bg-card h-9 rounded-full border px-4 text-sm font-medium transition-colors duration-150 ease-out",
              inMenu
                ? "border-foreground text-foreground"
                : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            <option value="" disabled>
              More vargas
            </option>
            {VARGAS.filter((item) => !MAIN_VARGAS.has(item.division)).map(
              (item) => (
                <option key={item.division} value={String(item.division)}>
                  {`D${item.division} · ${item.name}`}
                </option>
              ),
            )}
          </select>
          <InfoTip label={varga.name}>{vargaCaption(varga)}</InfoTip>
        </div>
        <ChartStyleSwitch />
      </div>
      <div
        id="charts-panel"
        role="tabpanel"
        className="mt-6 grid items-start gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-12"
      >
        <SignHouseChart division={varga.division} />
        <DivisionTable division={varga.division} />
      </div>
    </div>
  );
}
