import { useHydrated } from "@tanstack/react-router";
import { motion, useAnimationFrame, useReducedMotion } from "motion/react";
import { useState } from "react";
import { EASE_OUT } from "../lib/ease";
import { useHoverCapable } from "../lib/hooks/use-hover-capable";
import {
  geocentricSidereal,
  GRAHAS,
  heliocentricSidereal,
  isRetrograde,
  NAKSHATRA_SPAN,
  ORRERY_PLANETS,
  type Graha,
  type OrreryPlanet,
} from "../lib/heliocentric";
import { bodyShortName, SIGNS } from "../lib/zodiac";

const DAY_MS = 86_400_000;
const DEG = Math.PI / 180;

// Orbits are evenly spaced rather than to scale so the inner planets stay visible.
// Muted pigments rather than bright hues, so the bodies sit on the ink plate
// the way the banner's painted horizon sits on the page.
const PLANETS: Record<OrreryPlanet, { color: string; orbit: number; size: number }> = {
  mercury: { color: "#8e9a8a", orbit: 18, size: 1.6 },
  venus: { color: "#c9a865", orbit: 27, size: 2.3 },
  earth: { color: "#4f7196", orbit: 37, size: 2.5 },
  mars: { color: "#b5624a", orbit: 47, size: 2 },
  jupiter: { color: "#c38d5c", orbit: 59, size: 4.4 },
  saturn: { color: "#b09c78", orbit: 72, size: 3.6 },
};

// The Moon orbits Earth, so its radius is measured from Earth, not the Sun.
const MOON = { orbit: 6, size: 1 };
const SUN = { radius: 7 };

type Body = OrreryPlanet | "moon";

/*
 * The plate is drawn in the page's ink (currentColor), like an engraving, so it
 * sits with the editorial type in light and dark. The Sun takes the amber of
 * the hero banner's horizon, the planets their own muted pigments, and the
 * sight line the brand.
 */
const INK = "currentColor";
const SUN_COLOR = "#c8894f";
const HAIRLINE = 0.25;

/** The graha whose sign a hovered body's sight line points to. Earth sees the Sun. */
const BODY_GRAHA: Record<Body, Graha> = {
  mercury: "Mercury",
  venus: "Venus",
  earth: "Sun",
  mars: "Mars",
  jupiter: "Jupiter",
  saturn: "Saturn",
  moon: "Moon",
};

// Bezel radii, from the rim inward.
const R_SIGN_OUT = 112;
const R_SIGN_IN = 100;
const R_NAK_IN = 94;
const R_MARK = 87;
const SIGN_FONT = 4.4;

/**
 * Screen point for a sidereal longitude, with 0° Aries on the left and signs
 * running counter-clockwise, the way the chart page's wheel reads. Rounded to
 * hundredths: the server's and the browser's trig differ in the last digits,
 * which would otherwise fail hydration on the prerendered bezel.
 */
function polar(longitude: number, radius: number): [number, number] {
  const angle = (180 + longitude) * DEG;
  const round = (value: number) => Math.round(value * 100) / 100 || 0;
  return [round(radius * Math.cos(angle)), round(-radius * Math.sin(angle))];
}

function translate(longitude: number, radius: number) {
  const [x, y] = polar(longitude, radius);
  return `translate(${x} ${y})`;
}

/** Push labels inward when grahas sit within a few degrees of each other. */
function grahaMarks(time: number) {
  const marks = GRAHAS.map((graha) => ({
    graha,
    longitude: geocentricSidereal(graha, time),
    retrograde: isRetrograde(graha, time),
    tier: 0,
  })).sort((a, b) => a.longitude - b.longitude);
  for (let i = 1; i < marks.length; i++) {
    const prev = marks[i - 1]!;
    if (marks[i]!.longitude - prev.longitude < 7) marks[i]!.tier = prev.tier + 1;
  }
  return marks;
}

function sunOutline(radius: number, teeth = 28, depth = 0.14) {
  return Array.from({ length: teeth * 2 }, (_, i) => {
    const angle = (i / (teeth * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? radius : radius * (1 - depth);
    return `${(r * Math.cos(angle)).toFixed(2)},${(r * Math.sin(angle)).toFixed(2)}`;
  }).join(" ");
}

function formatDate(timeMs: number) {
  return new Date(timeMs).toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/** Sky time, drifting forward a day per real second unless motion is reduced. */
function useSkyTime() {
  const reduceMotion = useReducedMotion() ?? false;
  const [time, setTime] = useState(() => Date.now());
  useAnimationFrame((_, delta) => {
    if (reduceMotion) return;
    // Clamp so returning to a background tab doesn't jump months ahead.
    setTime((t) => t + (Math.min(delta, 100) / 1000) * DAY_MS);
  });
  return time;
}

function PlanetBody({ planet }: { planet: OrreryPlanet }) {
  const { color, size } = PLANETS[planet];
  return (
    <>
      {planet === "saturn" && (
        <ellipse
          rx={size * 1.9}
          ry={size * 0.6}
          fill="none"
          stroke={color}
          strokeOpacity={0.8}
          strokeWidth={0.4}
          transform="rotate(-22)"
        />
      )}
      <circle r={size} fill={color} />
      {planet === "jupiter" && (
        <path
          d={`M ${-size * 0.9} ${-size * 0.23} H ${size * 0.9} M ${-size * 0.95} ${size * 0.2} H ${size * 0.95}`}
          stroke="var(--card)"
          strokeOpacity={0.6}
          strokeWidth={0.5}
        />
      )}
    </>
  );
}

/**
 * Landing-page hero: an astrolabe. The planets circle the Sun at their real
 * heliocentric positions, drifting forward a day per second, inside a sidereal
 * bezel of signs, degrees and the 27 nakshatras. Each graha's geocentric
 * position is marked on the bezel, so the sun-centred view still reads as a
 * horoscope. Hovering a body draws its sight line from Earth to its sign.
 */
export function OrreryHero() {
  // The page is prerendered, so anything that depends on the clock waits for
  // the client; the bezel and orbits are static and render on the server.
  const hydrated = useHydrated();
  const time = useSkyTime();
  const canHover = useHoverCapable();
  const [hovered, setHovered] = useState<Body | null>(null);

  return (
    <figure className="mx-auto w-full max-w-sm select-none sm:max-w-md lg:max-w-xl">
      <svg
        viewBox="-118 -118 236 236"
        className="text-foreground h-auto w-full overflow-visible"
        aria-hidden="true"
        onPointerLeave={() => setHovered(null)}
      >
        <defs>
          <radialGradient id="orrery-sun-glow">
            <stop offset="30%" stopColor={SUN_COLOR} stopOpacity={0.22} />
            <stop offset="100%" stopColor={SUN_COLOR} stopOpacity={0} />
          </radialGradient>
        </defs>

        {/* Bezel: the sign band, ruled like an engraved plate */}
        <g fill="none" stroke={INK} strokeWidth={HAIRLINE}>
          <circle r={R_SIGN_OUT} strokeOpacity={0.55} />
          <circle r={R_SIGN_IN} strokeOpacity={0.55} />
        </g>
        {SIGNS.map((sign, i) => {
          const [x1, y1] = polar(i * 30, R_SIGN_IN);
          const [x2, y2] = polar(i * 30, R_SIGN_OUT);
          const mid = i * 30 + 15;
          // Signs in the lower half read along the counter-clockwise arc;
          // those in the upper half run clockwise so no label is upside down.
          const upper = mid > 180;
          const bandMid = (R_SIGN_IN + R_SIGN_OUT) / 2;
          const baseline = bandMid + (upper ? -1 : 1) * SIGN_FONT * 0.36;
          const [ax, ay] = polar(upper ? mid + 14 : mid - 14, baseline);
          const [bx, by] = polar(upper ? mid - 14 : mid + 14, baseline);
          const pathId = `orrery-sign-${i}`;
          return (
            <g key={sign}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={INK}
                strokeOpacity={0.55}
                strokeWidth={HAIRLINE}
              />
              <path
                id={pathId}
                d={`M ${ax} ${ay} A ${baseline} ${baseline} 0 0 ${upper ? 1 : 0} ${bx} ${by}`}
                fill="none"
              />
              <text
                fontSize={SIGN_FONT}
                className="font-sans"
                fill={INK}
                fillOpacity={0.75}
              >
                <textPath href={`#${pathId}`} startOffset="50%" textAnchor="middle">
                  {sign}
                </textPath>
              </text>
            </g>
          );
        })}

        {/* Degree scale, read inward from the sign band */}
        {Array.from({ length: 360 }, (_, d) => {
          const length = d % 10 === 0 ? 3.2 : d % 5 === 0 ? 2 : 1;
          const [x1, y1] = polar(d, R_SIGN_IN);
          const [x2, y2] = polar(d, R_SIGN_IN - length);
          return (
            <line
              key={d}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={INK}
              strokeOpacity={d % 10 === 0 ? 0.55 : d % 5 === 0 ? 0.4 : 0.22}
              strokeWidth={0.2}
            />
          );
        })}

        {/* Nakshatra ring: the 27 lunar mansions */}
        <circle
          r={R_NAK_IN}
          fill="none"
          stroke={INK}
          strokeOpacity={0.3}
          strokeWidth={HAIRLINE}
        />
        {Array.from({ length: 27 }, (_, i) => {
          const [x, y] = polar(i * NAKSHATRA_SPAN, R_NAK_IN);
          return <circle key={i} cx={x} cy={y} r={0.5} fill={INK} fillOpacity={0.55} />;
        })}

        {/* Orbits */}
        {ORRERY_PLANETS.map((planet) => (
          <circle
            key={planet}
            r={PLANETS[planet].orbit}
            fill="none"
            stroke={INK}
            strokeOpacity={planet === "earth" ? 0.35 : 0.2}
            strokeWidth={HAIRLINE}
            strokeDasharray={planet === "earth" ? undefined : "0.6 1.2"}
          />
        ))}

        <circle r={SUN.radius * 2.4} fill="url(#orrery-sun-glow)" />
        <polygon points={sunOutline(SUN.radius)} fill={SUN_COLOR} />
        <circle
          r={SUN.radius * 0.74}
          fill="none"
          stroke="var(--card)"
          strokeOpacity={0.7}
          strokeWidth={0.35}
        />

        {hydrated && (
          <motion.g
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4, ease: EASE_OUT }}
          >
            {/* Geocentric graha marks on the bezel */}
            {grahaMarks(time).map(({ graha, longitude, retrograde, tier }) => {
              const [tx1, ty1] = polar(longitude, R_NAK_IN);
              const [tx2, ty2] = polar(longitude, R_NAK_IN - 2.6);
              const [lx, ly] = polar(longitude, R_MARK - tier * 5.2);
              return (
                <g key={graha} fill={INK} fillOpacity={0.7}>
                  <line
                    x1={tx1}
                    y1={ty1}
                    x2={tx2}
                    y2={ty2}
                    stroke={graha === "Sun" ? SUN_COLOR : INK}
                    strokeOpacity={graha === "Sun" ? 1 : 0.8}
                    strokeWidth={0.5}
                  />
                  <text
                    x={lx}
                    y={ly}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={3.2}
                    className="font-sans font-medium"
                  >
                    {bodyShortName(graha)}
                    {retrograde && graha !== "Rahu" && graha !== "Ketu" ? (
                      <tspan fontSize={2.4} dy={-1.2}>
                        R
                      </tspan>
                    ) : null}
                  </text>
                </g>
              );
            })}

            {/* Sight line from Earth to the hovered body's sign */}
            {canHover && hovered &&
              (() => {
                const [ex, ey] = polar(heliocentricSidereal("earth", time), PLANETS.earth.orbit);
                const [sx, sy] = polar(
                  geocentricSidereal(BODY_GRAHA[hovered], time),
                  R_NAK_IN - 3,
                );
                return (
                  <g>
                    <line
                      x1={ex}
                      y1={ey}
                      x2={sx}
                      y2={sy}
                      stroke="var(--brand)"
                      strokeWidth={0.4}
                      strokeDasharray="1.4 1"
                    />
                    <circle cx={sx} cy={sy} r={1} fill="var(--brand)" />
                  </g>
                );
              })()}

            {ORRERY_PLANETS.map((planet) => (
              <g
                key={planet}
                transform={translate(heliocentricSidereal(planet, time), PLANETS[planet].orbit)}
                onPointerEnter={(event) => {
                  if (canHover && event.pointerType !== "touch") setHovered(planet);
                }}
              >
                <circle r={PLANETS[planet].size + 4} fill="transparent" />
                <PlanetBody planet={planet} />
                {planet === "earth" && (
                  <>
                    <circle
                      r={MOON.orbit}
                      fill="none"
                      stroke={INK}
                      strokeOpacity={0.25}
                      strokeWidth={0.2}
                    />
                    <g
                      transform={translate(geocentricSidereal("Moon", time), MOON.orbit)}
                      onPointerEnter={(event) => {
                        event.stopPropagation();
                        if (canHover && event.pointerType !== "touch") setHovered("moon");
                      }}
                    >
                      <circle r={2.6} fill="transparent" />
                      <circle r={MOON.size} fill={INK} fillOpacity={0.6} />
                    </g>
                  </>
                )}
              </g>
            ))}
          </motion.g>
        )}
      </svg>

      <figcaption className="text-muted-foreground mt-4 h-4 text-center text-[0.6875rem] font-medium tracking-[0.16em] uppercase tabular-nums">
        {hydrated ? formatDate(time) : null}
      </figcaption>
    </figure>
  );
}
