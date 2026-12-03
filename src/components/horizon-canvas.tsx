import { cn } from "cn";
import { useEffect, useRef } from "react";

// The buffer is drawn small and scaled up by CSS: the scene is all soft
// gradients, so the upscale reads as painterly rather than blurry.
const BUFFER_SCALE = 0.5;
const MAX_BUFFER_WIDTH = 640;
const FRAME_MS = 1000 / 30;
// One full drift of the ripple bands, from the limb to the bottom edge.
const DRIFT_SECONDS = 48;
const BAND_COUNT = 14;
const STAR_COUNT = 42;
const GRAIN_SIZE = 96;
const BAND_STEPS = 40;
// Where the shade behind the copy sits, as a share of the height, and how dark it is.
const SHADE_CENTER = 0.42;
const SHADE_ALPHA = 0.46;

type Star = { x: number; y: number; size: number; alpha: number; phase: number; speed: number };

/** Small seeded generator so stars and grain match on every load. */
function mulberry32(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function makeStars(): Star[] {
  const random = mulberry32(0x5eed);
  return Array.from({ length: STAR_COUNT }, () => ({
    x: random(),
    // Bias toward the top so the stars thin out into the dusk glow.
    y: random() ** 1.6 * 0.33,
    size: 0.5 + random() * 0.9,
    alpha: 0.25 + random() * 0.45,
    phase: random() * Math.PI * 2,
    speed: 0.25 + random() * 0.6,
  }));
}

function makeGrain(): HTMLCanvasElement | undefined {
  const tile = document.createElement("canvas");
  tile.width = GRAIN_SIZE;
  tile.height = GRAIN_SIZE;
  const context = tile.getContext("2d");
  if (!context) return undefined;
  const image = context.createImageData(GRAIN_SIZE, GRAIN_SIZE);
  const random = mulberry32(0x9a1);
  for (let i = 0; i < image.data.length; i += 4) {
    const value = random() < 0.5 ? 0 : 255;
    image.data[i] = value;
    image.data[i + 1] = value;
    image.data[i + 2] = value;
    image.data[i + 3] = random() * 14;
  }
  context.putImageData(image, 0, 0);
  return tile;
}

/**
 * Planet geometry for a buffer size. The radius grows with the aspect ratio
 * so a wide banner gets a gentle arc and a tall phone still sees a curve.
 */
function planetFor(width: number, height: number) {
  const k = Math.min(1.6, Math.max(1.05, 0.9 + 0.35 * (width / height)));
  const radius = width * k;
  const top = height * 0.42;
  return { cx: width / 2, cy: top + radius, radius, top };
}

function layer(width: number, height: number) {
  const surface = document.createElement("canvas");
  surface.width = width;
  surface.height = height;
  return { surface, ctx: surface.getContext("2d") };
}

/** Clip to the planet's disc. */
function clipPlanet(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number) {
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();
}

/**
 * Sky, halo and planet body. They never move, so they are painted once per
 * size and copied each frame, which keeps a frame to a few cheap draws.
 */
function paintBase(width: number, height: number) {
  const { surface, ctx } = layer(width, height);
  if (!ctx) return surface;
  const { cx, cy, radius, top } = planetFor(width, height);
  const unit = height / 100;

  const sky = ctx.createLinearGradient(0, 0, 0, top);
  sky.addColorStop(0, "#8f8074");
  sky.addColorStop(0.6, "#a2805f");
  sky.addColorStop(1, "#c8894f");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Atmosphere: a warm halo just outside the limb; the body covers its inside.
  const halo = ctx.createRadialGradient(cx, cy, radius, cx, cy, radius + unit * 18);
  halo.addColorStop(0, "rgba(240, 172, 104, 0.78)");
  halo.addColorStop(0.2, "rgba(226, 152, 88, 0.45)");
  halo.addColorStop(1, "rgba(200, 137, 79, 0)");
  ctx.fillStyle = halo;
  ctx.fillRect(0, top - unit * 18, width, height - top + unit * 18);

  ctx.save();
  clipPlanet(ctx, cx, cy, radius);
  const body = ctx.createLinearGradient(0, top, 0, height);
  body.addColorStop(0, "#35597c");
  body.addColorStop(0.5, "#2a4767");
  body.addColorStop(1, "#1f3554");
  ctx.fillStyle = body;
  ctx.fillRect(0, top, width, height - top);
  ctx.restore();
  return surface;
}

/** Rim light, the shade behind the copy and the grain: static, drawn over the motion. */
function paintOverlay(width: number, height: number, grain: HTMLCanvasElement | undefined) {
  const { surface, ctx } = layer(width, height);
  if (!ctx) return surface;
  const { cx, cy, radius, top } = planetFor(width, height);
  const unit = height / 100;

  ctx.save();
  clipPlanet(ctx, cx, cy, radius);
  const rim = ctx.createRadialGradient(cx, cy, radius - unit * 8, cx, cy, radius);
  rim.addColorStop(0, "rgba(200, 137, 79, 0)");
  rim.addColorStop(0.7, "rgba(214, 150, 92, 0.14)");
  rim.addColorStop(1, "rgba(244, 186, 120, 0.6)");
  ctx.fillStyle = rim;
  ctx.fillRect(0, top, width, height - top);
  ctx.restore();

  // A thin bright line keeps the limb crisp after the buffer is scaled up.
  ctx.beginPath();
  ctx.arc(cx, cy, radius - unit * 0.15, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255, 214, 160, 0.55)";
  ctx.lineWidth = unit * 0.35;
  ctx.stroke();

  // A wide, soft shade behind the copy keeps white text readable over the bright horizon.
  ctx.save();
  ctx.translate(width / 2, height * SHADE_CENTER);
  ctx.scale(Math.max(1.4, (width / height) * 0.75), 1);
  const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, height * 0.6);
  shade.addColorStop(0, `rgba(24, 22, 30, ${SHADE_ALPHA})`);
  shade.addColorStop(0.5, `rgba(24, 22, 30, ${SHADE_ALPHA * 0.8})`);
  shade.addColorStop(1, "rgba(24, 22, 30, 0)");
  ctx.fillStyle = shade;
  ctx.fillRect(-height, -height, height * 2, height * 2);
  ctx.restore();

  // Fixed grain dithers the gradients so the dark blues never band.
  const pattern = grain ? ctx.createPattern(grain, "repeat") : null;
  if (pattern) {
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, width, height);
  }
  return surface;
}

function createScene(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");
  const stars = makeStars();
  const grain = makeGrain();
  let base: HTMLCanvasElement | undefined;
  let overlay: HTMLCanvasElement | undefined;

  function draw(seconds: number) {
    const ctx = context;
    const width = canvas.width;
    const height = canvas.height;
    if (!ctx || width < 2 || height < 2) return;
    if (base?.width !== width || base.height !== height) {
      base = paintBase(width, height);
      overlay = paintOverlay(width, height, grain);
    }
    const { cx, cy, radius, top } = planetFor(width, height);
    // Lengths are in hundredths of the banner height so both aspects match.
    const unit = height / 100;

    ctx.globalAlpha = 1;
    ctx.drawImage(base, 0, 0);

    ctx.fillStyle = "#fff6e8";
    for (const star of stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(seconds * star.speed + star.phase);
      ctx.globalAlpha = star.alpha * twinkle;
      // A square is enough: at this buffer size a star is about a pixel, and CSS softens it.
      const size = star.size * unit * 0.4;
      ctx.fillRect(star.x * width - size / 2, star.y * height - size / 2, size, size);
    }

    // Ripple bands drift from the limb toward the viewer. Squaring the depth
    // packs them near the limb, which is what foreshortening does to a sphere.
    ctx.save();
    clipPlanet(ctx, cx, cy, radius);
    const drift = (seconds / DRIFT_SECONDS) % 1;
    const depthSpan = height - top + unit * 12;
    for (let i = 0; i < BAND_COUNT; i++) {
      const p = (i / BAND_COUNT + drift) % 1;
      const r = radius - p * p * depthSpan;
      if (r <= unit) continue;
      // Fade in at the limb and out near the bottom so bands never pop.
      const fade = Math.min(1, p / 0.15) * Math.min(1, (1 - p) / 0.3);
      const warm = Math.max(0, 1 - p * 2.4);
      const seed = i * 1.7;
      const amplitude = unit * (0.3 + p * 2.6);
      // Only the arc that crosses the buffer, plus a margin for the wobble.
      const half = Math.min(Math.PI / 2, Math.asin(Math.min(1, (width * 0.6) / r)) + 0.05);
      const thickness = unit * (0.4 + p * 3);
      // Each band is a filled sliver rather than a stroke: wide strokes cost
      // several times more to tessellate. Its thickness swells and pinches
      // along the arc so the bands read as brushwork, not contour lines.
      ctx.beginPath();
      for (let s = 0; s <= BAND_STEPS * 2 + 1; s++) {
        const inner = s > BAND_STEPS;
        const step = inner ? BAND_STEPS * 2 + 1 - s : s;
        const angle = -Math.PI / 2 - half + (2 * half * step) / BAND_STEPS;
        const along = angle * r;
        const wobble =
          Math.sin(along / (unit * 11) + seed + seconds * 0.09) * 0.6 +
          Math.sin(along / (unit * 4.7) - seed * 2.3 - seconds * 0.14) * 0.4;
        const swell = Math.max(0, Math.sin(along / (unit * 7.3) + seed * 3.1 + seconds * 0.05));
        const edge = r + wobble * amplitude - (inner ? thickness * swell : 0);
        const x = cx + Math.cos(angle) * edge;
        const y = cy + Math.sin(angle) * edge;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      // Alternate light crests and dark troughs so the surface has some relief.
      if (i % 2 === 0) {
        const red = Math.round(104 + warm * 130);
        const green = Math.round(146 + warm * 26);
        const blue = Math.round(190 - warm * 84);
        ctx.fillStyle = `rgb(${red}, ${green}, ${blue})`;
        ctx.globalAlpha = 0.16 * fade;
      } else {
        ctx.fillStyle = "#0f1d33";
        ctx.globalAlpha = 0.22 * fade;
      }
      ctx.fill();
    }
    ctx.restore();

    ctx.globalAlpha = 1;
    if (overlay) ctx.drawImage(overlay, 0, 0);
  }

  function resize(cssWidth: number, cssHeight: number) {
    const scale = Math.min(BUFFER_SCALE, MAX_BUFFER_WIDTH / Math.max(1, cssWidth));
    const width = Math.max(1, Math.round(cssWidth * scale));
    const height = Math.max(1, Math.round(cssHeight * scale));
    if (canvas.width === width && canvas.height === height) return false;
    canvas.width = width;
    canvas.height = height;
    return true;
  }

  return { draw, resize };
}

/**
 * The home hero's backdrop: a dusk sky over the curved limb of a planet,
 * with ripples drifting across it. Decorative, so hidden from assistive tech.
 */
export function HorizonCanvas({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const scene = createScene(canvas);
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    // Start mid-drift so the first (or only, for reduced motion) frame has bands spread out.
    const STILL_SECONDS = 20;
    // Scene time only advances while the loop runs, so a resume picks up where it paused.
    let seconds = STILL_SECONDS;
    let frame = 0;
    let last = 0;
    let visible = true;

    const now = () => (motionQuery.matches ? STILL_SECONDS : seconds);

    const tick = (time: number) => {
      frame = requestAnimationFrame(tick);
      if (last && time - last < FRAME_MS) return;
      if (last) seconds += Math.min(time - last, 250) / 1000;
      last = time;
      scene.draw(now());
    };

    const sync = () => {
      const run = visible && !document.hidden && !motionQuery.matches;
      if (run && !frame) frame = requestAnimationFrame(tick);
      if (!run && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
        last = 0;
      }
    };

    const measure = () => {
      const box = canvas.getBoundingClientRect();
      // Resizing clears the buffer, so repaint at once rather than wait a tick.
      if (scene.resize(box.width, box.height)) scene.draw(now());
    };

    measure();
    scene.draw(now());

    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(canvas);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
      sync();
    });
    intersectionObserver.observe(canvas);
    const onMotionChange = () => {
      scene.draw(now());
      sync();
    };
    document.addEventListener("visibilitychange", sync);
    motionQuery.addEventListener("change", onMotionChange);
    sync();

    return () => {
      cancelAnimationFrame(frame);
      frame = 0;
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", sync);
      motionQuery.removeEventListener("change", onMotionChange);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className={cn("block", className)} />;
}
