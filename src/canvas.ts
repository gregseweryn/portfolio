import { HERO_CYCLE, PORTFOLIO_META, TOKENS } from "./data";
import { layoutGlyphLines } from "./glyphs";

export const TRACK_COLORS = [TOKENS.blue, TOKENS.pink, TOKENS.lavender, TOKENS.green];
export const TRAIL_COLORS = [TOKENS.blue, TOKENS.pink, TOKENS.green, TOKENS.lavender, TOKENS.coral, TOKENS.mint];

export function esc(str: unknown): string {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function normText(str: string): string {
  return String(str).normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

export function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function cubicBezier(x1: number, y1: number, x2: number, y2: number): (t: number) => number {
  return function (t: number) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let lo = 0;
    let hi = 1;
    let u = t;
    for (let i = 0; i < 12; i++) {
      u = (lo + hi) * 0.5;
      const mu = 1 - u;
      const x = 3 * mu * mu * u * x1 + 3 * mu * u * u * x2 + u * u * u;
      if (x < t) lo = u;
      else hi = u;
    }
    const mu = 1 - u;
    return 3 * mu * mu * u * y1 + 3 * mu * u * u * y2 + u * u * u;
  };
}

export const easeMorph = cubicBezier(0.7, 0, 0.3, 1);
export const easeAssemble = cubicBezier(0.2, 0, 0, 1);

// Shared rAF scheduler
type FrameCallback = (now: number) => void;

export const motion = (() => {
  const subs = new Set<FrameCallback>();
  let rafId = 0;

  function tick(now: number) {
    rafId = 0;
    if (document.visibilityState === "hidden" || subs.size === 0) return;
    for (const fn of Array.from(subs)) {
      try {
        fn(now);
      } catch {
        subs.delete(fn);
      }
    }
    if (subs.size > 0 && !document.hidden) {
      rafId = window.requestAnimationFrame(tick);
    }
  }

  function ensure() {
    if (!rafId && subs.size > 0 && document.visibilityState !== "hidden") {
      rafId = window.requestAnimationFrame(tick);
    }
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else {
      ensure();
    }
  });

  return {
    add(fn: FrameCallback) {
      subs.add(fn);
      ensure();
    },
    remove(fn: FrameCallback) {
      subs.delete(fn);
      if (subs.size === 0 && rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }
  };
})();

export function svgBitmapText(
  str: string | string[],
  cellH: number,
  fill: string,
  opts?: { perCell?: boolean; fluid?: boolean; className?: string; ariaHidden?: boolean; bold?: boolean }
): string {
  const o = opts || {};
  const layout = layoutGlyphLines(Array.isArray(str) ? str : [str], 2, Boolean(o.bold));
  const vbW = layout.cols * 5;
  const vbH = layout.rows * 4;
  const color = fill || "currentColor";
  let rects = "";

  if (o.perCell) {
    for (let i = 0; i < layout.cells.length; i++) {
      const cell = layout.cells[i];
      rects += `<rect x="${cell.x * 5}" y="${cell.y * 4}" width="5" height="4" data-gx="${cell.x}" data-gy="${cell.y}"/>`;
    }
  } else {
    const rowMap = new Map<number, number[]>();
    for (let i = 0; i < layout.cells.length; i++) {
      const cell = layout.cells[i];
      if (!rowMap.has(cell.y)) rowMap.set(cell.y, []);
      rowMap.get(cell.y)!.push(cell.x);
    }
    rowMap.forEach((xs, y) => {
      xs.sort((a, b) => a - b);
      let start = xs[0];
      let prev = xs[0];
      for (let k = 1; k <= xs.length; k++) {
        if (k < xs.length && xs[k] === prev + 1) {
          prev = xs[k];
        } else {
          const span = prev - start + 1;
          rects += `<rect x="${start * 5}" y="${y * 4}" width="${span * 5}" height="4.04"/>`;
          if (k < xs.length) {
            start = xs[k];
            prev = xs[k];
          }
        }
      }
    });
  }

  const wAttr = o.fluid ? `width="100%"` : `width="${Math.round(layout.cols * cellH * 1.25)}" height="${Math.round(layout.rows * cellH)}"`;
  const cls = o.className ? ` class="${esc(o.className)}"` : "";
  const aria = o.ariaHidden ? ` aria-hidden="true"` : "";
  return `<svg${cls} viewBox="0 0 ${vbW} ${vbH}" ${wAttr} shape-rendering="crispEdges" fill="${color}"${aria}>${rects}</svg>`;
}

export function svgPixelIcon(name: string, size = 15): string {
  const grids: Record<string, string[]> = {
    plus: ["..#..", "..#..", "#####", "..#..", "..#.."],
    minus: [".....", ".....", "#####", ".....", "....."],
    check: ["....#", "...#.", "#.#..", ".#...", "....."],
    "arrow-right": ["..#..", "...#.", "#####", "...#.", "..#.."],
    "tri-up": ["..#..", ".###.", "#####", ".....", "....."],
    "tri-down": [".....", ".....", "#####", ".###.", "..#.."]
  };
  const g = grids[name] || grids.plus;
  let rects = "";
  for (let y = 0; y < 5; y++) {
    for (let x = 0; x < 5; x++) {
      if (g[y][x] === "#") rects += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
    }
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 5 5" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true">${rects}</svg>`;
}

// Tooltip helpers
let tipTimer = 0;

export function showTip(rect: DOMRect, text: string, immediate = false): void {
  const tipEl = document.getElementById("tip");
  if (!tipEl || !text) return;
  window.clearTimeout(tipTimer);
  const run = () => {
    tipEl.textContent = text;
    tipEl.classList.add("is-visible");
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const tw = tipEl.offsetWidth;
    const th = tipEl.offsetHeight;
    let left = rect.right + 8;
    let top = rect.top - th - 8;
    if (left + tw > vw - 8) left = Math.max(8, rect.left - tw - 8);
    if (top < 8) top = Math.min(vh - th - 8, rect.bottom + 8);
    tipEl.style.left = `${Math.round(left)}px`;
    tipEl.style.top = `${Math.round(top)}px`;
  };
  if (immediate) run();
  else tipTimer = window.setTimeout(run, 110);
}

export function hideTip(): void {
  const tipEl = document.getElementById("tip");
  window.clearTimeout(tipTimer);
  if (tipEl) tipEl.classList.remove("is-visible");
}

// Diagonal Pixel Wipe Overlay
let wipeActive = false;

export function playWipe(isMotionOn: () => boolean, onFull: () => void): void {
  const wipeCanvas = document.getElementById("wipe-canvas") as HTMLCanvasElement | null;
  if (!isMotionOn() || wipeActive || !wipeCanvas) {
    onFull();
    return;
  }
  const ctx = wipeCanvas.getContext("2d");
  if (!ctx) {
    onFull();
    return;
  }
  wipeActive = true;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  wipeCanvas.width = Math.round(w * dpr);
  wipeCanvas.height = Math.round(h * dpr);
  wipeCanvas.classList.add("is-active");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const cell = w >= 768 ? 48 : 32;
  const cols = Math.ceil(w / cell);
  const rows = Math.ceil(h / cell);
  const maxDiag = cols + rows - 2 || 1;
  const start = performance.now();
  let swapped = false;

  function step(now: number) {
    const elapsed = now - start;
    ctx!.clearRect(0, 0, w, h);
    if (elapsed < 260) {
      const prog = elapsed / 260;
      const limit = prog * (maxDiag + 1);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (c + r <= limit) {
            ctx!.fillStyle = TRACK_COLORS[(c + r) % 4];
            ctx!.fillRect(c * cell, r * cell, cell, cell);
          }
        }
      }
    } else {
      if (!swapped) {
        swapped = true;
        onFull();
      }
      const prog = Math.min(1, (elapsed - 260) / 260);
      const limit = prog * (maxDiag + 1);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (c + r > limit) {
            ctx!.fillStyle = TRACK_COLORS[(c + r) % 4];
            ctx!.fillRect(c * cell, r * cell, cell, cell);
          }
        }
      }
      if (prog >= 1) {
        wipeCanvas!.classList.remove("is-active");
        wipeActive = false;
        motion.remove(step);
      }
    }
  }
  motion.add(step);
}

// Fine-Pointer Square Pixel Trail
export function initTrail(isMotionOn: () => boolean): void {
  const trailCanvas = document.getElementById("trail-canvas") as HTMLCanvasElement | null;
  if (!trailCanvas || !window.matchMedia || !window.matchMedia("(pointer: fine)").matches) return;

  let trailCells: { gx: number; gy: number; born: number; color: string }[] = [];
  let trailRunning = false;
  let trailColorIdx = 0;
  let lastKey = "";

  function sizeCanvas() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    trailCanvas!.width = Math.round(w * dpr);
    trailCanvas!.height = Math.round(h * dpr);
    const ctx = trailCanvas!.getContext("2d");
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function tickTrail(now: number) {
    const ctx = trailCanvas!.getContext("2d");
    if (!ctx) {
      trailRunning = false;
      motion.remove(tickTrail);
      return;
    }
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);
    if (!isMotionOn()) {
      trailCells = [];
      trailRunning = false;
      motion.remove(tickTrail);
      return;
    }
    const alive: typeof trailCells = [];
    for (let i = 0; i < trailCells.length; i++) {
      const c = trailCells[i];
      const age = now - c.born;
      if (age >= 420) continue;
      alive.push(c);
      ctx.fillStyle = c.color;
      if (age < 140) ctx.fillRect(c.gx * 16, c.gy * 16, 16, 16);
      else if (age < 280) ctx.fillRect(c.gx * 16 + 4, c.gy * 16 + 4, 8, 8);
      else ctx.fillRect(c.gx * 16 + 6, c.gy * 16 + 6, 4, 4);
    }
    trailCells = alive;
    if (trailCells.length === 0) {
      trailRunning = false;
      motion.remove(tickTrail);
    }
  }

  sizeCanvas();
  window.addEventListener("resize", sizeCanvas, { passive: true });
  window.addEventListener("pointermove", e => {
    if (!isMotionOn() || document.documentElement.classList.contains("menu-open")) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const surfEl = el && el.closest ? el.closest("[data-surface]") : null;
    const surf = surfEl ? surfEl.getAttribute("data-surface") : "sodium";
    if (surf === "ink") return;
    const gx = Math.floor(e.clientX / 16);
    const gy = Math.floor(e.clientY / 16);
    const key = `${gx},${gy}`;
    if (key === lastKey) return;
    lastKey = key;
    const color = TRAIL_COLORS[trailColorIdx % TRAIL_COLORS.length];
    trailColorIdx++;
    trailCells.push({ gx, gy, born: performance.now(), color });
    if (trailCells.length > 14) trailCells.shift();
    if (!trailRunning) {
      trailRunning = true;
      motion.add(tickTrail);
    }
  }, { passive: true });
}

// L1 Hero Particle Morph Canvas
export function initHeroCanvas(
  isMotionOn: () => boolean,
  onCleanup: (fn: () => void) => void
): void {
  const canvas = document.getElementById("hero-canvas") as HTMLCanvasElement | null;
  const captionEl = document.getElementById("hero-cycle-caption");
  if (!canvas || !captionEl) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let cssW = 0;
  let cssH = 0;
  let dpr = 1;
  let isMobile = window.innerWidth < 768;
  let cycleIdx = 0;
  let particles: {
    sx: number; sy: number; tx: number; ty: number;
    x: number; y: number; vx: number; vy: number;
    delay: number; color: string; sparkle: boolean;
  }[] = [];
  let morphStart = 0;
  let morphDuration = 1200;
  let isAssembling = true;
  let holdTimer = 0;
  let inView = true;
  let running = false;
  let pointerX = -9999;
  let pointerY = -9999;

  const isTouchHero = () => Boolean(window.matchMedia && window.matchMedia("(hover: none), (pointer: coarse)").matches);
  const formatHeroCaption = (raw: string) =>
    isTouchHero() ? raw.replace("[click/tap or move cursor]", "[tap to cycle]") : raw;

  const setHeroCaption = (idx: number, animateSwap: boolean) => {
    if (!captionEl) return;
    const nextText = formatHeroCaption(HERO_CYCLE[idx].caption);
    if (captionEl.textContent === nextText) return;
    captionEl.textContent = nextText;
    if (!animateSwap || !isMotionOn() || typeof captionEl.animate !== "function") return;
    captionEl.getAnimations?.().forEach(a => a.cancel());
    const reduced = Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const anim = captionEl.animate(
      reduced
        ? [{ opacity: 0.25 }, { opacity: 1 }]
        : [
            { opacity: 0, transform: "translate3d(0, 6px, 0)", filter: "blur(2px)" },
            { opacity: 1, transform: "translate3d(0, 0, 0)", filter: "blur(0px)" }
          ],
      {
        duration: reduced ? 180 : 760,
        delay: reduced ? 0 : 80,
        easing: "cubic-bezier(0.23, 1, 0.32, 1)",
        fill: "both"
      }
    );
    anim.finished.then(() => anim.cancel()).catch(() => {});
  };

  const MAX_DESKTOP_COLS = Math.max(...HERO_CYCLE.map(it => layoutGlyphLines([it.desktop], 2, true).cols));
  const MAX_MOBILE_COLS = Math.max(...HERO_CYCLE.map(it => layoutGlyphLines(it.mobile, 2, true).cols));
  const easeFluidMorph = cubicBezier(0.42, 0.04, 0.18, 1);

  function getTargetLayout(idx: number) {
    const item = HERO_CYCLE[idx];
    const lines = isMobile ? item.mobile : [item.desktop];
    const layout = layoutGlyphLines(lines, 2, true);
    const totalCols = isMobile ? MAX_MOBILE_COLS : MAX_DESKTOP_COLS;
    const totalRows = Math.max(9, layout.rows);
    const oy = Math.max(0, Math.floor((totalRows - layout.rows) / 2));
    const aligned = layout.cells
      .map(c => ({ x: c.x, y: c.y + oy }))
      .sort((a, b) => (a.x - b.x) || (a.y - b.y));
    return { totalCols, totalRows, cells: aligned };
  }

  function sizeCanvas() {
    const rect = canvas!.getBoundingClientRect();
    isMobile = window.innerWidth < 768;
    cssW = rect.width;
    cssH = rect.height;
    if (cssW <= 0 || cssH <= 0) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas!.width = Math.round(cssW * dpr);
    canvas!.height = Math.round(cssH * dpr);
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function buildParticlesForTarget(idx: number, assembleFromRandom: boolean) {
    const t = getTargetLayout(idx);
    const rng = makeRng(hashStr("gs-hero-" + idx + "-" + Date.now()));
    const newParticles: typeof particles = [];
    const targetCells = t.cells;
    const oldParticles = particles;

    if (assembleFromRandom || oldParticles.length === 0) {
      // Opening pixel-editorial formation: architectural & grid clusters sweep into the hero wordmark
      for (let i = 0; i < targetCells.length; i++) {
        const tc = targetCells[i];
        const cluster = i % 3;
        const startX = assembleFromRandom
          ? (cluster === 0
              ? (i % 7) * 2.2
              : cluster === 1
                ? t.totalCols - 2 - (i % 6) * 2.2
                : t.totalCols * 0.5 + (rng() - 0.5) * 18)
          : tc.x;
        const startY = assembleFromRandom
          ? (cluster === 2 ? 0.25 + rng() * 0.75 : (i % t.totalRows))
          : tc.y;
        const isSparkle = assembleFromRandom && rng() < 0.42;
        newParticles.push({
          sx: startX,
          sy: startY,
          tx: tc.x,
          ty: tc.y,
          x: startX,
          y: startY,
          vx: 0,
          vy: 0,
          delay: assembleFromRandom ? (tc.x / t.totalCols) * 480 + rng() * 180 : 0,
          color: isSparkle ? TRACK_COLORS[i % TRACK_COLORS.length] : TOKENS.ink,
          sparkle: isSparkle
        });
      }
      isAssembling = assembleFromRandom;
      morphDuration = 1350;
    } else {
      const sortedOld = oldParticles.slice().sort((a, b) => (a.x - b.x) || (a.y - b.y));
      const count = targetCells.length;
      for (let i = 0; i < count; i++) {
        const srcIdx = Math.min(sortedOld.length - 1, Math.floor((i * sortedOld.length) / count));
        const src = sortedOld[srcIdx];
        const dst = targetCells[i];
        const isSparkle = rng() < 0.08;
        newParticles.push({
          sx: src.x,
          sy: src.y,
          tx: dst.x,
          ty: dst.y,
          x: src.x,
          y: src.y,
          vx: 0,
          vy: 0,
          delay: (dst.x / t.totalCols) * 160,
          color: isSparkle ? TRACK_COLORS[i % 4] : TOKENS.ink,
          sparkle: isSparkle
        });
      }
      isAssembling = false;
      morphDuration = 760;
    }
    particles = newParticles;
    morphStart = performance.now();
    setHeroCaption(idx, !assembleFromRandom);
  }

  function drawHeroMicroSquares(now: number, animated: boolean) {
    if (cssW <= 0 || cssH <= 0) return;
    const sq = Math.max(5, Math.min(9, Math.round(cssW / 160)));
    const tick = animated ? Math.floor(now / 650) : 0;
    const anchors: [number, number][] = [
      [0.015, 0.06], [0.025, 0.14], [0.04, 0.08], [0.065, 0.05],
      [0.92, 0.05], [0.945, 0.11], [0.965, 0.06], [0.975, 0.16],
      [0.02, 0.86], [0.038, 0.92], [0.058, 0.88], [0.08, 0.93],
      [0.91, 0.89], [0.935, 0.84], [0.955, 0.92], [0.975, 0.87],
      [0.24, 0.04], [0.51, 0.04], [0.74, 0.04],
      [0.32, 0.93], [0.64, 0.93], [0.82, 0.93]
    ];
    for (let i = 0; i < anchors.length; i++) {
      const [rx, ry] = anchors[i];
      if (animated && (i + tick) % 5 === 0) continue;
      ctx!.fillStyle = TRAIL_COLORS[(i + tick) % TRAIL_COLORS.length];
      const sx = Math.max(4, Math.min(Math.max(4, cssW - sq - 4), Math.round(rx * cssW)));
      const sy = Math.max(4, Math.min(Math.max(4, cssH - sq - 4), Math.round(ry * cssH)));
      ctx!.fillRect(sx, sy, sq, sq);
    }
  }

  function drawStatic() {
    sizeCanvas();
    if (cssW <= 0) return;
    const t = getTargetLayout(0);
    const cellW = cssW / t.totalCols;
    const cellH = Math.min(cellW / 1.2, cssH / t.totalRows);
    const yOff = Math.max(0, (cssH - t.totalRows * cellH) / 2);
    ctx!.fillStyle = TOKENS.sodium;
    ctx!.fillRect(0, 0, cssW, cssH);
    drawHeroMicroSquares(0, false);
    ctx!.fillStyle = TOKENS.ink;
    for (let i = 0; i < t.cells.length; i++) {
      const c = t.cells[i];
      const x0 = Math.round(c.x * cellW * dpr) / dpr;
      const y0 = Math.round((yOff + c.y * cellH) * dpr) / dpr;
      const x1 = Math.round((c.x + 1) * cellW * dpr) / dpr;
      const y1 = Math.round((yOff + (c.y + 1) * cellH) * dpr) / dpr;
      ctx!.fillRect(x0, y0, x1 - x0, y1 - y0);
    }
    setHeroCaption(0, false);
  }

  function step(now: number) {
    if (!isMotionOn()) {
      running = false;
      motion.remove(step);
      drawStatic();
      return;
    }
    if (cssW <= 0) sizeCanvas();
    if (cssW <= 0) return;

    const t = getTargetLayout(cycleIdx);
    const cellW = cssW / t.totalCols;
    const cellH = Math.min(cellW / 1.2, cssH / t.totalRows);
    const yOff = Math.max(0, (cssH - t.totalRows * cellH) / 2);
    const elapsed = now - morphStart;
    const easeFn = isAssembling ? easeAssemble : easeFluidMorph;
    const repelRadius = cellW * 3.5;
    const maxDisp = 1.65;

    ctx!.fillStyle = TOKENS.sodium;
    ctx!.fillRect(0, 0, cssW, cssH);
    drawHeroMicroSquares(now, true);

    const buckets = new Map<string, typeof particles>();
    buckets.set(TOKENS.ink, []);
    let allSettled = pointerX < -5000;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const localT = Math.min(1, Math.max(0, (elapsed - p.delay) / morphDuration));
      const e = easeFn(localT);
      const baseX = p.sx + (p.tx - p.sx) * e;
      const baseY = p.sy + (p.ty - p.sy) * e;

      let targetDx = 0;
      let targetDy = 0;
      if (pointerX > -5000) {
        const px = (baseX + 0.5) * cellW;
        const py = yOff + (baseY + 0.5) * cellH;
        const dx = px - pointerX;
        const dy = py - pointerY;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.001 && dist < repelRadius) {
          const push = (1 - dist / repelRadius) * maxDisp;
          targetDx = (dx / dist) * push;
          targetDy = (dy / dist) * push;
        }
      }

      if (localT >= 1 && pointerX < -5000) {
        p.vx = 0;
        p.vy = 0;
        p.x = p.tx;
        p.y = p.ty;
      } else {
        allSettled = false;
        p.vx = (p.vx + (targetDx - (p.x - baseX)) * 0.12) * 0.8;
        p.vy = (p.vy + (targetDy - (p.y - baseY)) * 0.12) * 0.8;
        p.x = baseX + (p.x - baseX) + p.vx;
        p.y = baseY + (p.y - baseY) + p.vy;
      }

      const col = p.sparkle && elapsed < 680 ? p.color : TOKENS.ink;
      if (!buckets.has(col)) buckets.set(col, []);
      buckets.get(col)!.push(p);
    }

    if (allSettled && elapsed >= 680) {
      ctx!.fillStyle = TOKENS.ink;
      const rowMap = new Map<number, number[]>();
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!rowMap.has(p.ty)) rowMap.set(p.ty, []);
        rowMap.get(p.ty)!.push(p.tx);
      }
      rowMap.forEach((xs, y) => {
        xs.sort((a, b) => a - b);
        let start = xs[0];
        let prev = xs[0];
        const y0 = Math.round((yOff + y * cellH) * dpr) / dpr;
        const y1 = Math.round((yOff + (y + 1) * cellH) * dpr) / dpr;
        for (let k = 1; k <= xs.length; k++) {
          if (k < xs.length && (xs[k] === prev + 1 || xs[k] === prev)) {
            prev = xs[k];
          } else {
            const x0 = Math.round(start * cellW * dpr) / dpr;
            const x1 = Math.round((prev + 1) * cellW * dpr) / dpr;
            ctx!.fillRect(x0, y0, x1 - x0, y1 - y0);
            if (k < xs.length) {
              start = xs[k];
              prev = xs[k];
            }
          }
        }
      });
    } else {
      const cw = cellW + 0.55;
      const ch = cellH + 0.55;
      buckets.forEach((list, col) => {
        ctx!.fillStyle = col;
        for (let i = 0; i < list.length; i++) {
          const p = list[i];
          ctx!.fillRect(p.x * cellW, yOff + p.y * cellH, cw, ch);
        }
      });
    }
  }

  function scheduleNext() {
    window.clearTimeout(holdTimer);
    if (!isMotionOn() || !inView) return;
    holdTimer = window.setTimeout(() => {
      if (!isMotionOn() || !inView || document.hidden) return;
      cycleIdx = (cycleIdx + 1) % HERO_CYCLE.length;
      buildParticlesForTarget(cycleIdx, false);
      scheduleNext();
    }, 3400 + morphDuration);
  }

  function startLoop() {
    if (!isMotionOn()) {
      drawStatic();
      return;
    }
    if (!running) {
      running = true;
      motion.add(step);
    }
    scheduleNext();
  }

  function stopLoop() {
    window.clearTimeout(holdTimer);
    if (running) {
      running = false;
      motion.remove(step);
    }
  }

  sizeCanvas();
  if (isMotionOn()) {
    buildParticlesForTarget(0, true);
    startLoop();
  } else {
    drawStatic();
  }

  const advanceCycle = () => {
    if (!isMotionOn()) return;
    cycleIdx = (cycleIdx + 1) % HERO_CYCLE.length;
    buildParticlesForTarget(cycleIdx, false);
    scheduleNext();
  };

  canvas.addEventListener("click", advanceCycle);
  captionEl.addEventListener("click", advanceCycle);

  if (window.matchMedia && window.matchMedia("(pointer: fine)").matches) {
    canvas.addEventListener("pointermove", e => {
      const r = canvas.getBoundingClientRect();
      pointerX = e.clientX - r.left;
      pointerY = e.clientY - r.top;
    }, { passive: true });
    canvas.addEventListener("pointerleave", () => {
      pointerX = -9999;
      pointerY = -9999;
    });
  }

  const io = new IntersectionObserver(entries => {
    for (const entry of entries) {
      inView = entry.intersectionRatio >= 0.1;
      if (inView && isMotionOn()) startLoop();
      else stopLoop();
    }
  }, { threshold: [0, 0.1] });
  io.observe(canvas);

  let rTimer = 0;
  const ro = new ResizeObserver(() => {
    window.clearTimeout(rTimer);
    rTimer = window.setTimeout(() => {
      const wasMob = isMobile;
      sizeCanvas();
      if (!isMotionOn()) drawStatic();
      else if (wasMob !== isMobile) buildParticlesForTarget(cycleIdx, false);
      else setHeroCaption(cycleIdx, false);
    }, 150);
  });
  ro.observe(canvas);

  const onMotionChange = () => {
    if (isMotionOn()) {
      cycleIdx = 0;
      buildParticlesForTarget(0, true);
      startLoop();
    } else {
      stopLoop();
      drawStatic();
    }
  };
  window.addEventListener("gs:motionchange", onMotionChange);

  onCleanup(() => {
    stopLoop();
    io.disconnect();
    ro.disconnect();
    window.clearTimeout(rTimer);
    window.removeEventListener("gs:motionchange", onMotionChange);
  });
}

// Media + Pixel Resolution Scrubber Canvas (works for real photos & procedural weaves!)
export interface MediaCanvasController {
  setResolution: (gridCols: number) => void; // 0 = Full HD photo, >0 = pixelated to gridCols
}

export function initMediaCanvas(
  canvas: HTMLCanvasElement,
  opts: {
    imageSrc?: string;
    seedKey: string;
    palette: [string, string, string, string];
    initialGrid?: number; // 0 = full HD
    cropY?: number; // 0..1 vertical crop alignment (default 0.5)
    pixelTint?: boolean; // apply brand palette tint to pixelated steps
    bgFill?: string; // solid background behind transparent images
    bgWeave?: boolean; // subtle low-opacity geometric weave behind transparent images
    hoverPixelate?: boolean;
    isMotionOn: () => boolean;
    onCleanup: (fn: () => void) => void;
  }
): MediaCanvasController {
  const ctx = canvas.getContext("2d");
  const offscreen = document.createElement("canvas");
  const offCtx = offscreen.getContext("2d", { willReadFrequently: true });
  let img: HTMLImageElement | null = null;
  let imgLoaded = false;
  let targetGrid = opts.initialGrid ?? 0;
  let currentGrid = targetGrid;
  let animFrame = 0;
  let hoverActive = false;
  let lastW = 0;
  let lastH = 0;

  // Procedural fallback artwork (geometric pixel composition)
  function drawProcedural(w: number, h: number, cols: number, swapColors: boolean) {
    if (!ctx) return;
    const gridCols = cols > 0 ? cols : 24;
    const gridRows = Math.max(8, Math.round((gridCols * h) / Math.max(1, w)));
    const cw = w / gridCols;
    const ch = h / gridRows;
    const [c0, c1, c2, c3] = swapColors
      ? [opts.palette[1], opts.palette[0], opts.palette[2], opts.palette[3]]
      : opts.palette;
    const seed = hashStr(opts.seedKey);

    ctx.fillStyle = c0;
    ctx.fillRect(0, 0, w, h);

    for (let y = 0; y < gridRows; y++) {
      for (let x = 0; x < gridCols; x++) {
        const pattern = seed % 3;
        let fill: string | null = null;
        if (pattern === 0) {
          const bx = Math.floor((x + (swapColors ? 1 : 0)) / 3);
          const by = Math.floor(y / 3);
          if ((bx + by) % 2 === 0 && (x % 3 === 1 || y % 3 === 1)) fill = c1;
          else if ((x === Math.floor(gridCols / 2) || y === Math.floor(gridRows / 2)) && (x + y) % 2 === 0) fill = c2;
          else if (x > gridCols * 0.65 && y < gridRows * 0.35 && (x + y) % 3 === 0) fill = c3;
        } else if (pattern === 1) {
          const dx = Math.abs(x - gridCols / 2) / (gridCols / 2);
          const dy = Math.abs(y - gridRows / 2) / (gridRows / 2);
          const ring = Math.floor((dx + dy) * 5);
          if (ring % 2 === 0) fill = c1;
          else if (ring === 3) fill = c2;
        } else {
          const px = (x + (swapColors ? 2 : 0)) % 6;
          const py = y % 6;
          if ((px < 2) !== (py < 2)) fill = c1;
          else if (px === 2 && py === 2) fill = c2;
          else if (x < gridCols * 0.28 && y > gridRows * 0.7) fill = c3;
        }
        if (fill) {
          ctx.fillStyle = fill;
          ctx.fillRect(Math.floor(x * cw), Math.floor(y * ch), Math.ceil(cw), Math.ceil(ch));
        }
      }
    }
  }

  function sizeCanvas(): boolean {
    const rect = canvas.getBoundingClientRect();
    const w = Math.round(rect.width);
    const h = Math.round(rect.height);
    if (w <= 0 || h <= 0) return false;
    if (w !== lastW || h !== lastH) {
      lastW = w;
      lastH = h;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    return true;
  }

  function tintPixels(gw: number, gh: number, gridCols: number) {
    if (!offCtx) return;
    // Stronger palette tint at coarse pixelation (8x8), fading out toward original
    const strength = Math.max(0.18, Math.min(0.78, 1 - (gridCols - 8) / 72));
    const imgData = offCtx.getImageData(0, 0, gw, gh);
    const d = imgData.data;
    // Brand palette stops: ink -> cobalt blue -> emerald green -> mint
    const stops: [number, number, number][] = [
      [10, 10, 10],     // ink
      [20, 86, 209],    // blue
      [110, 231, 183],  // mint
      [184, 242, 214]   // sodium mint
    ];
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 16) continue;
      const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
      const pos = Math.min(2.999, Math.max(0, lum * 3));
      const idx = Math.floor(pos);
      const t = pos - idx;
      const a = stops[idx];
      const b = stops[idx + 1];
      const tr = a[0] + (b[0] - a[0]) * t;
      const tg = a[1] + (b[1] - a[1]) * t;
      const tb = a[2] + (b[2] - a[2]) * t;
      d[i] = Math.round(d[i] * (1 - strength) + tr * strength);
      d[i + 1] = Math.round(d[i + 1] * (1 - strength) + tg * strength);
      d[i + 2] = Math.round(d[i + 2] * (1 - strength) + tb * strength);
    }
    offCtx.putImageData(imgData, 0, 0);
  }

  function render(gridCols: number) {
    if (!ctx || !sizeCanvas()) return;
    const w = lastW;
    const h = lastH;

    if (!imgLoaded || !img) {
      drawProcedural(w, h, gridCols, hoverActive);
      return;
    }

    // Cover crop calculation
    const iw = img.naturalWidth || 1;
    const ih = img.naturalHeight || 1;
    const scale = Math.max(w / iw, h / ih);
    const sw = w / scale;
    const sh = h / scale;
    const sx = (iw - sw) / 2;
    const sy = (ih - sh) * (opts.cropY ?? 0.5);

    ctx.fillStyle = opts.bgFill || TOKENS.paper;
    ctx.fillRect(0, 0, w, h);

    if (opts.bgWeave) {
      const cell = Math.max(10, Math.round(w / 32));
      const cols = Math.ceil(w / cell);
      const rows = Math.ceil(h / cell);
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const px = x % 4;
          const py = y % 4;
          ctx.fillStyle = (px === 1 || py === 1) ? opts.palette[0] : opts.palette[1];
          ctx.fillRect(x * cell, y * cell, cell, cell);
        }
      }
    }

    if (gridCols <= 0) {
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    } else if (offCtx) {
      const gw = Math.max(4, gridCols);
      const gh = Math.max(4, Math.round((gw * h) / Math.max(1, w)));
      offscreen.width = gw;
      offscreen.height = gh;
      offCtx.imageSmoothingEnabled = true;
      offCtx.drawImage(img, sx, sy, sw, sh, 0, 0, gw, gh);
      if (opts.pixelTint) tintPixels(gw, gh, gridCols);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(offscreen, 0, 0, gw, gh, 0, 0, w, h);
      ctx.imageSmoothingEnabled = true;
    }
  }

  function animateTo(nextGrid: number) {
    targetGrid = nextGrid;
    window.clearInterval(animFrame);
    if (!opts.isMotionOn()) {
      currentGrid = nextGrid;
      render(currentGrid);
      return;
    }
    // Stepped transition through intermediate pixel densities (signature RASTER motion!)
    const steps = nextGrid === 0
      ? [16, 36, 72, 0]
      : [48, 24, nextGrid];
    let idx = 0;
    animFrame = window.setInterval(() => {
      currentGrid = steps[idx];
      render(currentGrid);
      idx++;
      if (idx >= steps.length) {
        window.clearInterval(animFrame);
        currentGrid = nextGrid;
        render(currentGrid);
      }
    }, 55);
  }

  if (opts.imageSrc) {
    img = new Image();
    img.referrerPolicy = "no-referrer";
    img.onload = () => {
      imgLoaded = true;
      render(currentGrid);
    };
    img.onerror = () => {
      imgLoaded = false;
      render(currentGrid);
    };
    img.src = opts.imageSrc;
  }

  // Hover stepped pixel pulse on project cards
  const hoverEl = canvas.closest("a") || canvas;
  if (opts.hoverPixelate && window.matchMedia && window.matchMedia("(hover: hover)").matches) {
    const onEnter = () => {
      hoverActive = true;
      if (!opts.isMotionOn()) {
        render(imgLoaded ? 0 : 16);
        return;
      }
      if (imgLoaded) {
        window.clearInterval(animFrame);
        const seq = [18, 32, 64, 0];
        let k = 0;
        animFrame = window.setInterval(() => {
          render(seq[k]);
          k++;
          if (k >= seq.length) window.clearInterval(animFrame);
        }, 48);
      } else {
        render(18);
      }
    };
    const onLeave = () => {
      hoverActive = false;
      window.clearInterval(animFrame);
      render(targetGrid);
    };
    hoverEl.addEventListener("mouseenter", onEnter);
    hoverEl.addEventListener("mouseleave", onLeave);
    hoverEl.addEventListener("focusin", onEnter);
    hoverEl.addEventListener("focusout", onLeave);
  }

  let rTimer = 0;
  const ro = new ResizeObserver(() => {
    window.clearTimeout(rTimer);
    rTimer = window.setTimeout(() => render(currentGrid), 120);
  });
  ro.observe(canvas);

  window.requestAnimationFrame(() => render(currentGrid));

  opts.onCleanup(() => {
    window.clearInterval(animFrame);
    window.clearTimeout(rTimer);
    ro.disconnect();
  });

  return {
    setResolution(gridCols: number) {
      animateTo(gridCols);
    }
  };
}
