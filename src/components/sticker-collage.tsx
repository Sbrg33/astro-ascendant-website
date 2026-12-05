import { cn } from "cn";
import { motion, useReducedMotion } from "motion/react";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { useHoverCapable } from "../lib/hooks/use-hover-capable";

/*
 * Die-cut stickers scattered on a card, the landing page's illustration style:
 * flat paper colours, a white cut edge and a soft shadow, each one tilted as
 * if pressed on by hand. Drawn in SVG, so they need no image assets and render
 * the same on the server and in the browser.
 */

const PAPER = "#f4efe4";
const INK = "#1c1b1a";

const TONES = {
  dusk: { fill: "#4f7196", ink: PAPER },
  gold: { fill: "#d9a441", ink: INK },
  paper: { fill: PAPER, ink: INK },
  sage: { fill: "#8e9a8a", ink: INK },
  oxblood: { fill: "#7d3b34", ink: PAPER },
  amber: { fill: "#c8894f", ink: INK },
} as const;

type Shape = "circle" | "burst" | "star" | "pill" | "ticket" | "torn";

export type Sticker = {
  label: string;
  /** A small mono line under the label. */
  note?: string;
  shape: Shape;
  tone: keyof typeof TONES;
  /** Centre, as a percentage of the collage's width and height. */
  x: number;
  y: number;
  rotate: number;
  /** Width as a percentage of the collage. Defaults to 40. */
  size?: number;
  /** Set the label in mono, for code. */
  mono?: boolean;
};

const round = (value: number) => Math.round(value * 100) / 100;

function starPoints(points: number, outer: number, inner: number) {
  return Array.from({ length: points * 2 }, (_, i) => {
    const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const radius = i % 2 === 0 ? outer : inner;
    return `${round(radius * Math.cos(angle))},${round(radius * Math.sin(angle))}`;
  }).join(" ");
}

const TICKET =
  "M -84 -34 H 84 V -10 A 10 10 0 0 0 84 10 V 34 H -84 V 10 A 10 10 0 0 0 -84 -10 Z";
const TORN =
  "-82,-36 -50,-40 -20,-34 14,-41 46,-35 80,-39 84,-6 79,36 44,40 12,34 -22,41 -54,35 -84,39 -79,4";

function StickerShape({ shape, fill }: { shape: Shape; fill: string }) {
  const paint = { fill, stroke: "#fff", strokeWidth: 5, strokeLinejoin: "round" as const };
  switch (shape) {
    case "circle":
      return <circle r={56} {...paint} />;
    case "burst":
      return <polygon points={starPoints(18, 64, 54)} {...paint} />;
    case "star":
      return <polygon points={starPoints(5, 70, 38)} {...paint} />;
    case "pill":
      return <rect x={-80} y={-30} width={160} height={60} rx={30} {...paint} />;
    case "ticket":
      return <path d={TICKET} {...paint} />;
    case "torn":
      return <polygon points={TORN} {...paint} />;
  }
}

// The widest a label may run inside each shape, in the sticker's 180-unit frame.
// The widest a label may run inside each shape, in the sticker's 180-unit
// frame. Round shapes narrow away from the middle, so they keep more margin.
const LABEL_ROOM: Record<Shape, number> = {
  circle: 84,
  burst: 84,
  star: 62,
  pill: 132,
  ticket: 136,
  torn: 136,
};

/**
 * A sticker's label at the largest size, up to a cap, that fits its shape.
 * Glyph widths vary too much between fonts to estimate, so the label is
 * measured once it renders and again when the web fonts finish loading. The
 * server renders the cap; the stickers are still hidden when it is corrected.
 */
function StickerLabel({ sticker, fill }: { sticker: Sticker; fill: string }) {
  const ref = useRef<SVGTextElement>(null);
  const cap = sticker.label.length <= 5 ? 30 : 22;
  const room = LABEL_ROOM[sticker.shape];
  const [size, setSize] = useState(cap);

  useLayoutEffect(() => {
    let live = true;
    const fit = () => {
      const text = ref.current;
      if (!live || !text) return;
      text.setAttribute("font-size", String(cap));
      const width = text.getComputedTextLength();
      const next = width > room ? round((cap * room) / width) : cap;
      text.setAttribute("font-size", String(next));
      setSize(next);
    };
    fit();
    void document.fonts?.ready.then(fit);
    return () => {
      live = false;
    };
  }, [cap, room, sticker.label]);

  return (
    <text
      ref={ref}
      y={sticker.note ? -2 : 6}
      textAnchor="middle"
      fontSize={size}
      fill={fill}
      className={sticker.mono ? "font-mono font-medium" : "font-serif"}
    >
      {sticker.label}
    </text>
  );
}

/**
 * A set of stickers laid out inside a box the caller sizes (give it a width
 * and an aspect ratio). They press on in turn when scrolled into view and
 * straighten under a mouse; with reduced motion they are simply there.
 */
export function StickerCollage({
  stickers,
  className,
}: {
  stickers: readonly Sticker[];
  className?: string;
}) {
  const shadowId = `${useId().replace(/:/g, "")}-shadow`;
  const reduceMotion = useReducedMotion() ?? false;
  const canHover = useHoverCapable();

  return (
    <div aria-hidden="true" className={cn("relative select-none", className)}>
      <svg width={0} height={0} className="absolute">
        <filter id={shadowId} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx={1.2} dy={2.4} stdDeviation={2} floodColor="#000" floodOpacity={0.22} />
        </filter>
      </svg>
      {stickers.map((sticker, i) => {
        const tone = TONES[sticker.tone];
        return (
          <div
            key={sticker.label}
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${sticker.x}%`, top: `${sticker.y}%`, width: `${sticker.size ?? 40}%` }}
          >
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, scale: 0.6, rotate: sticker.rotate - 20 }}
              whileInView={{ opacity: 1, scale: 1, rotate: sticker.rotate }}
              whileHover={canHover && !reduceMotion ? { scale: 1.08, rotate: 0 } : undefined}
              style={{ rotate: sticker.rotate }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ type: "spring", stiffness: 380, damping: 18, delay: i * 0.07 }}
            >
              <svg viewBox="-90 -75 180 150" className="h-auto w-full overflow-visible">
                <g filter={`url(#${shadowId})`}>
                  <StickerShape shape={sticker.shape} fill={tone.fill} />
                </g>
                <StickerLabel sticker={sticker} fill={tone.ink} />
                {sticker.note ? (
                  <text
                    y={18}
                    textAnchor="middle"
                    fontSize={10}
                    fill={tone.ink}
                    fillOpacity={0.75}
                    className="font-mono tracking-[0.08em] uppercase"
                  >
                    {sticker.note}
                  </text>
                ) : null}
              </svg>
            </motion.div>
          </div>
        );
      })}
    </div>
  );
}
