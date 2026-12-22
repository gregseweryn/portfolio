import { inject as injectAnalytics } from "@vercel/analytics";
import {
  CAPABILITIES,
  COPY,
  DEFAULT_PROJECTS,
  DISCIPLINES,
  DisciplineId,
  EXPERIENCE_LIST,
  HERO_CYCLE,
  KRAKOW_THESIS_DATA,
  NAV_ITEMS,
  PETCARE_CASE_DATA,
  PORTFOLIO_META,
  PORTRAIT_IMAGE,
  PROCESS_STAGES,
  ProjectItem,
  TOKENS,
  TOOLKIT_GROUPS,
  WORK_EXPERIENCE,
  WORKING_PRINCIPLES
} from "./data";
import {
  esc,
  hideTip,
  initHeroCanvas,
  initMediaCanvas,
  initTrail,
  makeRng,
  normText,
  playWipe,
  svgBitmapText,
  svgPixelIcon,
  TRACK_COLORS
} from "./canvas";
import { defaultMonogramGrid } from "./studio";

function storageGet<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function storageSet(key: string, val: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // Ignore storage quota / private mode
  }
}

const BADGE_STORAGE_KEY = "gs.portfolio.en.badge.v2";

const prefersReduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const savedMotion = storageGet<boolean | null>("gs.portfolio.motion", null);

const savedBadge = storageGet<{ grid: string; subtitle: string } | null>(BADGE_STORAGE_KEY, null);
const initialBadge = savedBadge && typeof savedBadge.grid === "string" && savedBadge.grid.length === 256
  ? savedBadge
  : { grid: defaultMonogramGrid(), subtitle: "UX Researcher & Product Designer, Kraków" };

const state = {
  motionOn: savedMotion === null ? !prefersReduce : Boolean(savedMotion),
  projects: DEFAULT_PROJECTS.slice() as ProjectItem[],
  badge: initialBadge,
  projectsFilter: { disciplines: [] as DisciplineId[], sort: "newest" as "newest" | "az" },
  routeCleanup: [] as (() => void)[]
};

const disciplineById = (id: DisciplineId) => DISCIPLINES.find(d => d.id === id) || DISCIPLINES[0];

function setMotionState(on: boolean): void {
  state.motionOn = Boolean(on);
  storageSet("gs.portfolio.motion", state.motionOn);
  document.documentElement.classList.toggle("motion-on", state.motionOn);
  const label = state.motionOn ? "motion: on" : "motion: off";
  ["motion-toggle-desktop", "motion-toggle-mobile"].forEach(id => {
    const btn = document.getElementById(id);
    if (btn) {
      const span = btn.querySelector("span");
      if (span) span.textContent = label;
      else btn.textContent = label;
      btn.setAttribute("aria-pressed", state.motionOn ? "true" : "false");
    }
  });
  window.dispatchEvent(new CustomEvent("gs:motionchange", { detail: { on: state.motionOn } }));
}

function addCleanup(fn: () => void): void {
  state.routeCleanup.push(fn);
}

// Header, Footer & Mobile Menu
function initChrome(): void {
  const logoLink = document.getElementById("header-logo-link")!;
  logoLink.innerHTML = svgBitmapText(PORTFOLIO_META.name, 2, "currentColor", {
    perCell: true,
    className: "logo-svg",
    ariaHidden: true
  });

  // Signature 3-step pixel hover jitter on wordmark
  if (window.matchMedia && window.matchMedia("(pointer: fine)").matches) {
    let jitterTimer = 0;
    logoLink.addEventListener("mouseenter", () => {
      if (!state.motionOn) return;
      const rects = Array.from(logoLink.querySelectorAll("rect"));
      const dirs = [[5, 0], [-5, 0], [0, 4], [0, -4], [5, 4], [-5, -4]];
      const rng = makeRng(Date.now());
      let step = 0;
      window.clearInterval(jitterTimer);
      const apply = () => {
        step++;
        if (step > 3) {
          rects.forEach(r => {
            r.setAttribute("x", String(Number(r.dataset.gx) * 5));
            r.setAttribute("y", String(Number(r.dataset.gy) * 4));
          });
          window.clearInterval(jitterTimer);
          return;
        }
        rects.forEach(r => {
          const bx = Number(r.dataset.gx) * 5;
          const by = Number(r.dataset.gy) * 4;
          if (step === 3) {
            r.setAttribute("x", String(bx));
            r.setAttribute("y", String(by));
          } else {
            const d = dirs[Math.floor(rng() * dirs.length)];
            r.setAttribute("x", String(bx + d[0]));
            r.setAttribute("y", String(by + d[1]));
          }
        });
      };
      apply();
      jitterTimer = window.setInterval(apply, 60);
    });
  }

  const headerNav = document.getElementById("header-nav")!;
  headerNav.innerHTML = NAV_ITEMS.map(n =>
    `<a class="nav-link t-micro u-anim" href="${esc(n.href)}">${esc(n.label)}</a>`
  ).join("");

  const menuNav = document.getElementById("menu-nav")!;
  menuNav.innerHTML = NAV_ITEMS.map(n => `<a class="t-h1" href="${esc(n.href)}">${esc(n.label)}</a>`).join("");

  const footer = document.getElementById("site-footer")!;
  const stairCells = 96;
  const stairPalette = [TOKENS.blue, TOKENS.pink, TOKENS.lavender, TOKENS.green, TOKENS.mint, TOKENS.sodium];
  const renderStairRects = (phase: number) => {
    let out = "";
    for (let i = 0; i < stairCells; i++) {
      const col = stairPalette[(Math.floor(i / 4) + phase) % stairPalette.length];
      out += `<rect x="${i}" y="0" width="1" height="1" fill="${col}"/>`;
    }
    return out;
  };
  footer.innerHTML = `
    <div class="grid">
      <div class="col-full">
        ${svgBitmapText(PORTFOLIO_META.name, 8, TOKENS.sodium, { fluid: true, className: "footer-logo-svg", ariaHidden: true })}
      </div>
    </div>
    <div class="grid footer-cols">
      <div class="footer-block">
        <p class="t-micro footer-block-head">location</p>
        <p class="t-small">${esc(PORTFOLIO_META.shortName)}<br>${esc(PORTFOLIO_META.city)}<br><a class="u-anim" href="mailto:${esc(PORTFOLIO_META.email)}">${esc(PORTFOLIO_META.email)}</a><br><span class="footer-social-links"><a class="u-anim" href="${esc(PORTFOLIO_META.linkedin)}" target="_blank" rel="noopener noreferrer">linkedin ↗</a><a class="u-anim" href="${esc(PORTFOLIO_META.github)}" target="_blank" rel="noopener noreferrer">github ↗</a></span></p>
      </div>
      <div class="footer-block">
        <p class="t-micro footer-block-head">status</p>
        <p class="t-small">${esc(PORTFOLIO_META.availability)}<br>Seeking my first role in UX Research or Product Design<br><a class="u-anim" href="mailto:${esc(PORTFOLIO_META.email)}?subject=${encodeURIComponent("CV Request - Grzegorz Seweryn")}">request cv / resume ↗</a></p>
      </div>
      <div class="footer-block">
        <p class="t-micro footer-block-head">pages</p>
        <ul class="footer-nav-list">
          ${NAV_ITEMS.map(n => `<li><a class="btn-text t-small u-anim" href="${esc(n.href)}">${esc(n.label)}</a></li>`).join("")}
        </ul>
      </div>
    </div>
    <div class="grid footer-bottom">
      <p class="footer-honesty t-small">${esc(COPY.honesty)}</p>
      <p class="footer-ver t-micro">kraków 2026</p>
    </div>
    <svg class="footer-staircase" id="footer-staircase" viewBox="0 0 ${stairCells} 1" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true">${renderStairRects(0)}</svg>
  `;

  const stairEl = document.getElementById("footer-staircase");
  if (stairEl) {
    let stairPhase = 0;
    const stepStair = () => {
      if (!state.motionOn || document.hidden) return;
      stairPhase = (stairPhase + 1) % stairPalette.length;
      stairEl.innerHTML = renderStairRects(stairPhase);
    };
    window.setInterval(stepStair, 420);
    stairEl.addEventListener("mouseenter", () => {
      if (!state.motionOn) return;
      stairPhase = (stairPhase + 2) % stairPalette.length;
      stairEl.innerHTML = renderStairRects(stairPhase);
    });
  }

  document.getElementById("motion-toggle-desktop")!.addEventListener("click", () => setMotionState(!state.motionOn));
  document.getElementById("motion-toggle-mobile")!.addEventListener("click", () => setMotionState(!state.motionOn));
  setMotionState(state.motionOn);

  const menuEl = document.getElementById("menu")!;
  const openBtn = document.getElementById("menu-open-btn")!;
  const closeBtn = document.getElementById("menu-close-btn")!;
  const bgNodes = ["site-header", "main", "site-footer", "top-btn"]
    .map(id => document.getElementById(id))
    .filter((el): el is HTMLElement => Boolean(el));

  function setBackgroundInert(isInert: boolean) {
    bgNodes.forEach(el => {
      (el as HTMLElement & { inert: boolean }).inert = isInert;
      if (isInert) el.setAttribute("aria-hidden", "true");
      else el.removeAttribute("aria-hidden");
    });
  }

  function closeMenu(returnFocus: boolean) {
    menuEl.classList.remove("is-open");
    document.documentElement.classList.remove("menu-open");
    setBackgroundInert(false);
    openBtn.setAttribute("aria-expanded", "false");
    if (returnFocus) openBtn.focus();
  }

  function openMenu() {
    playWipe(() => state.motionOn, () => {
      menuEl.classList.add("is-open");
      document.documentElement.classList.add("menu-open");
      setBackgroundInert(true);
      openBtn.setAttribute("aria-expanded", "true");
      closeBtn.focus();
    });
  }

  openBtn.addEventListener("click", openMenu);
  closeBtn.addEventListener("click", () => closeMenu(true));
  menuEl.addEventListener("click", e => {
    if ((e.target as Element).closest("a")) closeMenu(false);
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && menuEl.classList.contains("is-open")) {
      e.preventDefault();
      closeMenu(true);
    }
  });

  const topBtn = document.getElementById("top-btn")!;
  topBtn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: state.motionOn ? "smooth" : "auto" });
  });

  document.addEventListener("keydown", e => {
    if (e.key === "Escape") hideTip();
  });
}

// Dynamic Surface Sync & Stepped Scroll Reveals
let surfaceHeaderIO: IntersectionObserver | null = null;
let surfaceBottomIO: IntersectionObserver | null = null;
let revealIO: IntersectionObserver | null = null;

function setupObservers(): void {
  if (surfaceHeaderIO) surfaceHeaderIO.disconnect();
  if (surfaceBottomIO) surfaceBottomIO.disconnect();
  if (revealIO) revealIO.disconnect();

  const header = document.getElementById("site-header")!;
  const topBtn = document.getElementById("top-btn")!;
  const surfaceEls = Array.from(document.querySelectorAll<HTMLElement>("[data-surface]")).filter(
    el => el.id !== "site-header" && el.id !== "menu" && el.id !== "top-btn"
  );

  const setHeaderSurface = (surf: string | null) => {
    if (surf) header.setAttribute("data-surface", surf);
  };
  const setBottomSurface = (surf: string | null) => {
    if (surf) topBtn.setAttribute("data-surface", surf);
  };

  const syncSurfacesAtScroll = () => {
    const hh = header.getBoundingClientRect().height || 64;
    const topY = hh + 4;
    const botY = window.innerHeight - 20;
    for (const el of surfaceEls) {
      const r = el.getBoundingClientRect();
      if (r.top <= topY && r.bottom >= topY) setHeaderSurface(el.getAttribute("data-surface"));
      if (r.top <= botY && r.bottom >= botY) setBottomSurface(el.getAttribute("data-surface"));
    }
    topBtn.classList.toggle("is-visible", window.scrollY >= window.innerHeight);
  };

  surfaceHeaderIO = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) setHeaderSurface(entry.target.getAttribute("data-surface"));
    }
  }, { rootMargin: "-65px 0px -88% 0px" });

  surfaceBottomIO = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) setBottomSurface(entry.target.getAttribute("data-surface"));
    }
  }, { rootMargin: "-95% 0px -1px 0px" });

  surfaceEls.forEach(el => {
    surfaceHeaderIO!.observe(el);
    surfaceBottomIO!.observe(el);
  });

  window.addEventListener("scroll", syncSurfacesAtScroll, { passive: true });
  addCleanup(() => window.removeEventListener("scroll", syncSurfacesAtScroll));
  syncSurfacesAtScroll();

  const revealEls = Array.from(document.querySelectorAll<HTMLElement>(".reveal-text, .reveal-block"));
  if (!state.motionOn) {
    revealEls.forEach(el => {
      el.classList.remove("is-pending");
      el.classList.add("is-shown");
    });
  } else {
    revealEls.forEach(el => el.classList.add("is-pending"));
    revealIO = new IntersectionObserver(entries => {
      let batch = 0;
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const el = entry.target;
          const delay = Math.min(batch, 3) * 25;
          batch++;
          window.setTimeout(() => {
            el.classList.remove("is-pending");
            el.classList.add("is-shown");
          }, delay);
          revealIO!.unobserve(el);
        }
      }
    }, { threshold: 0.04, rootMargin: "0px 0px 80px 0px" });
    revealEls.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.96 && r.bottom > 0) {
        el.classList.remove("is-pending");
        el.classList.add("is-shown");
      } else {
        revealIO!.observe(el);
      }
    });
  }
}

// Reusable Project Card Markup
function projectCardMarkup(p: ProjectItem): string {
  const disc = disciplineById(p.discipline);
  const titleId = `card-title-${esc(p.id)}`;
  const metricsHtml = p.proofMetrics && p.proofMetrics.length > 0
    ? `<ul class="project-card-metrics" aria-label="Key evidence">${p.proofMetrics.map(m => `<li class="project-metric-chip t-micro tnum">${esc(m)}</li>`).join("")}</ul>`
    : "";
  return `
    <article class="project-card reveal-block" data-pid="${esc(p.id)}">
      <a class="project-card-link" href="/work/${esc(p.id)}" aria-labelledby="${titleId}">
        <div class="project-media-frame${p.id === "petcare" ? " is-petcare" : ""}">
          ${p.image ? `<img class="project-media-img" src="${esc(p.image)}" alt="${esc(p.title)} — ${esc(p.client)}" width="1200" height="900" loading="lazy" decoding="async">` : ""}
          <canvas class="project-media-canvas" data-pcanvas="${esc(p.id)}" aria-hidden="true"></canvas>
        </div>
        <div class="project-card-bar" style="background-color:${disc.chipBg};"></div>
        <div class="project-card-meta t-micro">
          <span class="tnum">${esc(p.year)}</span>
          <span class="disc-meta"><span class="disc-square" style="background:${disc.chipBg};"></span>${esc(disc.label)}</span>
          <span>${esc(p.client.toLowerCase())}</span>
        </div>
        <h3 class="t-lead project-card-title" id="${titleId}">${esc(p.title)}</h3>
        <p class="t-small project-card-summary">${esc(p.summary)}</p>
        ${metricsHtml}
      </a>
    </article>
  `;
}

function mountProjectCanvases(container: HTMLElement, list: ProjectItem[]): void {
  list.forEach(p => {
    const canvas = container.querySelector<HTMLCanvasElement>(`canvas[data-pcanvas="${CSS.escape(p.id)}"]`);
    if (!canvas) return;
    const isPetcare = p.id === "petcare";
    initMediaCanvas(canvas, {
      imageSrc: p.image,
      seedKey: p.id,
      palette: p.accentPal,
      initialGrid: 0,
      bgFill: isPetcare ? "#EDE8DF" : undefined,
      bgWeave: isPetcare,
      hoverPixelate: true,
      isMotionOn: () => state.motionOn,
      onCleanup: addCleanup
    });
  });
}

// ROUTE 1: HOME (#/)
function renderHome(main: HTMLElement): void {
  document.title = COPY.homeTitle;

  const isTouchHero = window.matchMedia && window.matchMedia("(hover: none), (pointer: coarse)").matches;
  const heroInitCap = isTouchHero
    ? HERO_CYCLE[0].caption.replace("[click/tap or move cursor]", "[tap to cycle]")
    : HERO_CYCLE[0].caption;

  const splitDelays = [110, 155, 195, 230, 260];

  main.innerHTML = `
    <section class="hero-sec" id="hero" data-surface="sodium">
      <div class="grid" style="padding-inline:0;">
        <h1 class="hero-top-address t-lead hero-enter" tabindex="-1" style="--delay:0ms;">
          ${COPY.heroAddress.map(l => `<span class="hero-address-line">${esc(l)}</span>`).join("")}
        </h1>
        <div class="hero-top-tiles" aria-hidden="true">
          <canvas class="hero-top-tiles-canvas" id="hero-top-tiles-canvas"></canvas>
        </div>
        <div class="hero-top-date t-micro tnum hero-enter" style="--delay:0ms;">${esc(COPY.heroDate)}</div>
      </div>

      <figure class="hero-display-wrap">
        <canvas class="hero-canvas" id="hero-canvas" aria-hidden="true"></canvas>
        <div class="grid hero-sub-row" style="padding-inline:0;">
          <figcaption class="hero-caption t-micro hero-enter" style="--delay:60ms;">
            <button type="button" class="hero-caption-btn u-anim" id="hero-cycle-caption" aria-label="Cycle hero wordmark">${esc(heroInitCap)}</button>
          </figcaption>
        </div>
      </figure>

      <div class="grid hero-bottom-row" style="padding-inline:0;">
        <div class="hero-ambient-wrap" aria-hidden="true">
          <canvas class="hero-tiles-canvas" id="hero-tiles-canvas"></canvas>
        </div>
        <div class="hero-split-wrap t-lead">
          ${COPY.heroSplit.map((line, i) => {
            const onlyR = !line.left && line.right ? " only-right" : "";
            const delay = splitDelays[i] ?? 260;
            return `<div class="split-line${onlyR} hero-enter" style="--delay:${delay}ms;"><span>${esc(line.left)}</span> <span class="frag-right">${esc(line.right)}</span></div>`;
          }).join("")}
        </div>
        <p class="hero-final-wrap t-lead hero-enter" style="--delay:285ms;">${esc(COPY.heroFinal)}</p>
      </div>
    </section>

    <section class="sec" id="featured-work" data-surface="paper">
      <div class="grid">
        <p class="col-1-3 t-micro">selected studies</p>
        <h2 class="col-5-12 t-h2 reveal-text">${esc(COPY.featuredLead)}</h2>
        <div class="col-full projects-grid" id="home-projects-grid"></div>
        <div class="col-full section-actions-bar">
          <a class="btn-primary t-small" href="/work"><span>view both studies [${state.projects.length}]</span></a>
        </div>
      </div>
    </section>

    <section class="sec" id="disciplines" data-surface="ink">
      <div class="grid">
        <p class="col-1-3 t-micro">core capabilities</p>
        <h2 class="col-5-12 t-h2 t-paper reveal-text">${esc(COPY.disciplinesLead)}</h2>
      </div>
      <div class="grid tracks-grid" id="tracks-grid"></div>
    </section>

    <section class="sec" id="about" data-surface="sodium">
      <div class="grid">
        <div class="col-1-3">
          <p class="t-micro">perspective</p>
          <div class="perspective-tiles-wrap" aria-hidden="true">
            <canvas class="perspective-tiles-canvas" id="perspective-tiles-canvas"></canvas>
          </div>
        </div>
        <h2 class="col-5-12 t-h2 reveal-text">${esc(COPY.aboutLead)}</h2>
      </div>
      <div class="grid about-paras">
        <p class="about-para-1 t-body t-editorial-prose reveal-text">${esc(COPY.aboutP1)}</p>
        <div class="about-para-2">
          <p class="t-body t-editorial-prose reveal-text">${esc(COPY.aboutP2)}</p>
          <div class="about-links-row">
            <a class="btn-text t-micro u-anim" href="/about">experience, tools &amp; education →</a>
            <a class="btn-text t-micro u-anim" href="/contact">get in touch →</a>
          </div>
        </div>
      </div>
    </section>

    <section class="sec" id="numbers" data-surface="ink">
      <h2 class="visually-hidden">Research metrics and local time in Kraków</h2>
      <div class="grid">
        <p class="col-1-3 t-micro">by the numbers</p>
      </div>
      <div class="grid stats-grid-row">
        <div class="stats-items" id="stats-items"></div>
      </div>
      <div class="grid countdown-block">
        <div class="col-full">
          <p class="t-micro">local time, kraków cet/cest</p>
          <div id="clock-wrap"></div>
          <p class="visually-hidden">Local time in Kraków: <time id="clock-sr-time"></time></p>
        </div>
      </div>
    </section>

    <section class="sec" id="process" data-surface="paper">
      <div class="grid">
        <p class="col-1-3 t-micro">how i approach projects</p>
        <h2 class="col-5-12 t-h2 reveal-text">${esc(COPY.processLead)}</h2>
      </div>
      <div class="grid days-cols" id="process-cols"></div>
    </section>

    <section class="sec" id="availability" data-surface="sodium">
      <div class="grid">
        <div class="col-1-3">
          <p class="t-micro">availability</p>
          <div class="perspective-tiles-wrap" aria-hidden="true">
            <canvas class="perspective-tiles-canvas" id="availability-tiles-canvas"></canvas>
          </div>
        </div>
        <h2 class="col-5-12 t-h2 reveal-text">Seeking my first role in UX Research or Product Design [full-time, junior, or internship].</h2>
        <div class="col-full passes-cta-row">
          <a class="btn-primary t-small" href="/contact"><span>get in touch</span></a>
          <a class="btn-text t-small u-anim" href="mailto:${esc(PORTFOLIO_META.email)}?subject=${encodeURIComponent("CV Request - Grzegorz Seweryn")}">request cv / resume ↗</a>
        </div>
      </div>
    </section>
  `;

  initHeroCanvas(() => state.motionOn, addCleanup);
  initBlinkingSquares("hero-top-tiles-canvas", 8, 2, 14, 520);
  initBlinkingSquares("hero-tiles-canvas", 12, 6, 16, 460);
  initBlinkingSquares("perspective-tiles-canvas", 8, 4, 15, 560);
  initBlinkingSquares("availability-tiles-canvas", 8, 4, 15, 500);
  initStatsAndClock();
  initDisciplinePanels();

  const homeGrid = document.getElementById("home-projects-grid")!;
  const featuredList = state.projects.slice(0, 6);
  homeGrid.innerHTML = featuredList.map(projectCardMarkup).join("");
  mountProjectCanvases(homeGrid, featuredList);

  initProcessSection();

  // Fit hero split lines cleanly
  const splitWrap = main.querySelector<HTMLElement>(".hero-split-wrap");
  const fitHeroSplitLines = () => {
    if (!splitWrap) return;
    const lines = Array.from(splitWrap.querySelectorAll<HTMLElement>(".split-line"));
    if (window.innerWidth < 768) {
      lines.forEach(ln => ln.classList.remove("is-stacked"));
      return;
    }
    const wrapW = splitWrap.clientWidth;
    lines.forEach(ln => {
      ln.classList.remove("is-stacked");
      const spans = ln.querySelectorAll("span");
      if (spans.length < 2) return;
      const lw = spans[0].textContent ? spans[0].getBoundingClientRect().width : 0;
      const rw = spans[1].textContent ? spans[1].getBoundingClientRect().width : 0;
      if (lw > 0 && rw > 0 && lw + rw + 32 > wrapW) ln.classList.add("is-stacked");
    });
  };
  fitHeroSplitLines();
  if (document.fonts?.ready) document.fonts.ready.then(fitHeroSplitLines);
  const splitRo = new ResizeObserver(fitHeroSplitLines);
  if (splitWrap) splitRo.observe(splitWrap);
  addCleanup(() => splitRo.disconnect());
}

function initBlinkingSquares(canvasId: string, cols: number, rows: number, _cellTarget: number, intervalMs: number): void {
  const canvas = document.getElementById(canvasId) as HTMLCanvasElement | null;
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const palette = [...TRACK_COLORS, TOKENS.ink, TOKENS.mint];
  const rng = makeRng(canvasId.length * 137 + cols * 31);
  const grid: (string | null)[] = Array.from({ length: cols * rows }, () =>
    rng() < 0.28 ? palette[Math.floor(rng() * palette.length)] : null
  );

  let width = 0;
  let height = 0;
  let hoverX: number | null = null;
  let hoverY: number | null = null;
  let rafId = 0;

  const draw = () => {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(120, Math.round(r.width));
    height = Math.max(32, Math.round(r.height));
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const stepX = Math.floor(width / cols);
    const stepY = Math.floor(height / rows);
    const step = Math.max(10, Math.min(stepX, stepY));
    const sq = Math.max(8, step - 4);
    const offsetY = Math.max(0, height - rows * step);

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const idx = y * cols + x;
        const baseFill = grid[idx];
        const px = x * step;
        const py = offsetY + y * step;
        const cx = px + sq / 2;
        const cy = py + sq / 2;

        if (hoverX !== null && hoverY !== null && state.motionOn) {
          const dx = cx - hoverX;
          const dy = cy - hoverY;
          const dist = Math.hypot(dx, dy);
          if (dist < 42) {
            const grow = 4;
            ctx.fillStyle = palette[(idx + 2) % palette.length];
            ctx.fillRect(px - grow / 2, py - grow / 2, sq + grow, sq + grow);
            continue;
          }
          if (dist < 88 && baseFill) {
            const push = 2;
            const nx = dx === 0 ? 0 : Math.sign(dx) * push;
            const ny = dy === 0 ? 0 : Math.sign(dy) * push;
            ctx.fillStyle = baseFill;
            ctx.fillRect(px + nx - 1, py + ny - 1, sq + 2, sq + 2);
            continue;
          }
        }

        if (!baseFill) continue;
        ctx.fillStyle = baseFill;
        ctx.fillRect(px, py, sq, sq);
      }
    }
  };

  const scheduleDraw = () => {
    if (rafId) return;
    rafId = window.requestAnimationFrame(() => {
      rafId = 0;
      draw();
    });
  };

  const stepBlink = () => {
    if (!state.motionOn || document.hidden) return;
    const flips = 2 + Math.floor(rng() * 3);
    for (let i = 0; i < flips; i++) {
      const idx = Math.floor(rng() * grid.length);
      if (grid[idx]) {
        grid[idx] = rng() < 0.5 ? null : palette[Math.floor(rng() * palette.length)];
      } else {
        grid[idx] = rng() < 0.72 ? palette[Math.floor(rng() * palette.length)] : null;
      }
    }
    draw();
  };

  draw();
  const ro = new ResizeObserver(draw);
  ro.observe(canvas);
  const timer = window.setInterval(stepBlink, intervalMs);

  const onPointerMove = (e: PointerEvent) => {
    if (!state.motionOn) return;
    const r = canvas.getBoundingClientRect();
    hoverX = e.clientX - r.left;
    hoverY = e.clientY - r.top;
    scheduleDraw();
  };

  const onPointerLeave = () => {
    hoverX = null;
    hoverY = null;
    scheduleDraw();
  };

  const onClick = () => {
    for (let i = 0; i < grid.length; i++) {
      grid[i] = rng() < 0.34 ? palette[Math.floor(rng() * palette.length)] : null;
    }
    draw();
  };
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerleave", onPointerLeave);
  canvas.addEventListener("click", onClick);
  const onMotionChange = () => draw();
  window.addEventListener("gs:motionchange", onMotionChange);

  addCleanup(() => {
    ro.disconnect();
    window.clearInterval(timer);
    if (rafId) window.cancelAnimationFrame(rafId);
    canvas.removeEventListener("pointermove", onPointerMove);
    canvas.removeEventListener("pointerleave", onPointerLeave);
    canvas.removeEventListener("click", onClick);
    window.removeEventListener("gs:motionchange", onMotionChange);
  });
}

function initStatsAndClock(): void {
  const statsWrap = document.getElementById("stats-items")!;
  const statsData = [
    { val: state.projects.length, suffix: "", label: "focused studies" },
    { val: PORTFOLIO_META.surveyCount, suffix: "", label: "survey responses" },
    { val: PORTFOLIO_META.interviewsCount, suffix: "", label: "in-depth interviews" },
    { val: PORTFOLIO_META.petcareScreens, suffix: "", label: "petcare ui screens" }
  ];

  const fmtVal = (v: number) => (v < 10 ? String(v).padStart(2, "0") : String(v));

  statsWrap.innerHTML = statsData.map((s, idx) => `
    <div class="stat-item" data-sidx="${idx}">
      <div class="stat-glyph" aria-hidden="true">${svgBitmapText(fmtVal(s.val), 10, TOKENS.sodium, { className: "stat-svg", ariaHidden: true, bold: true })}</div>
      <p class="t-small t-sodium stat-label"><span class="visually-hidden">${esc(fmtVal(s.val))} </span>${esc(s.label)}</p>
    </div>
  `).join("");

  if (state.motionOn) {
    const io = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          io.disconnect();
          statsData.forEach((s, idx) => {
            const box = statsWrap.querySelector(`[data-sidx="${idx}"] .stat-glyph`);
            if (!box) return;
            window.setTimeout(() => {
              let step = 0;
              const timer = window.setInterval(() => {
                step++;
                const cur = step >= 12 ? s.val : Math.round((s.val * step) / 12);
                box.innerHTML = svgBitmapText(fmtVal(cur), 10, TOKENS.sodium, { className: "stat-svg", ariaHidden: true, bold: true });
                if (step >= 12) window.clearInterval(timer);
              }, 85);
            }, idx * 80);
          });
        }
      }
    }, { threshold: 0.45 });
    io.observe(statsWrap);
    addCleanup(() => io.disconnect());
  }

  // Live Kraków Pixel Clock
  const clockWrap = document.getElementById("clock-wrap")!;
  let clockTimer = 0;

  function clockCellH(): number {
    const w = window.innerWidth;
    const avail = clockWrap.clientWidth || (w - 48);
    let target = 5;
    if (w >= 1440) target = 12;
    else if (w >= 1024) target = 10;
    else if (w >= 768) target = 8;
    else if (w >= 390) target = 6;
    if (w >= 768) {
      const maxFit = Math.floor((avail / (62 * 1.25)) * 2) / 2;
      return Math.max(4, Math.min(target, maxFit));
    }
    return target;
  }

  function renderClock() {
    const now = new Date();
    let hh = String(now.getHours()).padStart(2, "0");
    let mm = String(now.getMinutes()).padStart(2, "0");
    let ss = String(now.getSeconds()).padStart(2, "0");
    try {
      const fmt = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Warsaw",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
      }).formatToParts(now);
      hh = fmt.find(p => p.type === "hour")?.value || hh;
      mm = fmt.find(p => p.type === "minute")?.value || mm;
      ss = fmt.find(p => p.type === "second")?.value || ss;
    } catch {}

    const ch = clockCellH();
    const parts = [
      { val: hh, label: "hours" },
      { val: mm, label: "minutes" },
      { val: ss, label: "seconds" }
    ];

    clockWrap.innerHTML = `
      <div class="countdown-row" aria-hidden="true">
        ${parts.map((pt, i) => `
          <div class="cd-pair">
            <div class="cd-group">
              ${svgBitmapText(pt.val, ch, TOKENS.sodium, { ariaHidden: true, bold: true })}
              <span class="t-micro cd-group-label">${pt.label}</span>
            </div>
            ${i < 2 ? `<div style="margin:0 ${Math.floor(ch * 0.8)}px;">${svgBitmapText(":", ch, TOKENS.sodium, { ariaHidden: true, bold: true })}</div>` : ""}
          </div>
        `).join("")}
      </div>
    `;
    const srTime = document.getElementById("clock-sr-time");
    const curMin = `${hh}:${mm}`;
    if (srTime && srTime.getAttribute("datetime") !== curMin) {
      srTime.setAttribute("datetime", curMin);
      srTime.textContent = `${curMin} CET/CEST`;
    }
    const msToNext = 1000 - (Date.now() % 1000) + 12;
    clockTimer = window.setTimeout(renderClock, msToNext);
  }

  renderClock();
  const onResize = () => {
    window.clearTimeout(clockTimer);
    renderClock();
  };
  window.addEventListener("resize", onResize, { passive: true });
  addCleanup(() => {
    window.clearTimeout(clockTimer);
    window.removeEventListener("resize", onResize);
  });
}

function initDisciplinePanels(): void {
  const grid = document.getElementById("tracks-grid")!;
  const cols = 20;
  const rows = 14;
  const cell = 4;

  const drawResearchScene = (phase: number): string => {
    const bg = "#D94E8F";
    let out = `<rect x="0" y="0" width="${cols * cell}" height="${rows * cell}" fill="${bg}"/>`;
    const put = (x: number, y: number, fill: string) => {
      if (x < 0 || x >= cols || y < 0 || y >= rows) return;
      out += `<rect x="${x * cell}" y="${y * cell}" width="${cell}" height="${cell}" fill="${fill}"/>`;
    };

    // Axis lines
    for (let y = 2; y <= 11; y++) put(2, y, "#0A0A0A");
    for (let x = 2; x <= 14; x++) put(x, 11, "#0A0A0A");

    // 5 animated survey / model bars
    const heightsSeries = [
      [4, 7, 5, 8, 6],
      [6, 8, 7, 5, 7],
      [7, 5, 8, 6, 8],
      [5, 8, 6, 9, 5],
      [8, 6, 7, 7, 6],
      [4, 7, 5, 8, 6]
    ];
    const bars = heightsSeries[phase % heightsSeries.length];
    const barCols = ["#1456D1", "#0A0A0A", "#FFFFFF", "#B8F2D6", "#1456D1"];
    bars.forEach((h, bi) => {
      const bx = 4 + bi * 2;
      for (let dy = 0; dy < h; dy++) {
        put(bx, 10 - dy, barCols[bi]);
      }
    });

    // Coding matrix / cluster scatter on the right (x=16..18)
    const activeRow = phase % 4;
    for (let sy = 0; sy < 4; sy++) {
      for (let sx = 0; sx < 2; sx++) {
        const isHot = (sy === activeRow) || ((sx + sy + phase) % 3 === 0);
        put(16 + sx, 3 + sy * 2, isHot ? "#FFFFFF" : "#0A0A0A");
      }
    }
    return out;
  };

  const drawDesignScene = (phase: number): string => {
    const bg = "#6EE7B7";
    let out = `<rect x="0" y="0" width="${cols * cell}" height="${rows * cell}" fill="${bg}"/>`;
    const put = (x: number, y: number, fill: string) => {
      if (x < 0 || x >= cols || y < 0 || y >= rows) return;
      out += `<rect x="${x * cell}" y="${y * cell}" width="${cell}" height="${cell}" fill="${fill}"/>`;
    };

    // UI wireframe window (x=2..17, y=1..12)
    for (let y = 1; y <= 12; y++) {
      for (let x = 2; x <= 17; x++) {
        const isBorder = x === 2 || x === 17 || y === 1 || y === 12;
        put(x, y, isBorder ? "#0A0A0A" : "#FFFFFF");
      }
    }

    // Header bar inside wireframe
    for (let x = 4; x <= 9; x++) put(x, 3, "#0A0A0A");
    put(14, 3, "#0F8B5F");
    put(15, 3, "#0F8B5F");

    // Two component blocks shifting focus across phases
    const activeCard = phase % 2 === 0 ? 0 : 1;
    for (let x = 4; x <= 10; x++) {
      put(x, 5, activeCard === 0 ? "#1456D1" : "#8B72EE");
      put(x, 6, activeCard === 0 ? "#1456D1" : "#8B72EE");
    }
    for (let x = 4; x <= 12; x++) {
      put(x, 8, "#0A0A0A");
    }

    // Interactive state toggle sliding across x=12..15, y=5..6
    const toggleOn = phase % 2 === 1;
    put(12, 5, "#0A0A0A");
    put(13, 5, "#0A0A0A");
    put(14, 5, "#0A0A0A");
    put(15, 5, "#0A0A0A");
    put(toggleOn ? 14 : 12, 5, toggleOn ? "#0F8B5F" : "#D94E8F");

    // Bottom action button / alignment token strip
    const btnStart = 4 + (phase % 3);
    for (let x = btnStart; x < btnStart + 6; x++) {
      put(x, 10, "#0F8B5F");
    }
    return out;
  };

  const drawSystemsScene = (phase: number): string => {
    const bg = "#8B72EE";
    let out = `<rect x="0" y="0" width="${cols * cell}" height="${rows * cell}" fill="${bg}"/>`;
    const put = (x: number, y: number, fill: string) => {
      if (x < 0 || x >= cols || y < 0 || y >= rows) return;
      out += `<rect x="${x * cell}" y="${y * cell}" width="${cell}" height="${cell}" fill="${fill}"/>`;
    };

    // Light vs Dark token parity board switching every 3 steps
    const darkMode = phase % 4 >= 2;
    const surface = darkMode ? "#0A0A0A" : "#FFFFFF";
    const ink = darkMode ? "#F5FBF8" : "#0A0A0A";
    for (let y = 2; y <= 11; y++) {
      for (let x = 2; x <= 17; x++) {
        const isBorder = x === 2 || x === 17 || y === 2 || y === 11;
        put(x, y, isBorder ? "#0A0A0A" : surface);
      }
    }

    // 4 semantic token swatches rotating active selection
    const swatches = ["#B8F2D6", "#D94E8F", "#1456D1", "#6EE7B7"];
    const activeSwatch = phase % 4;
    for (let s = 0; s < 4; s++) {
      const sx = 4 + s * 3;
      const col = swatches[(s + (darkMode ? 1 : 0)) % swatches.length];
      for (let dy = 0; dy < 3; dy++) {
        for (let dx = 0; dx < 2; dx++) {
          put(sx + dx, 4 + dy, col);
        }
      }
      if (s === activeSwatch) {
        put(sx, 8, ink);
        put(sx + 1, 8, ink);
      }
    }

    // Type scale specimen bars
    for (let x = 4; x <= 14; x++) put(x, 9, ink);
    return out;
  };

  const drawA11yScene = (phase: number): string => {
    const bg = "#1456D1";
    let out = `<rect x="0" y="0" width="${cols * cell}" height="${rows * cell}" fill="${bg}"/>`;
    const put = (x: number, y: number, fill: string) => {
      if (x < 0 || x >= cols || y < 0 || y >= rows) return;
      out += `<rect x="${x * cell}" y="${y * cell}" width="${cell}" height="${cell}" fill="${fill}"/>`;
    };

    // 3 high-contrast interactive touch targets (4x4 each) with stepping focus ring
    const focusIdx = phase % 3;
    const targets = [3, 8, 13];
    targets.forEach((tx, idx) => {
      const isFocused = idx === focusIdx;
      for (let dy = 0; dy < 4; dy++) {
        for (let dx = 0; dx < 4; dx++) {
          const isEdge = dx === 0 || dx === 3 || dy === 0 || dy === 3;
          if (isFocused) {
            put(tx + dx, 4 + dy, isEdge ? "#B8F2D6" : "#0A0A0A");
          } else {
            put(tx + dx, 4 + dy, "#FFFFFF");
          }
        }
      }
      // Contrast bar beneath each target
      for (let dx = 0; dx < 4; dx++) {
        put(tx + dx, 9, isFocused ? "#B8F2D6" : "#6EE7B7");
      }
    });

    // Status indicator row (shape + contrast, never color alone)
    put(4, 11, "#FFFFFF");
    put(5, 11, "#FFFFFF");
    put(9, 11, "#B8F2D6");
    put(10, 11, "#B8F2D6");
    put(14, 11, "#FFFFFF");
    put(15, 11, "#FFFFFF");
    return out;
  };

  const SCENE_DRAWERS: Record<string, (phase: number) => string> = {
    research: drawResearchScene,
    design: drawDesignScene,
    systems: drawSystemsScene,
    a11y: drawA11yScene
  };

  grid.innerHTML = CAPABILITIES.map(c => `
      <div class="track-fig">
        <article class="track-panel-btn is-static" data-disc="${esc(c.id)}" style="--track-band:${c.bg};--track-fg:${c.fg};" tabindex="0" aria-label="${esc(c.label)} capabilities">
          <svg class="track-panel-svg" viewBox="0 0 ${cols * cell} ${rows * cell}" shape-rendering="crispEdges" aria-hidden="true"></svg>
          <div class="track-card-body">
            <div>
              <p class="track-card-title">${esc(c.label)}</p>
              <p class="t-small track-card-desc">${esc(c.desc)}</p>
              <ul class="track-card-methods">
                ${c.methods.map(m => `<li class="t-micro">${esc(m)}</li>`).join("")}
              </ul>
            </div>
          </div>
        </article>
      </div>
    `).join("");

  const controllers: (() => void)[] = [];
  CAPABILITIES.forEach(c => {
    const card = grid.querySelector<HTMLElement>(`.track-panel-btn[data-disc="${c.id}"]`)!;
    const svg = card.querySelector(".track-panel-svg")!;
    const drawFn = SCENE_DRAWERS[c.id] || drawResearchScene;
    let busy = false;
    let animTimer = 0;

    svg.innerHTML = drawFn(0);

    function play() {
      if (!state.motionOn || busy) return;
      busy = true;
      let step = 0;
      animTimer = window.setInterval(() => {
        step++;
        svg.innerHTML = drawFn(step % 6);
        if (step >= 6) {
          window.clearInterval(animTimer);
          svg.innerHTML = drawFn(0);
          busy = false;
        }
      }, 130);
    }

    card.addEventListener("mouseenter", play);
    card.addEventListener("focus", play);

    const io = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          io.disconnect();
          play();
        }
      }
    }, { threshold: 0.35 });
    io.observe(card);

    addCleanup(() => {
      io.disconnect();
      window.clearInterval(animTimer);
    });
    controllers.push(play);
  });

  const idleTimer = window.setInterval(() => {
    if (!state.motionOn || document.hidden) return;
    const fn = controllers[Math.floor(Math.random() * controllers.length)];
    if (fn) fn();
  }, 5000);
  addCleanup(() => window.clearInterval(idleTimer));
}

function initProcessSection(): void {
  const wrap = document.getElementById("process-cols")!;
  wrap.innerHTML = PROCESS_STAGES.map(stage => `
    <div class="day-col">
      ${svgBitmapText(stage.num, 8, TOKENS.ink, { className: "day-num-svg", ariaHidden: true, bold: true })}
      <h3 class="t-lead">${esc(stage.title)}</h3>
      <p class="t-micro day-doors">${esc(stage.duration)}<br>${esc(stage.subtitle)}</p>
      <div class="day-session-list">
        ${stage.items.map(it => {
          const disc = disciplineById(it.discipline);
          return `
            <a class="day-session-row" href="/work/${esc(it.projectId)}" data-disc="${esc(it.discipline)}">
              <div class="t-micro tnum">${esc(it.step)}</div>
              <div class="t-small day-session-title">${esc(it.title)}</div>
              <div class="t-micro day-session-meta">
                <span>${esc(it.detail)}</span>
                <span class="disc-meta"><span class="disc-square" style="background:${disc.chipBg};"></span>${esc(disc.label)}</span>
              </div>
            </a>
          `;
        }).join("")}
      </div>
    </div>
  `).join("");
}

// ROUTE 2: WORK (#/work)
function renderProjectsIndex(main: HTMLElement): void {
  document.title = ROUTE_SEO.work.title;
  main.innerHTML = `
    <section class="sub-sec" data-surface="sodium">
      <div class="grid">
        <div class="col-full">
          <p class="t-micro">work</p>
          <h1 class="t-h1" tabindex="-1" style="margin-top:8px;">Case studies &amp; research.</h1>
          <p class="t-body" style="margin-top:16px;max-width:62ch;">Research and design, with methodology and limits included. Hover any preview for a stepped pixel pulse, or open a study to inspect full findings and prototypes.</p>
          <div style="margin-top:24px;display:flex;flex-wrap:wrap;gap:12px;align-items:center;">
            <div class="track-toggles-wrap" id="proj-disc-toggles">
              ${DISCIPLINES.map(d => {
                const pressed = state.projectsFilter.disciplines.includes(d.id);
                return `<button type="button" class="chip-toggle t-small" data-disc="${esc(d.id)}" aria-pressed="${pressed ? "true" : "false"}">
                  <svg width="10" height="10" viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true"><rect x="0" y="0" width="10" height="10" fill="${TOKENS.ink}"/><rect x="1" y="1" width="8" height="8" fill="${d.chipBg}"/></svg>
                  ${esc(d.label)}
                </button>`;
              }).join("")}
            </div>
            <div class="seg-group" role="group" aria-label="Sort studies">
              <button type="button" class="chip-toggle t-small" id="proj-sort-new" aria-pressed="${state.projectsFilter.sort === "newest" ? "true" : "false"}">newest</button>
              <button type="button" class="chip-toggle t-small" id="proj-sort-az" aria-pressed="${state.projectsFilter.sort === "az" ? "true" : "false"}">a–z</button>
            </div>
          </div>
        </div>
        <div class="col-full" id="proj-grid-wrap"></div>
      </div>
    </section>
  `;

  const wrap = document.getElementById("proj-grid-wrap")!;
  const discBtns = Array.from(document.querySelectorAll<HTMLButtonElement>("#proj-disc-toggles .chip-toggle"));
  const newBtn = document.getElementById("proj-sort-new")!;
  const azBtn = document.getElementById("proj-sort-az")!;

  function drawList(skipFade: boolean) {
    let list = state.projects.filter(p =>
      state.projectsFilter.disciplines.length === 0 ||
      state.projectsFilter.disciplines.some(d => p.discipline === d || p.capabilities?.includes(d))
    );
    if (state.projectsFilter.sort === "az") {
      list = list.slice().sort((a, b) => a.title.localeCompare(b.title, "en"));
    } else {
      list = list.slice().sort((a, b) => b.year.localeCompare(a.year));
    }

    if (list.length === 0) {
      wrap.innerHTML = `<div style="margin-top:48px;"><p class="t-lead">No case studies match the selected filters.</p><button type="button" class="btn-text t-small u-anim" id="proj-clear-f" style="margin-top:12px;">clear filters</button></div>`;
      document.getElementById("proj-clear-f")!.addEventListener("click", () => {
        state.projectsFilter.disciplines = [];
        discBtns.forEach(b => b.setAttribute("aria-pressed", "false"));
        drawList(false);
      });
      return;
    }

    const doRender = () => {
      wrap.innerHTML = `<div class="projects-grid">${list.map(projectCardMarkup).join("")}</div>`;
      wrap.querySelectorAll(".reveal-block").forEach(el => el.classList.add("is-shown"));
      mountProjectCanvases(wrap, list);
    };

    const existing = Array.from(wrap.querySelectorAll<HTMLElement>(".project-card"));
    if (!skipFade && state.motionOn && existing.length > 0) {
      const keepIds = new Set(list.map(p => p.id));
      const leaving = existing.filter(el => !keepIds.has(el.dataset.pid || ""));
      if (leaving.length > 0) {
        leaving.forEach(el => el.classList.add("is-leaving"));
        window.setTimeout(doRender, 160);
        return;
      }
    }
    doRender();
  }

  discBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.disc as DisciplineId;
      const i = state.projectsFilter.disciplines.indexOf(id);
      if (i === -1) state.projectsFilter.disciplines.push(id);
      else state.projectsFilter.disciplines.splice(i, 1);
      btn.setAttribute("aria-pressed", i === -1 ? "true" : "false");
      drawList(false);
    });
  });

  newBtn.addEventListener("click", () => {
    state.projectsFilter.sort = "newest";
    newBtn.setAttribute("aria-pressed", "true");
    azBtn.setAttribute("aria-pressed", "false");
    drawList(false);
  });
  azBtn.addEventListener("click", () => {
    state.projectsFilter.sort = "az";
    newBtn.setAttribute("aria-pressed", "false");
    azBtn.setAttribute("aria-pressed", "true");
    drawList(false);
  });

  drawList(true);
}

interface PersonaEntry {
  code: string;
  name: string;
  cluster: string;
  avatar: { pal: string[]; rows: string[] };
  context: string;
  goals: string[];
  frustrations: string[];
  quote: string;
}

function renderPersonaGridHtml(personas: PersonaEntry[]): string {
  return personas.map(per => {
    const pal = per.avatar.pal;
    const rects = per.avatar.rows.map((row, ry) =>
      Array.from(row).map((ch, rx) => {
        const idx = Number(ch);
        return `<rect x="${rx}" y="${ry}" width="1.02" height="1.02" fill="${pal[idx] || pal[0]}"/>`;
      }).join("")
    ).join("");
    return `
      <article class="persona-card">
        <div style="display:flex;gap:14px;align-items:center;border-bottom:1px solid var(--ink);padding-bottom:12px;">
          <svg width="72" height="72" viewBox="0 0 16 16" shape-rendering="crispEdges" role="img" aria-label="Pixel portrait of ${esc(per.name)}" style="flex-shrink:0;border:2px solid var(--ink);background:${pal[0]};">${rects}</svg>
          <div style="min-width:0;">
            <span class="t-micro">${esc(per.code)}</span>
            <h3 class="t-h2" style="margin-top:2px;">${esc(per.name)}</h3>
            <span class="t-micro" style="display:inline-block;margin-top:6px;padding:2px 6px;border:1px solid var(--ink);background:var(--sodium);">${esc(per.cluster)}</span>
          </div>
        </div>
        <p class="t-small t-editorial-prose">${esc(per.context)}</p>
        <div>
          <p class="t-micro">goals</p>
          <ul class="access-list t-small t-editorial-prose" style="margin-top:6px;gap:4px;">
            ${per.goals.map(g => `<li>${esc(g)}</li>`).join("")}
          </ul>
        </div>
        <div>
          <p class="t-micro">frustrations</p>
          <ul class="access-list t-small t-editorial-prose" style="margin-top:6px;gap:4px;">
            ${per.frustrations.map(f => `<li>${esc(f)}</li>`).join("")}
          </ul>
        </div>
        <blockquote style="margin:0;margin-top:auto;padding-top:10px;border-top:1px solid var(--ink);" class="t-micro t-editorial-prose">${esc(per.quote)}</blockquote>
      </article>
    `;
  }).join("");
}

function appendTabPager(
  panel: HTMLElement,
  tabOrder: readonly string[],
  tabLabels: Record<string, string>,
  activeTab: string,
  scrollTargetId: string,
  onJump: (nextId: string, dir: 1 | -1, viaKeyboard: boolean) => void
): void {
  const curIdx = tabOrder.indexOf(activeTab);
  const prevTab = tabOrder[(curIdx - 1 + tabOrder.length) % tabOrder.length];
  const nextTab = tabOrder[(curIdx + 1) % tabOrder.length];
  const navRow = document.createElement("nav");
  navRow.className = "dossier-pager";
  navRow.setAttribute("aria-label", "Dossier section navigation");
  navRow.innerHTML = `
    <button type="button" class="dossier-pager-btn is-prev" data-jump="${prevTab}" data-dir="-1">
      <span class="dossier-pager-kicker t-micro"><span class="dossier-pager-arrow" aria-hidden="true">←</span> previous</span>
      <span class="dossier-pager-label t-small">${esc(tabLabels[prevTab])}</span>
    </button>
    <button type="button" class="dossier-pager-btn is-next" data-jump="${nextTab}" data-dir="1">
      <span class="dossier-pager-kicker t-micro">next <span class="dossier-pager-arrow" aria-hidden="true">→</span></span>
      <span class="dossier-pager-label t-small">${esc(tabLabels[nextTab])}</span>
    </button>
  `;
  navRow.querySelectorAll<HTMLButtonElement>("[data-jump]").forEach(b => {
    b.addEventListener("click", e => {
      const dir = b.dataset.dir === "-1" ? -1 : 1;
      const viaKeyboard = (e as MouseEvent).detail === 0;
      onJump(b.dataset.jump!, dir, viaKeyboard);
      document.getElementById(scrollTargetId)?.scrollIntoView({ behavior: state.motionOn ? "smooth" : "auto", block: "nearest" });
    });
  });
  panel.appendChild(navRow);
}

function initSegSwitch(
  switchEl: HTMLElement,
  onSelect: (val: string) => void
): void {
  const btns = Array.from(switchEl.querySelectorAll<HTMLButtonElement>(".seg-switch-btn"));
  if (btns.length === 0) return;

  const activeLayer = document.createElement("div");
  activeLayer.className = "seg-switch-active";
  activeLayer.setAttribute("aria-hidden", "true");
  activeLayer.innerHTML = btns.map(b => `<span class="seg-switch-btn t-micro">${b.innerHTML}</span>`).join("");
  switchEl.appendChild(activeLayer);

  const syncClip = (activeIdx: number) => {
    const n = btns.length;
    const leftPct = (activeIdx / n) * 100;
    const rightPct = ((n - 1 - activeIdx) / n) * 100;
    activeLayer.style.clipPath = `inset(0 ${rightPct}% 0 ${leftPct}%)`;
  };

  const initialIdx = Math.max(0, btns.findIndex(b => b.getAttribute("aria-pressed") === "true"));
  syncClip(initialIdx);

  btns.forEach((btn, idx) => {
    btn.addEventListener("click", () => {
      if (btn.getAttribute("aria-pressed") === "true") return;
      btns.forEach((b, i) => b.setAttribute("aria-pressed", i === idx ? "true" : "false"));
      syncClip(idx);
      onSelect(btn.dataset.seg || "");
    });
  });
}

function prefersReducedMotionNow(): boolean {
  return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}

function createDossierTabController(opts: {
  tablistEl: HTMLElement;
  panelEl: HTMLElement;
  tabOrder: readonly string[];
  tabLabels: Record<string, string>;
  dataAttr: "tab" | "ptab";
  initialTab: string;
  renderContent: (tabId: string, viewEl: HTMLElement) => void;
}): void {
  const { tablistEl, panelEl, tabOrder, tabLabels, dataAttr, renderContent } = opts;
  const tabBtns = Array.from(tablistEl.querySelectorAll<HTMLButtonElement>(`[data-${dataAttr}]`));
  const indicator = document.createElement("span");
  indicator.className = "dossier-tab-indicator";
  indicator.setAttribute("aria-hidden", "true");
  tablistEl.appendChild(indicator);

  let activeTab = opts.initialTab;
  let prevRowTop: number | null = null;
  let transitionSeq = 0;
  let activeEnterAnim: Animation | null = null;
  let activeGhostAnim: Animation | null = null;
  let activeGhostEl: HTMLElement | null = null;

  const getTabId = (btn: HTMLButtonElement) => btn.dataset[dataAttr] || "";

  const stopInFlight = () => {
    if (activeEnterAnim) {
      activeEnterAnim.cancel();
      activeEnterAnim = null;
    }
    if (activeGhostAnim) {
      activeGhostAnim.cancel();
      activeGhostAnim = null;
    }
    if (activeGhostEl && activeGhostEl.parentNode === panelEl) {
      activeGhostEl.remove();
    }
    activeGhostEl = null;
    panelEl.classList.remove("is-transitioning");
  };

  const syncIndicator = (animate: boolean) => {
    const activeBtn = tabBtns.find(b => getTabId(b) === activeTab);
    if (!activeBtn || activeBtn.offsetWidth === 0) return;

    const x = activeBtn.offsetLeft;
    const w = activeBtn.offsetWidth;
    const top = activeBtn.offsetTop;
    const y = top + activeBtn.offsetHeight + 4;
    const nextTransform = `translate3d(${x}px, ${y}px, 0) scaleX(${w / 100})`;
    const rowChanged = prevRowTop !== null && Math.abs(prevRowTop - top) > 4;
    prevRowTop = top;

    const canSlide = animate && state.motionOn && !prefersReducedMotionNow() && !rowChanged;
    if (!canSlide) {
      indicator.classList.remove("is-ready");
      indicator.style.transform = nextTransform;
      indicator.style.opacity = "1";
      void indicator.offsetWidth;
      indicator.classList.add("is-ready");
      if (animate && rowChanged && state.motionOn && !prefersReducedMotionNow() && typeof indicator.animate === "function") {
        indicator.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 140,
          easing: "cubic-bezier(0.23, 1, 0.32, 1)",
          fill: "backwards"
        });
      }
      return;
    }

    indicator.classList.add("is-ready");
    indicator.style.opacity = "1";
    indicator.style.transform = nextTransform;
  };

  const syncTabAttributes = () => {
    let activeBtnId = "";
    tabBtns.forEach(btn => {
      const id = getTabId(btn);
      const isSelected = id === activeTab;
      btn.setAttribute("aria-selected", isSelected ? "true" : "false");
      btn.setAttribute("tabindex", isSelected ? "0" : "-1");
      if (isSelected) activeBtnId = btn.id;
    });
    if (activeBtnId) {
      panelEl.setAttribute("aria-labelledby", activeBtnId);
    }
  };

  const renderPanel = (animate: boolean, dir: 1 | -1) => {
    transitionSeq++;
    const seq = transitionSeq;
    stopInFlight();

    const prevView = panelEl.querySelector<HTMLElement>(".dossier-panel-view");
    const nextView = document.createElement("div");
    nextView.className = "dossier-panel-view";
    nextView.dataset.tabView = activeTab;
    renderContent(activeTab, nextView);
    appendTabPager(nextView, tabOrder, tabLabels, activeTab, tablistEl.id, (nextId, jumpDir, viaKeyboard) => {
      selectTab(nextId, jumpDir, viaKeyboard);
    });

    const useMotion = animate && state.motionOn && typeof nextView.animate === "function";
    if (!useMotion) {
      panelEl.innerHTML = "";
      panelEl.appendChild(nextView);
      return;
    }

    const reduced = prefersReducedMotionNow();
    if (prevView) {
      prevView.className = "dossier-panel-ghost";
      prevView.setAttribute("aria-hidden", "true");
      (prevView as HTMLElement & { inert?: boolean }).inert = true;
      prevView.querySelectorAll("[id]").forEach(el => el.removeAttribute("id"));
      panelEl.classList.add("is-transitioning");
      panelEl.appendChild(nextView);
      activeGhostEl = prevView;

      const ghostKeyframes = reduced
        ? [{ opacity: 1 }, { opacity: 0 }]
        : [
            { opacity: 1, transform: "translate3d(0, 0, 0)" },
            { opacity: 0, transform: `translate3d(${-10 * dir}px, 0, 0)` }
          ];
      const ghostAnim = prevView.animate(ghostKeyframes, {
        duration: reduced ? 100 : 130,
        easing: "cubic-bezier(0.23, 1, 0.32, 1)",
        fill: "forwards"
      });
      activeGhostAnim = ghostAnim;
      ghostAnim.onfinish = () => {
        if (seq !== transitionSeq) return;
        if (prevView.parentNode === panelEl) prevView.remove();
        if (activeGhostEl === prevView) activeGhostEl = null;
        if (activeGhostAnim === ghostAnim) activeGhostAnim = null;
        panelEl.classList.remove("is-transitioning");
      };
    } else {
      panelEl.appendChild(nextView);
    }

    const enterKeyframes = reduced
      ? [{ opacity: 0 }, { opacity: 1 }]
      : [
          { opacity: 0, transform: `translate3d(${14 * dir}px, 0, 0)` },
          { opacity: 1, transform: "translate3d(0, 0, 0)" }
        ];
    const enterAnim = nextView.animate(enterKeyframes, {
      duration: reduced ? 140 : 200,
      delay: prevView && !reduced ? 20 : 0,
      easing: "cubic-bezier(0.23, 1, 0.32, 1)",
      fill: "backwards"
    });
    activeEnterAnim = enterAnim;
    enterAnim.onfinish = () => {
      if (activeEnterAnim === enterAnim) activeEnterAnim = null;
    };
  };

  const selectTab = (nextId: string, explicitDir?: 1 | -1, focusActiveTab = false) => {
    if (nextId === activeTab || !tabOrder.includes(nextId)) return;
    const prevIdx = tabOrder.indexOf(activeTab);
    const nextIdx = tabOrder.indexOf(nextId);
    const dir: 1 | -1 = explicitDir ?? (nextIdx >= prevIdx ? 1 : -1);
    activeTab = nextId;
    syncTabAttributes();
    syncIndicator(true);
    renderPanel(true, dir);
    if (focusActiveTab) {
      tabBtns.find(b => getTabId(b) === activeTab)?.focus({ preventScroll: true });
    }
  };

  tabBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      selectTab(getTabId(btn));
    });
    btn.addEventListener("keydown", e => {
      const idx = tabBtns.indexOf(btn);
      if (idx === -1) return;
      let targetIdx = -1;
      let dir: 1 | -1 = 1;
      if (e.key === "ArrowRight") {
        targetIdx = (idx + 1) % tabBtns.length;
        dir = 1;
      } else if (e.key === "ArrowLeft") {
        targetIdx = (idx - 1 + tabBtns.length) % tabBtns.length;
        dir = -1;
      } else if (e.key === "Home") {
        targetIdx = 0;
        dir = -1;
      } else if (e.key === "End") {
        targetIdx = tabBtns.length - 1;
        dir = 1;
      }
      if (targetIdx === -1) return;
      e.preventDefault();
      const targetBtn = tabBtns[targetIdx];
      targetBtn.focus();
      selectTab(getTabId(targetBtn), dir);
    });
  });

  const onMotionChange = () => {
    if (!state.motionOn) {
      stopInFlight();
      syncIndicator(false);
    }
  };
  window.addEventListener("gs:motionchange", onMotionChange);
  addCleanup(() => {
    window.removeEventListener("gs:motionchange", onMotionChange);
    stopInFlight();
  });

  if (typeof ResizeObserver !== "undefined") {
    const ro = new ResizeObserver(() => syncIndicator(false));
    ro.observe(tablistEl);
    addCleanup(() => ro.disconnect());
  } else {
    const onResize = () => syncIndicator(false);
    window.addEventListener("resize", onResize);
    addCleanup(() => window.removeEventListener("resize", onResize));
  }

  syncTabAttributes();
  renderPanel(false, 1);
  requestAnimationFrame(() => syncIndicator(false));
}

// ROUTE 3: PROJECT DETAIL (#/work/<id>)
function renderProjectDetail(main: HTMLElement, id: string): void {
  const idx = state.projects.findIndex(p => p.id === id);
  if (idx === -1) {
    renderNotFound(main);
    return;
  }
  const p = state.projects[idx];
  const prevP = state.projects[(idx - 1 + state.projects.length) % state.projects.length];
  const nextP = state.projects[(idx + 1) % state.projects.length];
  const disc = disciplineById(p.discipline);
  const resLabels = ["8 × 6", "16 × 12", "32 × 24", "64 × 48", "original hd"];
  const resGridVals = [8, 16, 32, 64, 0];

  const studySeo = id === "krakow-touristification"
    ? ROUTE_SEO.krakow
    : id === "petcare"
      ? ROUTE_SEO.petcare
      : null;
  document.title = studySeo ? studySeo.title : (p.title + COPY.siteTitleSuffix);
  main.innerHTML = `
    <section class="sub-sec" data-surface="paper">
      <div class="grid">
        <div class="col-1-6">
          <figure>
            <div class="detail-media-frame${p.id === "petcare" ? " is-petcare" : ""}">
              ${p.image ? `<img class="detail-media-img" src="${esc(p.image)}" alt="${esc(p.title)} — ${esc(p.client)}" width="1200" height="900" loading="eager" decoding="async">` : ""}
              <canvas class="detail-canvas" id="detail-media" aria-hidden="true"></canvas>
            </div>
            <div class="scrubber-wrap">
              <div class="scrubber-head">
                <label class="t-micro" for="res-scrubber">raster resolution</label>
                <output class="t-micro tnum" id="res-output" for="res-scrubber">original hd</output>
              </div>
              <input class="scrubber-input" type="range" id="res-scrubber" min="0" max="4" step="1" value="4" aria-valuetext="original hd">
            </div>
            <div style="margin-top:12px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
              <figcaption class="t-micro">drag to inspect pixel resolution reduction.</figcaption>
              ${p.image ? `<button type="button" class="chip-toggle t-micro" id="open-lightbox-btn">zoom image</button>` : ""}
            </div>
          </figure>
        </div>

        <div class="col-7-12">
          <p class="t-micro tnum">case study ${String(idx + 1).padStart(2, "0")}/${String(state.projects.length).padStart(2, "0")}</p>
          <h1 class="t-h1" tabindex="-1" style="margin-top:8px;">${esc(p.title)}</h1>
          <p class="t-lead" style="margin-top:16px;">${esc(p.summary)}</p>
          <p class="project-card-meta t-small" style="margin-top:14px;">
            <span>${esc(p.client)}</span>
            <span class="tnum">${esc(p.year)}</span>
            <span class="disc-meta"><span class="disc-square" style="background:${disc.chipBg};"></span>${esc(disc.label)}</span>
          </p>
          <p class="t-micro" style="margin-top:8px;">role: ${esc(p.role.toLowerCase())}<br>tools: ${esc(p.tools.toLowerCase())}</p>

          ${p.id === "petcare" ? `
            <div class="case-outcomes-banner" aria-label="Decisions and test outcomes">
              <p class="t-micro">decisions &amp; test outcomes [round 1 think-aloud, n = 5]</p>
              <p class="t-lead t-editorial-prose" style="margin-top:8px;">${esc(PETCARE_CASE_DATA.topOutcomes.headline)}</p>
              <div class="case-outcomes-grid">
                ${PETCARE_CASE_DATA.topOutcomes.items.map(item => `
                  <div class="case-outcome-card">
                    <span class="t-micro">${esc(item.label)}</span>
                    <strong class="t-lead tnum">${esc(item.value)}</strong>
                    <span class="t-micro t-editorial-prose">${esc(item.detail)}</span>
                  </div>
                `).join("")}
              </div>
            </div>
          ` : ""}

          <div class="case-grid">
            <div class="case-block">
              <h2 class="t-micro">01. challenge</h2>
              <p class="t-body t-editorial-prose">${esc(p.challenge)}</p>
            </div>
            <div class="case-block">
              <h2 class="t-micro">02. solution &amp; methodology</h2>
              <p class="t-body t-editorial-prose">${esc(p.solution)}</p>
            </div>
            <div class="case-block">
              <h2 class="t-micro">03. outcome</h2>
              <p class="t-body t-editorial-prose">${esc(p.outcome)}</p>
            </div>
            ${p.limits ? `
              <div class="case-block">
                <h2 class="t-micro">04. methodological limits</h2>
                <p class="t-body t-editorial-prose">${esc(p.limits)}</p>
                ${p.id === "petcare" ? `
                  <ul class="access-list t-small t-editorial-prose" style="margin-top:10px;gap:6px;">
                    ${PETCARE_CASE_DATA.studyLimits.map(lim => `<li>${esc(lim)}</li>`).join("")}
                  </ul>
                ` : ""}
              </div>
            ` : ""}
          </div>

          <div style="margin-top:28px;display:flex;flex-wrap:wrap;gap:16px;align-items:center;">
            ${p.url ? `<a class="btn-primary t-small" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer"><span>open prototype ↗</span></a>` : ""}
            ${p.secondaryUrl ? `<a class="btn-text t-small u-anim" href="${esc(p.secondaryUrl)}" target="_blank" rel="noopener noreferrer">${esc(p.secondaryLabel || "inspect in figma ↗")}</a>` : ""}
            ${p.researchBoardUrl ? `<a class="btn-text t-small u-anim" href="${esc(p.researchBoardUrl)}" target="_blank" rel="noopener noreferrer">${esc(p.researchBoardLabel || "figjam research board ↗")}</a>` : ""}
            <a class="btn-text t-small u-anim" href="/contact">discuss this study</a>
          </div>

          <div class="speaker-prev-next">
            ${state.projects.length <= 2
              ? `<a class="btn-text t-small u-anim" href="/work">← all studies</a>
                 <a class="btn-text t-small u-anim" href="/work/${esc(nextP.id)}">next study: ${esc(nextP.title.toLowerCase())} →</a>`
              : `<a class="btn-text t-small u-anim" href="/work/${esc(prevP.id)}">← prev: ${esc(prevP.title.toLowerCase())}</a>
                 <a class="btn-text t-small u-anim" href="/work/${esc(nextP.id)}">next: ${esc(nextP.title.toLowerCase())} →</a>`
            }
          </div>
        </div>
      </div>

      ${p.id === "krakow-touristification" ? `
        <div class="grid" style="margin-top:64px;border-top:2px solid var(--ink);padding-top:40px;">
          <p class="col-1-3 t-micro">stakeholder segmentation &amp; service decisions</p>
          <div class="col-5-12">
            <h2 class="t-h2">Resident segments &amp; public-service priorities.</h2>
            <p class="t-body t-editorial-prose" style="margin-top:12px;">synthesized from k-means clusters [n = 446] and 10 in-depth interviews to guide problem prioritization across housing, daily mobility, and municipal services.</p>
          </div>

          <div class="col-full" style="margin-top:24px;border:2px solid var(--ink);padding:20px;background:var(--paper);">
            <p class="t-micro">key takeaway [for product &amp; service teams]</p>
            <p class="t-lead t-editorial-prose" style="margin-top:8px;">residents agree most on housing and everyday cost pressure [88.1% rents, uniform across districts], while noise, cultural displacement, and daily movement follow a steep spatial gradient. property ownership, rather than length of residence, anchors people in place.</p>
          </div>

          <div class="col-full persona-grid" style="margin-top:20px;">
            ${renderPersonaGridHtml(KRAKOW_THESIS_DATA.personas)}
          </div>

          <div class="col-full" style="margin-top:28px;">
            <table class="data-table responsive-table" style="margin-top:12px;">
              <caption class="t-micro data-table-caption">from spss &amp; interview findings to public-service and mobility decisions</caption>
              <thead>
                <tr>
                  <th scope="col" class="t-micro">empirical signal</th>
                  <th scope="col" class="t-micro">problem framing</th>
                  <th scope="col" class="t-micro">system &amp; mobility recommendation</th>
                </tr>
              </thead>
              <tbody>
                ${KRAKOW_THESIS_DATA.uxOpportunities.map(op => `
                  <tr>
                    <td data-label="finding" class="t-small fw-600">${esc(op.finding)}</td>
                    <td data-label="how might we" class="t-small t-editorial-prose">${esc(op.hmw)}</td>
                    <td data-label="direction" class="t-small t-editorial-prose">${esc(op.direction)}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div class="grid" style="margin-top:56px;border-top:2px solid var(--ink);padding-top:40px;">
          <p class="col-1-3 t-micro">empirical dossier</p>
          <div class="col-5-12">
            <h2 class="t-h2">Interactive research evidence &amp; tables.</h2>
            <p class="t-body t-editorial-prose" style="margin-top:12px;">explore the underlying quantitative tables, regression models, 10-interview coding matrix, and convergent joint display.</p>
          </div>

          <div class="col-full" style="margin-top:24px;display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;">
            ${KRAKOW_THESIS_DATA.metrics.map(m => `
              <div style="border:2px solid var(--ink);padding:16px;background:var(--sodium);">
                <p class="t-micro">${esc(m.label)}</p>
                <p class="t-h2 tnum" style="margin-top:6px;">${esc(m.value)}</p>
                <p class="t-micro" style="margin-top:6px;">${esc(m.note)}</p>
              </div>
            `).join("")}
          </div>

          <div class="col-full dossier-tabs" id="thesis-tabs" role="tablist" aria-label="Empirical dossier sections">
            <button type="button" class="chip-toggle dossier-tab t-small" role="tab" id="thesis-tab-quant" data-tab="quant" aria-selected="true" tabindex="0">01 survey &amp; registers</button>
            <button type="button" class="chip-toggle dossier-tab t-small" role="tab" id="thesis-tab-models" data-tab="models" aria-selected="false" tabindex="-1">02 models &amp; typology</button>
            <button type="button" class="chip-toggle dossier-tab t-small" role="tab" id="thesis-tab-qual" data-tab="qual" aria-selected="false" tabindex="-1">03 qualitative matrix</button>
            <button type="button" class="chip-toggle dossier-tab t-small" role="tab" id="thesis-tab-joint" data-tab="joint" aria-selected="false" tabindex="-1">04 joint display</button>
          </div>

          <div class="col-full dossier-panel-host" id="thesis-dossier-panel" role="tabpanel" aria-labelledby="thesis-tab-quant"></div>
        </div>
      ` : ""}

      ${p.id === "petcare" ? `
        <div class="grid" style="margin-top:64px;border-top:2px solid var(--ink);padding-top:40px;">
          <p class="col-1-3 t-micro">overview, personas &amp; system</p>
          <div class="col-5-12">
            <h2 class="t-h2">Household role modes &amp; Warm Editorial system.</h2>
            <p class="t-body t-editorial-prose" style="margin-top:12px;">grounded in 4 discovery interviews [IDI-01..04] and 5 moderated think-aloud tests [P01..P05], translated into an explicit state architecture and warm light/dark UI system.</p>
          </div>

          <div class="col-full" style="margin-top:24px;border:2px solid var(--ink);padding:20px;background:var(--paper);">
            <p class="t-micro">key takeaway [from discovery &amp; usability round 1]</p>
            <p class="t-lead t-editorial-prose" style="margin-top:8px;">${esc(PETCARE_CASE_DATA.keyTakeaway)}</p>
          </div>

          <div class="col-full" style="margin-top:16px;display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;">
            ${PETCARE_CASE_DATA.metrics.map(m => `
              <div style="border:2px solid var(--ink);padding:16px;background:var(--sodium);">
                <p class="t-micro">${esc(m.label)}</p>
                <p class="t-h2 tnum" style="margin-top:6px;">${esc(m.value)}</p>
                <p class="t-micro" style="margin-top:6px;">${esc(m.note)}</p>
              </div>
            `).join("")}
          </div>

          <div class="col-full" style="margin-top:24px;">
            <p class="t-micro t-editorial-prose">${esc(PETCARE_CASE_DATA.personaNote)}</p>
            <div class="persona-grid" style="margin-top:14px;">
              ${renderPersonaGridHtml(PETCARE_CASE_DATA.personas)}
            </div>
          </div>

          <div class="col-full" id="petcare-rejected" style="margin-top:40px;border-top:2px solid var(--ink);padding-top:32px;">
            <p class="t-micro">what i rejected after testing [round 1 low-fi → final ui]</p>
            <h3 class="t-h2" style="margin-top:8px;">Flows &amp; labels that failed think-aloud testing.</h3>
            <p class="t-body t-editorial-prose" style="margin-top:10px;max-width:68ch;">Each comparison below pairs the exact Round 1 prototype screen or message that misled participants [n = 5] with the replacement shipped in the final Warm Editorial UI.</p>
            <div class="rejected-grid">
              ${PETCARE_CASE_DATA.rejectedVariants.map(rv => `
                <article class="rejected-card">
                  <div class="rejected-card-head">
                    <div>
                      <span class="t-micro tnum">${esc(rv.id)} · ${esc(rv.severity)}</span>
                      <h4 class="t-lead" style="margin-top:4px;">${esc(rv.title)}</h4>
                    </div>
                  </div>
                  <p class="t-small t-editorial-prose">${esc(rv.whyFailed)}</p>
                  <div class="rejected-pair">
                    <div class="rejected-pane is-rejected">
                      <span class="rejected-pane-tag t-micro">rejected [round 1]</span>
                      <div class="petcare-mini-ui is-rejected">
                        <span class="petcare-mini-pill is-rejected">${esc(rv.rejected.badge)}</span>
                        <p class="petcare-mini-title">${esc(rv.rejected.heading)}</p>
                        <p class="petcare-mini-body">${esc(rv.rejected.body)}</p>
                      </div>
                      <p class="t-micro" style="margin-top:8px;">${esc(rv.rejected.meta)}</p>
                    </div>
                    <div class="rejected-pane is-final">
                      <span class="rejected-pane-tag t-micro">shipped [final ui]</span>
                      <div class="petcare-mini-ui is-final">
                        <span class="petcare-mini-pill is-final">${esc(rv.final.badge)}</span>
                        <p class="petcare-mini-title">${esc(rv.final.heading)}</p>
                        <p class="petcare-mini-body">${esc(rv.final.body)}</p>
                      </div>
                      <p class="t-micro" style="margin-top:8px;">${esc(rv.final.meta)}</p>
                    </div>
                  </div>
                </article>
              `).join("")}
            </div>
          </div>

          <div class="col-full" style="margin-top:32px;">
            <div class="ds-spec-wrap" id="petcare-ds-board">
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;border-bottom:2px solid var(--ink);padding-bottom:14px;">
                <div>
                  <span class="t-micro">warm editorial system — token &amp; type spec [portfolio view]</span>
                  <h3 class="t-h2" style="margin-top:4px;">PetCare Design System Architecture</h3>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
                  <div class="seg-switch is-board" id="ds-polarity-switch" role="group" aria-label="Color polarity">
                    <button type="button" class="seg-switch-btn t-micro" id="ds-light-btn" data-seg="light" aria-pressed="true">light polarity</button>
                    <button type="button" class="seg-switch-btn t-micro" id="ds-dark-btn" data-seg="dark" aria-pressed="false">dark polarity</button>
                  </div>
                  <a class="btn-primary btn-sm t-micro" href="/petcare/design-system" target="_blank" rel="noopener noreferrer"><span>open app showcase ↗</span></a>
                </div>
              </div>

              <div id="petcare-ds-swatches" class="ds-spec-grid"></div>

              <div style="margin-top:18px;display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;">
                <div style="border:2px solid var(--ink);padding:18px;background:var(--paper);">
                  <div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid var(--ink);padding-bottom:8px;">
                    <span class="t-micro">display serif</span>
                    <span class="t-micro tnum">Instrument Serif 400</span>
                  </div>
                  <p style="font-family:'Instrument Serif',Georgia,serif;font-size:clamp(2.1rem,3.4vw,3rem);line-height:1.05;margin-top:14px;">Care, together.</p>
                  <p style="font-family:'Instrument Serif',Georgia,serif;font-size:1.35rem;line-height:1.2;margin-top:6px;opacity:0.78;">Aa Bb Cc — Morning dose, 08:00</p>
                  <p class="t-micro t-editorial-prose" style="margin-top:12px;">used for screen greetings and pet names so daily medication feels calm rather than clinical.</p>
                </div>

                <div style="border:2px solid var(--ink);padding:18px;background:var(--paper);">
                  <div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid var(--ink);padding-bottom:8px;">
                    <span class="t-micro">ui &amp; state body</span>
                    <span class="t-micro tnum">Plus Jakarta Sans 400–600</span>
                  </div>
                  <div style="margin-top:14px;display:grid;gap:8px;">
                    <p style="font-family:'Plus Jakarta Sans','Inter Tight',sans-serif;font-size:1.05rem;font-weight:600;line-height:1.25;">Planned dose — Figa, 1 tablet</p>
                    <p style="font-family:'Plus Jakarta Sans','Inter Tight',sans-serif;font-size:0.9rem;font-weight:500;line-height:1.35;">Reported as given by Sam, 08:03 [added 08:05]</p>
                    <p style="font-family:'Plus Jakarta Sans','Inter Tight',sans-serif;font-size:0.82rem;font-weight:400;line-height:1.4;opacity:0.82;">Silence after a scheduled hour never auto-converts into a missed dose.</p>
                  </div>
                </div>
              </div>

              <div style="margin-top:14px;border:2px solid var(--ink);padding:14px;background:var(--sodium);">
                <p class="t-micro">accessibility &amp; contrast verification</p>
                <ul class="t-micro t-editorial-prose" style="margin-top:8px;display:grid;gap:4px;">
                  ${PETCARE_CASE_DATA.designSystem.accessibilityChecks.map(ac => `<li><strong>${esc(ac.metric)}</strong> — ${esc(ac.detail)}</li>`).join("")}
                </ul>
              </div>
            </div>
          </div>
        </div>

        <div class="grid" style="margin-top:56px;border-top:2px solid var(--ink);padding-top:40px;">
          <p class="col-1-3 t-micro">ux research &amp; ia</p>
          <div class="col-5-12">
            <h2 class="t-h2">Discovery, usability tests &amp; state architecture.</h2>
            <p class="t-body t-editorial-prose" style="margin-top:12px;">inspect the 4 discovery interviews [E01–E08], 5 usability sessions [U-01..U-06], flow 1 information architecture, and key prototype features.</p>
          </div>

          <div class="col-full dossier-tabs" id="petcare-tabs" role="tablist" aria-label="PetCare research and IA sections">
            <button type="button" class="chip-toggle dossier-tab t-small" role="tab" id="petcare-tab-discovery" data-ptab="discovery" aria-selected="true" tabindex="0">01 discovery [4 idis]</button>
            <button type="button" class="chip-toggle dossier-tab t-small" role="tab" id="petcare-tab-usability" data-ptab="usability" aria-selected="false" tabindex="-1">02 usability tests [n = 5]</button>
            <button type="button" class="chip-toggle dossier-tab t-small" role="tab" id="petcare-tab-ia" data-ptab="ia" aria-selected="false" tabindex="-1">03 architecture &amp; states</button>
            <button type="button" class="chip-toggle dossier-tab t-small" role="tab" id="petcare-tab-features" data-ptab="features" aria-selected="false" tabindex="-1">04 key features &amp; prototype</button>
          </div>

          <div class="col-full dossier-panel-host" id="petcare-dossier-panel" role="tabpanel" aria-labelledby="petcare-tab-discovery"></div>
        </div>
      ` : ""}

      <dialog class="raster-dialog lightbox-dialog" id="project-lightbox" aria-label="Zoomed project image">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <span class="t-small fw-600" id="lightbox-caption">${esc(p.title)} — ${esc(p.client)} (${esc(p.year)})</span>
          <button type="button" class="chip-toggle t-micro" id="close-lightbox-btn">close [esc]</button>
        </div>
        ${p.image ? `<img class="lightbox-img" id="lightbox-img" src="${esc(p.image)}" alt="${esc(p.title)}" referrerpolicy="no-referrer">` : ""}
      </dialog>
    </section>
  `;

  const ctrl = initMediaCanvas(document.getElementById("detail-media") as HTMLCanvasElement, {
    imageSrc: p.image,
    seedKey: p.id,
    palette: p.accentPal,
    initialGrid: 0,
    bgFill: p.id === "petcare" ? "#EDE8DF" : undefined,
    bgWeave: p.id === "petcare",
    isMotionOn: () => state.motionOn,
    onCleanup: addCleanup
  });

  const scrubber = document.getElementById("res-scrubber") as HTMLInputElement;
  const out = document.getElementById("res-output")!;
  scrubber.addEventListener("input", () => {
    const v = Number(scrubber.value);
    const label = resLabels[v] || "original hd";
    out.textContent = label;
    scrubber.setAttribute("aria-valuetext", label);
    ctrl.setResolution(resGridVals[v] ?? 0);
  });

  const lbBtn = document.getElementById("open-lightbox-btn");
  const lbDialog = document.getElementById("project-lightbox") as HTMLDialogElement | null;
  const lbImg = document.getElementById("lightbox-img") as HTMLImageElement | null;
  const lbCap = document.getElementById("lightbox-caption");

  function openLightbox(src: string, caption: string) {
    if (!lbDialog || !lbImg) return;
    lbImg.src = src;
    lbImg.alt = caption;
    if (lbCap) lbCap.textContent = caption;
    lbDialog.showModal();
  }

  if (lbBtn && lbDialog) {
    lbBtn.addEventListener("click", () => {
      if (p.image) openLightbox(p.image, `${p.title} — ${p.client} (${p.year})`);
    });
    document.getElementById("close-lightbox-btn")!.addEventListener("click", () => lbDialog.close());
    lbDialog.addEventListener("click", e => {
      if (e.target === lbDialog) lbDialog.close();
    });
  }

  if (p.id === "krakow-touristification") {
    let modelView: "ols" | "logit" = "ols";
    let themeOrigin: "all" | "deductive" | "inductive" = "all";
    const tablistEl = document.getElementById("thesis-tabs")!;
    const panelEl = document.getElementById("thesis-dossier-panel")!;
    const tabOrder = ["quant", "models", "qual", "joint"] as const;
    const tabLabels: Record<string, string> = {
      quant: "01 survey & registers",
      models: "02 models & typology",
      qual: "03 qualitative matrix",
      joint: "04 joint display"
    };

    const animateSubSwap = (el: HTMLElement) => {
      if (!state.motionOn || typeof el.animate !== "function") return;
      el.getAnimations?.().forEach(a => a.cancel());
      const reduced = prefersReducedMotionNow();
      el.animate(
        reduced
          ? [{ opacity: 0.3 }, { opacity: 1 }]
          : [{ opacity: 0.3, transform: "translate3d(0, 4px, 0)" }, { opacity: 1, transform: "translate3d(0, 0, 0)" }],
        { duration: 140, easing: "cubic-bezier(0.23, 1, 0.32, 1)", fill: "backwards" }
      );
    };

    const renderModelTableHtml = () => {
      const rows = modelView === "ols" ? KRAKOW_THESIS_DATA.olsTerms : KRAKOW_THESIS_DATA.logitTerms;
      return `
        <table class="data-table responsive-table" style="margin-top:12px;">
          <caption class="visually-hidden">${modelView === "ols" ? "Table 4.8: OLS attitude model (n = 428, R² = 0.801)" : "Table 4.9: Logit move-out intention (n = 430, 68 events, pseudo-R² = 0.275)"}</caption>
          <thead>
            <tr>
              <th scope="col" class="t-micro">predictor</th>
              <th scope="col" class="t-micro">${modelView === "ols" ? "std β" : "odds ratio"}</th>
              <th scope="col" class="t-micro">95% ci</th>
              <th scope="col" class="t-micro">p-value</th>
              <th scope="col" class="t-micro">status</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(t => `
              <tr>
                <td data-label="predictor" class="t-small fw-600">${esc(t.term)}</td>
                <td data-label="estimate" class="t-small tnum">${t.estimate.toFixed(3)}</td>
                <td data-label="95% ci" class="t-micro tnum">[${t.ciLow.toFixed(3)}, ${t.ciHigh.toFixed(3)}]</td>
                <td data-label="p-value" class="t-micro tnum">${t.p === 0 ? "&lt;0.001" : t.p.toFixed(4)}</td>
                <td data-label="status" class="t-micro"><span style="display:inline-block;padding:2px 6px;border:1px solid var(--ink);background:${t.sig ? "var(--green)" : "var(--paper)"};color:${t.sig ? "#fff" : "var(--ink)"};">${t.sig ? "significant" : "null"}</span></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `;
    };

    const renderMatrixRowsHtml = () => {
      const filteredThemes = KRAKOW_THESIS_DATA.themes.filter(t => themeOrigin === "all" || t.origin === themeOrigin);
      const intColor = (v: number) => v === 2 ? "#0A0A0A" : v === 1 ? "var(--blue)" : "var(--paper)";
      return filteredThemes.map(t => `
        <tr>
          <td class="t-small"><strong>${esc(t.code)}</strong> ${esc(t.label)}</td>
          <td class="t-micro">${esc(t.origin)}</td>
          ${t.intensity.map(v => `<td style="text-align:center;"><span title="${v === 2 ? "central" : v === 1 ? "present" : "absent"}" style="display:inline-block;width:16px;height:16px;border:1.5px solid var(--ink);background:${intColor(v)};"></span></td>`).join("")}
        </tr>
      `).join("");
    };

    createDossierTabController({
      tablistEl,
      panelEl,
      tabOrder,
      tabLabels,
      dataAttr: "tab",
      initialTab: "quant",
      renderContent: (activeTab, viewEl) => {
        if (activeTab === "quant") {
          viewEl.innerHTML = `
            <div style="display:grid;gap:36px;">
              <div>
                <table class="data-table responsive-table" style="margin-top:12px;">
                  <caption class="t-micro data-table-caption">table 4.3 — cost block c (n = 436–444, 1–5 likert scale)</caption>
                  <thead>
                    <tr>
                      <th scope="col" class="t-micro">code</th>
                      <th scope="col" class="t-micro">statement</th>
                      <th scope="col" class="t-micro">mean</th>
                      <th scope="col" class="t-micro">agree %</th>
                      <th scope="col" class="t-micro">consensus bar</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${KRAKOW_THESIS_DATA.costItems.map(item => `
                      <tr>
                        <td data-label="code" class="t-small fw-600 tnum">${esc(item.code)}</td>
                        <td data-label="statement" class="t-small">${esc(item.label)}</td>
                        <td data-label="mean" class="t-small tnum">${item.mean.toFixed(2)}</td>
                        <td data-label="agree %" class="t-small fw-600 tnum">${item.agreePct.toFixed(1)}%</td>
                        <td data-label="consensus bar">
                          <div style="width:140px;height:14px;border:1.5px solid var(--ink);background:var(--paper);">
                            <div style="width:${item.agreePct}%;height:100%;background:${item.agreePct >= 65 ? "var(--pink)" : "var(--blue)"};"></div>
                          </div>
                        </td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>

              <div>
                <table class="data-table responsive-table" style="margin-top:12px;">
                  <caption class="t-micro data-table-caption">table 4.4 — benefit block d (n = 428–437, 1–5 likert scale)</caption>
                  <thead>
                    <tr>
                      <th scope="col" class="t-micro">code</th>
                      <th scope="col" class="t-micro">statement</th>
                      <th scope="col" class="t-micro">mean</th>
                      <th scope="col" class="t-micro">agree %</th>
                      <th scope="col" class="t-micro">consensus bar</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${KRAKOW_THESIS_DATA.benefitItems.map(item => `
                      <tr>
                        <td data-label="code" class="t-small fw-600 tnum">${esc(item.code)}</td>
                        <td data-label="statement" class="t-small">${esc(item.label)}</td>
                        <td data-label="mean" class="t-small tnum">${item.mean.toFixed(2)}</td>
                        <td data-label="agree %" class="t-small fw-600 tnum">${item.agreePct.toFixed(1)}%</td>
                        <td data-label="consensus bar">
                          <div style="width:140px;height:14px;border:1.5px solid var(--ink);background:var(--paper);">
                            <div style="width:${item.agreePct}%;height:100%;background:var(--green);"></div>
                          </div>
                        </td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>

              <div>
                <p class="t-micro">table 4.7 — two registers: city-wide consensus vs graded district effects (kruskal-wallis; items with small effect ε² &lt;= 0.010 grouped as city-wide even if p &lt; 0.05; graded when ε² &gt;= 0.14)</p>
                <div class="legend-row t-micro" aria-label="District color legend">
                  <span class="legend-chip"><span class="legend-swatch" style="background:var(--ink);"></span>Old Town</span>
                  <span class="legend-chip"><span class="legend-swatch" style="background:var(--blue);"></span>Kazimierz</span>
                  <span class="legend-chip"><span class="legend-swatch" style="background:var(--green);"></span>Podgórze</span>
                </div>
                <table class="data-table responsive-table" style="margin-top:12px;">
                  <caption class="visually-hidden">Table 4.7: City-wide consensus vs graded district effects across Old Town, Kazimierz, and Podgórze</caption>
                  <thead>
                    <tr>
                      <th scope="col" class="t-micro">item</th>
                      <th scope="col" class="t-micro">register</th>
                      <th scope="col" class="t-micro">old town</th>
                      <th scope="col" class="t-micro">kazimierz</th>
                      <th scope="col" class="t-micro">podgórze</th>
                      <th scope="col" class="t-micro">district gradient (1–5)</th>
                      <th scope="col" class="t-micro">ε² / p</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${KRAKOW_THESIS_DATA.registers.map(r => `
                      <tr>
                        <td data-label="item" class="t-small"><strong>${esc(r.code)}</strong> ${esc(r.label)}</td>
                        <td data-label="register" class="t-micro"><span style="display:inline-block;padding:2px 6px;border:1px solid var(--ink);background:${r.register === "city-wide" ? "var(--sodium)" : "var(--pink)"};color:var(--ink);">${esc(r.register)}</span></td>
                        <td data-label="old town" class="t-small tnum">${r.means[0].toFixed(2)}</td>
                        <td data-label="kazimierz" class="t-small tnum">${r.means[1].toFixed(2)}</td>
                        <td data-label="podgórze" class="t-small tnum">${r.means[2].toFixed(2)}</td>
                        <td data-label="district gradient">
                          <div style="display:grid;gap:3px;min-width:120px;">
                            <div style="height:6px;width:${(r.means[0] / 5) * 100}%;background:var(--ink);" title="Old Town: ${r.means[0].toFixed(2)}"></div>
                            <div style="height:6px;width:${(r.means[1] / 5) * 100}%;background:var(--blue);" title="Kazimierz: ${r.means[1].toFixed(2)}"></div>
                            <div style="height:6px;width:${(r.means[2] / 5) * 100}%;background:var(--green);" title="Podgórze: ${r.means[2].toFixed(2)}"></div>
                          </div>
                        </td>
                        <td data-label="ε² / p" class="t-micro tnum">ε²=${r.epsilonSq.toFixed(3)}, p=${r.p < 0.002 ? "&lt;0.001" : r.p.toFixed(3)}</td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>
            </div>
          `;
        } else if (activeTab === "models") {
          viewEl.innerHTML = `
            <div style="display:grid;gap:32px;">
              <div>
                <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
                  <p class="t-micro" id="thesis-model-title">${modelView === "ols" ? "table 4.8 — ols attitude model (n = 428, r² = 0.801)" : "table 4.9 — logit move-out intention (n = 430, 68 events, pseudo-r² = 0.275)"}</p>
                  <div class="seg-switch" id="thesis-model-switch" role="group" aria-label="Regression model">
                    <button type="button" class="seg-switch-btn t-micro" data-seg="ols" aria-pressed="${modelView === "ols" ? "true" : "false"}">ols attitude (β)</button>
                    <button type="button" class="seg-switch-btn t-micro" data-seg="logit" aria-pressed="${modelView === "logit" ? "true" : "false"}">logit move-out (or)</button>
                  </div>
                </div>
                <div id="thesis-model-table-wrap">${renderModelTableHtml()}</div>
              </div>

              <div>
                <p class="t-micro">table 4.10 — k-means typology poles (k = 2, cost/benefit correlation r = -0.73)</p>
                <div style="margin-top:12px;display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;">
                  ${KRAKOW_THESIS_DATA.clusters.map((c, ci) => `
                    <div style="border:2px solid var(--ink);padding:20px;background:${ci === 0 ? "var(--pink)" : "var(--sodium)"};color:#0A0A0A;">
                      <p class="t-micro">cluster 0${ci + 1}</p>
                      <h3 class="t-h2" style="margin-top:6px;">${esc(c.name)} (${c.sharePct}%)</h3>
                      <p class="t-small tnum" style="margin-top:10px;">n = ${c.n}, mean costs ${c.costs.toFixed(2)}, mean benefits ${c.benefits.toFixed(2)}</p>
                      <p class="t-small fw-600 tnum" style="margin-top:6px;">considering leaving: ${c.consideringMovePct}%</p>
                    </div>
                  `).join("")}
                </div>
              </div>
            </div>
          `;
          const modelSwitch = viewEl.querySelector<HTMLElement>("#thesis-model-switch")!;
          const titleEl = viewEl.querySelector<HTMLElement>("#thesis-model-title")!;
          const tableWrap = viewEl.querySelector<HTMLElement>("#thesis-model-table-wrap")!;
          initSegSwitch(modelSwitch, val => {
            modelView = val as "ols" | "logit";
            titleEl.textContent = modelView === "ols"
              ? "table 4.8 — ols attitude model (n = 428, r² = 0.801)"
              : "table 4.9 — logit move-out intention (n = 430, 68 events, pseudo-r² = 0.275)";
            tableWrap.innerHTML = renderModelTableHtml();
            animateSubSwap(tableWrap);
          });
        } else if (activeTab === "qual") {
          viewEl.innerHTML = `
            <div style="display:grid;gap:36px;">
              <div>
                <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
                  <p class="t-micro">chapter v — coding matrix (10 interviews × 11 themes)</p>
                  <div class="seg-switch" id="thesis-origin-switch" role="group" aria-label="Theme origin filter">
                    <button type="button" class="seg-switch-btn t-micro" data-seg="all" aria-pressed="${themeOrigin === "all" ? "true" : "false"}">all (11)</button>
                    <button type="button" class="seg-switch-btn t-micro" data-seg="deductive" aria-pressed="${themeOrigin === "deductive" ? "true" : "false"}">deductive (7)</button>
                    <button type="button" class="seg-switch-btn t-micro" data-seg="inductive" aria-pressed="${themeOrigin === "inductive" ? "true" : "false"}">inductive (4)</button>
                  </div>
                </div>
                <div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:16px;align-items:center;" class="t-micro">
                  <span style="display:inline-flex;align-items:center;gap:6px;"><span style="width:12px;height:12px;border:1.5px solid var(--ink);background:var(--paper);display:inline-block;"></span>0 = absent</span>
                  <span style="display:inline-flex;align-items:center;gap:6px;"><span style="width:12px;height:12px;border:1.5px solid var(--ink);background:var(--blue);display:inline-block;"></span>1 = present</span>
                  <span style="display:inline-flex;align-items:center;gap:6px;"><span style="width:12px;height:12px;border:1.5px solid var(--ink);background:var(--ink);display:inline-block;"></span>2 = central</span>
                </div>
                <div style="overflow-x:auto;margin-top:12px;">
                  <table class="data-table">
                    <caption class="visually-hidden">Chapter V qualitative coding matrix: 10 interviews across 11 themes</caption>
                    <thead>
                      <tr>
                        <th scope="col" class="t-micro">theme</th>
                        <th scope="col" class="t-micro">origin</th>
                        ${KRAKOW_THESIS_DATA.respondents.map(r => `<th scope="col" class="t-micro" title="${esc(r.district)} [${esc(r.note)}]">${esc(r.name)}</th>`).join("")}
                      </tr>
                    </thead>
                    <tbody id="thesis-matrix-tbody">
                      ${renderMatrixRowsHtml()}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <p class="t-micro">resident voices (verbatim transcripts translated from polish)</p>
                <div style="margin-top:12px;display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;">
                  ${KRAKOW_THESIS_DATA.quotes.map(q => `
                    <blockquote style="border:2px solid var(--ink);padding:18px;background:var(--paper);margin:0;">
                      <p class="t-micro">${esc(q.category)}</p>
                      <p class="t-body" style="margin-top:10px;font-weight:600;">${esc(q.en)}</p>
                      <p class="t-micro" style="margin-top:8px;opacity:0.75;">${esc(q.pl)}</p>
                      <footer class="t-micro" style="margin-top:10px;">[${esc(q.author)}]</footer>
                    </blockquote>
                  `).join("")}
                </div>
              </div>
            </div>
          `;
          const originSwitch = viewEl.querySelector<HTMLElement>("#thesis-origin-switch")!;
          const tbodyEl = viewEl.querySelector<HTMLElement>("#thesis-matrix-tbody")!;
          initSegSwitch(originSwitch, val => {
            themeOrigin = val as "all" | "deductive" | "inductive";
            tbodyEl.innerHTML = renderMatrixRowsHtml();
            animateSubSwap(tbodyEl);
          });
        } else {
          viewEl.innerHTML = `
            <div style="display:grid;gap:36px;">
              <div>
                <table class="data-table responsive-table" style="margin-top:12px;">
                  <caption class="t-micro data-table-caption">table 6.1 — convergent joint display (survey n = 446 + 10 interviews)</caption>
                  <thead>
                    <tr>
                      <th scope="col" class="t-micro">dimension</th>
                      <th scope="col" class="t-micro">quantitative</th>
                      <th scope="col" class="t-micro">qualitative</th>
                      <th scope="col" class="t-micro">status</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${KRAKOW_THESIS_DATA.jointDisplay.map(row => `
                      <tr>
                        <td data-label="dimension" class="t-small fw-600">${esc(row.dimension)}</td>
                        <td data-label="quantitative" class="t-small">${esc(row.quant)}</td>
                        <td data-label="qualitative" class="t-small">${esc(row.qual)}<div class="t-micro" style="margin-top:4px;opacity:0.8;">${esc(row.note)}</div></td>
                        <td data-label="status" class="t-micro"><span style="display:inline-block;padding:2px 6px;border:1px solid var(--ink);background:${row.status === "tension" ? "var(--sodium)" : row.status === "partial" ? "var(--lavender)" : "var(--mint)"};color:#0A0A0A;">${esc(row.status)}</span></td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>
            </div>
          `;
        }
      }
    });
  }

  if (p.id === "petcare") {
    const dsBoard = document.getElementById("petcare-ds-board");
    const dsSwatches = document.getElementById("petcare-ds-swatches");
    const dsSwitch = document.getElementById("ds-polarity-switch");

    function renderDsSwatches(theme: "light" | "dark") {
      if (!dsBoard || !dsSwatches) return;
      const list = theme === "light" ? PETCARE_CASE_DATA.designSystem.lightTokens : PETCARE_CASE_DATA.designSystem.darkTokens;
      const existingCards = Array.from(dsSwatches.querySelectorAll<HTMLElement>(".ds-swatch-card"));
      if (existingCards.length === list.length) {
        list.forEach((t, i) => {
          const card = existingCards[i];
          const chip = card.querySelector<HTMLElement>(".ds-swatch-chip");
          const labelEl = card.querySelector<HTMLElement>(".ds-swatch-label");
          const hexEl = card.querySelector<HTMLElement>(".ds-swatch-hex");
          if (chip) chip.style.backgroundColor = t.hex;
          if (labelEl) labelEl.textContent = t.label;
          if (hexEl) hexEl.textContent = t.hex;
        });
        return;
      }
      dsSwatches.innerHTML = list.map(t => `
        <div class="ds-swatch-card">
          <div class="ds-swatch-chip" style="background-color:${t.hex};"></div>
          <p class="t-micro fw-600 ds-swatch-label">${esc(t.label)}</p>
          <p class="t-micro tnum ds-swatch-hex" style="opacity:0.78;margin-top:2px;">${esc(t.hex)}</p>
        </div>
      `).join("");
    }

    if (dsSwitch) {
      initSegSwitch(dsSwitch, val => renderDsSwatches(val === "dark" ? "dark" : "light"));
    }
    renderDsSwatches("light");

    const pTablistEl = document.getElementById("petcare-tabs")!;
    const pPanelEl = document.getElementById("petcare-dossier-panel")!;
    const pOrder = ["discovery", "usability", "ia", "features"] as const;
    const pLabels: Record<string, string> = {
      discovery: "01 discovery [4 idis]",
      usability: "02 usability tests [n = 5]",
      ia: "03 architecture & states",
      features: "04 key features & prototype"
    };

    createDossierTabController({
      tablistEl: pTablistEl,
      panelEl: pPanelEl,
      tabOrder: pOrder,
      tabLabels: pLabels,
      dataAttr: "ptab",
      initialTab: "discovery",
      renderContent: (activePtab, viewEl) => {
        if (activePtab === "discovery") {
          viewEl.innerHTML = `
            <div style="display:grid;gap:36px;">
              <div>
                <p class="t-micro">discovery cohort [4 anonymized caregiver interviews, volunteer sample]</p>
                <div style="margin-top:12px;display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;">
                  ${PETCARE_CASE_DATA.discoveryCohorts.map(c => `
                    <div style="border:2px solid var(--ink);padding:16px;background:var(--paper);">
                      <p class="t-micro">${esc(c.id)}</p>
                      <h3 class="t-h2" style="margin-top:4px;">${esc(c.name)}</h3>
                      <p class="t-small t-editorial-prose" style="margin-top:8px;">${esc(c.context)}</p>
                    </div>
                  `).join("")}
                </div>
              </div>

              <div>
                <table class="data-table responsive-table" style="margin-top:12px;">
                  <caption class="t-micro data-table-caption">evidence chain [research-audit.md, E01–E08 verbatim trace to product decisions]</caption>
                  <thead>
                    <tr>
                      <th scope="col" class="t-micro">id / participant</th>
                      <th scope="col" class="t-micro">verbatim statement</th>
                      <th scope="col" class="t-micro">interpretation</th>
                      <th scope="col" class="t-micro">product decision</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${PETCARE_CASE_DATA.evidenceChain.map(e => `
                      <tr>
                        <td data-label="id" class="t-small fw-600">${esc(e.id)} — ${esc(e.source)}</td>
                        <td data-label="quote" class="t-small t-editorial-prose">${esc(e.quote)}</td>
                        <td data-label="interpretation" class="t-small t-editorial-prose">${esc(e.interpretation)}</td>
                        <td data-label="decision" class="t-small t-editorial-prose">${esc(e.decision)}</td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>
            </div>
          `;
        } else if (activePtab === "usability") {
          viewEl.innerHTML = `
            <div style="display:grid;gap:36px;">
              <div>
                <table class="data-table responsive-table" style="margin-top:12px;">
                  <caption class="t-micro data-table-caption">round 1 think-aloud cohort [n = 5 participants, tasks T01–T06, T08, 26/35 unassisted]</caption>
                  <thead>
                    <tr>
                      <th scope="col" class="t-micro">id</th>
                      <th scope="col" class="t-micro">caregiver profile</th>
                      <th scope="col" class="t-micro">pet &amp; context</th>
                      <th scope="col" class="t-micro">digital fluency</th>
                      <th scope="col" class="t-micro">session note</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${PETCARE_CASE_DATA.usabilityParticipants.map(u => `
                      <tr>
                        <td data-label="id" class="t-small fw-600 tnum">${esc(u.id)}</td>
                        <td data-label="profile" class="t-small">${esc(u.profile)}</td>
                        <td data-label="pet" class="t-small">${esc(u.pet)}</td>
                        <td data-label="fluency" class="t-micro">${esc(u.tech)}</td>
                        <td data-label="note" class="t-small t-editorial-prose">${esc(u.order)}</td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>

              <div>
                <table class="data-table responsive-table" style="margin-top:12px;">
                  <caption class="t-micro data-table-caption">test task protocol [T01–T06, T08 tested = 35 trials, T07 deferred beyond v2]</caption>
                  <thead>
                    <tr>
                      <th scope="col" class="t-micro">task</th>
                      <th scope="col" class="t-micro">scope</th>
                      <th scope="col" class="t-micro">initial state</th>
                      <th scope="col" class="t-micro">success condition</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${PETCARE_CASE_DATA.testTasks.map(tk => `
                      <tr>
                        <td data-label="task" class="t-small fw-600 tnum">${esc(tk.id)}</td>
                        <td data-label="scope" class="t-micro"><span style="display:inline-block;padding:2px 6px;border:1px solid var(--ink);background:${tk.status.startsWith("tested") ? "var(--mint)" : "var(--paper)"};">${esc(tk.status)}</span></td>
                        <td data-label="initial state" class="t-small">${esc(tk.start)}</td>
                        <td data-label="goal" class="t-small t-editorial-prose">${esc(tk.goal)}</td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>

              <div style="border:2px solid var(--ink);padding:18px;background:var(--sodium);">
                <p class="t-micro">expert review &amp; route alignment [stage 5]</p>
                <p class="t-small t-editorial-prose" style="margin-top:8px;">${esc(PETCARE_CASE_DATA.expertReviewRepair)}</p>
              </div>

              <div>
                <table class="data-table responsive-table" style="margin-top:12px;">
                  <caption class="t-micro data-table-caption">usability defect ledger &amp; design resolution [U-01..U-06]</caption>
                  <thead>
                    <tr>
                      <th scope="col" class="t-micro">id</th>
                      <th scope="col" class="t-micro">severity</th>
                      <th scope="col" class="t-micro">task</th>
                      <th scope="col" class="t-micro">session observation</th>
                      <th scope="col" class="t-micro">ui resolution</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${PETCARE_CASE_DATA.usabilityDefects.map(d => `
                      <tr>
                        <td data-label="id" class="t-small fw-600 tnum">${esc(d.id)}</td>
                        <td data-label="severity" class="t-micro"><span style="display:inline-block;padding:2px 6px;border:1px solid var(--ink);background:${d.severity.includes("Critical") ? "var(--pink)" : d.severity.includes("Major") ? "var(--sodium)" : "var(--paper)"};color:#0A0A0A;">${esc(d.severity)}</span></td>
                        <td data-label="task" class="t-micro tnum">${esc(d.task)}</td>
                        <td data-label="observation" class="t-small t-editorial-prose">${esc(d.finding)}</td>
                        <td data-label="fix" class="t-small t-editorial-prose">${esc(d.fix)}</td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>
            </div>
          `;
        } else if (activePtab === "ia") {
          viewEl.innerHTML = `
            <div style="display:grid;gap:36px;">
              <div>
                <p class="t-micro">information architecture sitemap [4 product branches: onboarding, daily hub, record, sharing]</p>
                <div class="ia-flow-grid">
                  ${PETCARE_CASE_DATA.flowStages.map(st => `
                    <div class="ia-node">
                      <span class="t-micro" style="padding:2px 6px;border:1px solid var(--ink);background:var(--sodium);align-self:flex-start;">${esc(st.step)}</span>
                      <p class="t-small t-editorial-prose">${esc(st.detail)}</p>
                    </div>
                  `).join("")}
                </div>
              </div>

              <div style="border:2px solid var(--ink);padding:18px;background:var(--paper);">
                <p class="t-micro">architectural integrity rules [reversible design decisions]</p>
                <ul class="access-list t-small t-editorial-prose" style="margin-top:8px;gap:6px;">
                  ${PETCARE_CASE_DATA.reversibleDecisions.map(rd => `<li>${esc(rd)}</li>`).join("")}
                </ul>
              </div>

              <div>
                <table class="data-table responsive-table" style="margin-top:12px;">
                  <caption class="t-micro data-table-caption">8-dimension explicit state vocabulary [no implicit inferences]</caption>
                  <thead>
                    <tr>
                      <th scope="col" class="t-micro">dimension</th>
                      <th scope="col" class="t-micro">ui label</th>
                      <th scope="col" class="t-micro">semantic rule</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${PETCARE_CASE_DATA.stateVocabulary.map(sv => `
                      <tr>
                        <td data-label="dimension" class="t-small fw-600">${esc(sv.dimension)}</td>
                        <td data-label="label" class="t-micro"><span style="display:inline-block;padding:2px 8px;border:1px solid var(--ink);background:var(--paper);">${esc(sv.label)}</span></td>
                        <td data-label="rule" class="t-small t-editorial-prose">${esc(sv.meaning)}</td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>
            </div>
          `;
        } else {
          viewEl.innerHTML = `
            <div style="display:grid;gap:28px;">
              <div>
                <p class="t-micro">6 evidence-grounded key features</p>
                <div style="margin-top:12px;display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:12px;">
                  ${PETCARE_CASE_DATA.keyFeatures.map(kf => `
                    <div style="border:2px solid var(--ink);padding:18px;background:var(--paper);">
                      <p class="t-small fw-600">${esc(kf.title)}</p>
                      <p class="t-small t-editorial-prose" style="margin-top:8px;">${esc(kf.desc)}</p>
                    </div>
                  `).join("")}
                </div>
              </div>

              <div style="border:2px solid var(--ink);padding:20px;background:var(--sodium);display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:16px;">
                <div>
                  <p class="t-micro">interactive delivery</p>
                  <p class="t-lead" style="margin-top:4px;">Test every state in the browser prototype or inspect all 14 Figma screens.</p>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:12px;">
                  <a class="btn-primary t-small" href="/petcare/prototype" target="_blank" rel="noopener noreferrer"><span>open prototype ↗</span></a>
                  <a class="chip-toggle t-micro" href="/petcare/design-system" target="_blank" rel="noopener noreferrer">design system board ↗</a>
                  <a class="chip-toggle t-micro" href="${esc(p.secondaryUrl || "#")}" target="_blank" rel="noopener noreferrer">inspect in figma ↗</a>
                  ${p.researchBoardUrl ? `<a class="chip-toggle t-micro" href="${esc(p.researchBoardUrl)}" target="_blank" rel="noopener noreferrer">figjam research ↗</a>` : ""}
                </div>
              </div>
            </div>
          `;
        }
      }
    });
  }
}

// ROUTE 4: ABOUT (#/about)
function renderAbout(main: HTMLElement): void {
  document.title = ROUTE_SEO.about.title;
  const resLabels = ["8 × 8", "16 × 16", "32 × 32", "64 × 64", "original"];
  const resVals = [8, 16, 32, 64, 0];

  main.innerHTML = `
    <section class="sub-sec" data-surface="paper">
      <div class="grid">
        <div class="col-1-5">
          <figure>
            <div class="detail-media-frame is-square">
              <img class="detail-media-img is-portrait" src="${esc(PORTRAIT_IMAGE)}" alt="Grzegorz Seweryn — Junior UX Researcher and Product Designer in Kraków" width="768" height="1024" loading="eager" decoding="async">
              <canvas class="detail-canvas is-square" id="about-portrait" aria-hidden="true"></canvas>
            </div>
            <div class="scrubber-wrap">
              <div class="scrubber-head">
                <label class="t-micro" for="about-res">portrait resolution — slide to reveal</label>
                <output class="t-micro tnum" id="about-res-out" for="about-res">32 × 32</output>
              </div>
              <input class="scrubber-input" type="range" id="about-res" min="0" max="4" step="1" value="2">
            </div>
          </figure>
        </div>

        <div class="col-7-12">
          <p class="t-micro">about</p>
          <h1 class="t-h1" tabindex="-1" style="margin-top:8px;">Grzegorz Seweryn</h1>
          <p class="t-lead" style="margin-top:16px;">${esc(PORTFOLIO_META.role)}, ${esc(PORTFOLIO_META.city)}</p>
          <p class="t-body t-editorial-prose" style="margin-top:24px;">I am Grzegorz, based in Kraków, looking for my first role in UX Research or Product Design. Before moving into dedicated UX case studies, I spent my daily work on the frontline of commercial products: supporting customers at Lunching and Alior Bank, and auditing policy records at Warta.</p>
          <p class="t-body t-editorial-prose" style="margin-top:16px;">Those roles let me watch where real banking, insurance, and SaaS users stall, misread instructions, and generate avoidable support costs. At Lunching I reproduced recurring interface errors, wrote structured bug reports in Jira, and tracked fixes directly with the engineering team.</p>
          <p class="t-body t-editorial-prose" style="margin-top:16px;">My formal education pairs that operational view with interface craft and research rigour: a BA in Graphic Design and UX at WSE im. ks. Józefa Tischnera for typography, prototyping, and component systems, followed by an MA in Sociology and Data Analysis at Jagiellonian University for survey design, in-depth interviews, and SPSS modelling.</p>
          <p class="t-body t-editorial-prose" style="margin-top:16px;">I also test AI-assisted research workflows, MCP integrations, and open-source GitHub tools in daily practice, keeping only what speeds up work without bypassing verification.</p>

          <div class="about-bg-grid" style="margin-top:44px;">
            <div>
              <h2 class="t-micro">experience [frontline &amp; ops]</h2>
              <div class="case-grid" style="margin-top:12px;">
                ${WORK_EXPERIENCE.map(w => `
                  <div class="case-block" style="padding-block:16px;">
                    <span class="t-micro tnum">${esc(w.period.toLowerCase())}</span>
                    <span class="t-small fw-600">${esc(w.role)}</span>
                    <span class="t-micro t-editorial-prose">${esc(w.place)}</span>
                  </div>
                `).join("")}
              </div>
            </div>

            <div>
              <h2 class="t-micro">education</h2>
              <div class="case-grid" style="margin-top:12px;">
                ${EXPERIENCE_LIST.map(ex => `
                  <div class="case-block" style="padding-block:16px;">
                    <span class="t-micro tnum">${esc(ex.period.toLowerCase())}</span>
                    <span class="t-small fw-600">${esc(ex.role)}</span>
                    <span class="t-micro">${esc(ex.place)}</span>
                  </div>
                `).join("")}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="sec" id="about-toolkit" data-surface="sodium">
      <div class="grid">
        <p class="col-1-3 t-micro">methods &amp; tools</p>
        <h2 class="col-5-12 t-h2 reveal-text">What I actually use across research, architecture, evaluation, and workflow.</h2>
        <div class="col-full toolkit-grid">
          ${TOOLKIT_GROUPS.map(g => `
            <article class="toolkit-card">
              <div class="toolkit-card-head">
                <span class="t-micro tnum">${esc(g.num)}</span>
                <h3 class="t-lead toolkit-card-title">${esc(g.label)}</h3>
              </div>
              <p class="t-micro toolkit-card-summary t-editorial-prose">${esc(g.summary)}</p>
              <ul class="toolkit-card-list">
                ${g.items.map(it => `<li class="t-small">${esc(it)}</li>`).join("")}
              </ul>
            </article>
          `).join("")}
        </div>
      </div>
    </section>

    <section class="sec" id="about-principles" data-surface="paper">
      <div class="grid">
        <p class="col-1-3 t-micro">how i work</p>
        <h2 class="col-5-12 t-h2 reveal-text">Three habits that keep research honest and UI concrete.</h2>
        <div class="col-full principles-grid">
          ${WORKING_PRINCIPLES.map(pr => `
            <article class="principle-card">
              <span class="t-micro tnum">${esc(pr.num)}</span>
              <h3 class="t-lead" style="margin-top:8px;">${esc(pr.title)}</h3>
              <p class="t-small t-editorial-prose" style="margin-top:10px;opacity:0.9;">${esc(pr.body)}</p>
            </article>
          `).join("")}
        </div>
        <div class="col-full passes-cta-row" style="margin-top:40px;">
          <a class="btn-primary t-small" href="/work"><span>explore both case studies</span></a>
          <a class="btn-text t-small u-anim" href="mailto:${esc(PORTFOLIO_META.email)}?subject=${encodeURIComponent("CV Request - Grzegorz Seweryn")}">request cv / resume ↗</a>
          <a class="btn-text t-small u-anim" href="/contact">get in touch →</a>
        </div>
        <p class="col-full t-micro" style="margin-top:20px;opacity:0.78;">Privacy: self-hosted fonts, zero third-party cookies, trackers, or external analytics.</p>
      </div>
    </section>
  `;

  const pCtrl = initMediaCanvas(document.getElementById("about-portrait") as HTMLCanvasElement, {
    imageSrc: PORTRAIT_IMAGE,
    seedKey: "grzegorz-seweryn-portrait",
    palette: [TOKENS.sodium, TOKENS.ink, TOKENS.blue, TOKENS.paper],
    initialGrid: 32,
    cropY: 0.88,
    pixelTint: true,
    isMotionOn: () => state.motionOn,
    onCleanup: addCleanup
  });

  const pScrub = document.getElementById("about-res") as HTMLInputElement;
  const pOut = document.getElementById("about-res-out")!;
  pScrub.addEventListener("input", () => {
    const v = Number(pScrub.value);
    pOut.textContent = resLabels[v] || "original";
    pCtrl.setResolution(resVals[v] ?? 0);
  });
}

// ROUTE 5: CONTACT (#/contact)
function renderContact(main: HTMLElement): void {
  document.title = ROUTE_SEO.contact.title;
  main.innerHTML = `
    <section class="sub-sec" data-surface="sodium">
      <div class="grid">
        <div class="col-full" style="max-width:66ch;">
          <p class="t-micro">contact</p>
          <h1 class="t-h1" tabindex="-1" style="margin-top:8px;">Looking for my first UX role.</h1>
          <p class="t-body" style="margin-top:16px;">Open to entry-level and junior UX Research or Product Design positions in Kraków, Warsaw, or Remote. Write directly to <a class="u-anim fw-600" href="mailto:${esc(PORTFOLIO_META.email)}">${esc(PORTFOLIO_META.email)}</a> or prepare an email draft below.</p>
          <div style="margin-top:16px;display:flex;flex-wrap:wrap;gap:10px;">
            <button type="button" class="chip-toggle t-micro" id="copy-email-btn">copy email</button>
            <a class="chip-toggle t-micro" href="mailto:${esc(PORTFOLIO_META.email)}?subject=${encodeURIComponent("CV Request - Grzegorz Seweryn")}">request cv / resume ↗</a>
            <a class="chip-toggle t-micro" href="${esc(PORTFOLIO_META.linkedin)}" target="_blank" rel="noopener noreferrer">linkedin ↗</a>
            <a class="chip-toggle t-micro" href="${esc(PORTFOLIO_META.github)}" target="_blank" rel="noopener noreferrer">github ↗</a>
          </div>
        </div>
      </div>

      <div class="grid" style="margin-top:48px;">
        <div class="col-full" style="max-width:680px;">
          <p class="t-micro" style="margin-bottom:16px;">send a message</p>
          <form class="contact-form-grid" id="contact-brief-form" style="margin-top:0;" novalidate>
            <div class="field-group contact-form-full">
              <label class="t-micro" for="cf-name">your name / team *</label>
              <input class="text-input" id="cf-name" type="text" required autocomplete="name" aria-describedby="cf-name-err" placeholder="Alex Novak, Product Team">
              <span class="field-error t-micro" id="cf-name-err" aria-live="polite"></span>
            </div>
            <div class="field-group contact-form-full">
              <label class="t-micro" for="cf-msg">role, project, or message *</label>
              <textarea class="textarea-input" id="cf-msg" rows="4" required aria-describedby="cf-msg-err cf-helper" placeholder="Tell me about the role, team, or research problem..."></textarea>
              <span class="field-error t-micro" id="cf-msg-err" aria-live="polite"></span>
              <span class="t-micro" id="cf-helper" style="opacity:0.75;">Prepares a pre-filled draft in your email client so you send directly from your inbox.</span>
            </div>
            <div class="contact-form-full" style="display:flex;flex-wrap:wrap;align-items:center;gap:16px;">
              <button type="submit" class="btn-primary t-small"><span>prepare email draft</span></button>
            </div>
          </form>
        </div>
      </div>

      <dialog class="raster-dialog" id="contact-dialog" aria-labelledby="contact-dlg-title">
        <p class="t-micro">draft ready</p>
        <h2 class="t-h2" id="contact-dlg-title" style="margin-top:8px;">Ready to send.</h2>
        <p class="t-body" id="contact-dlg-body" style="margin-top:16px;"></p>
        <div style="margin-top:24px;display:flex;flex-wrap:wrap;gap:12px;">
          <a class="btn-primary btn-sm t-small" id="contact-mailto-link" href="#"><span>open in mail app</span></a>
          <button type="button" class="chip-toggle t-small" id="contact-dlg-close">close</button>
        </div>
      </dialog>
    </section>
  `;

  const copyBtn = document.getElementById("copy-email-btn")!;
  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(PORTFOLIO_META.email);
      copyBtn.textContent = "email copied";
      window.setTimeout(() => { copyBtn.textContent = "copy email"; }, 2200);
    } catch {
      copyBtn.textContent = PORTFOLIO_META.email;
    }
  });

  const dialog = document.getElementById("contact-dialog") as HTMLDialogElement;
  document.getElementById("contact-dlg-close")!.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });

  const nameInput = document.getElementById("cf-name") as HTMLInputElement;
  const msgInput = document.getElementById("cf-msg") as HTMLTextAreaElement;
  const nameErr = document.getElementById("cf-name-err")!;
  const msgErr = document.getElementById("cf-msg-err")!;

  const setFieldError = (field: HTMLElement, errNode: HTMLElement, msg: string) => {
    if (msg) {
      field.setAttribute("aria-invalid", "true");
      field.classList.add("is-invalid");
      errNode.textContent = msg;
    } else {
      field.removeAttribute("aria-invalid");
      field.classList.remove("is-invalid");
      errNode.textContent = "";
    }
  };

  nameInput.addEventListener("input", () => {
    if (nameInput.value.trim()) setFieldError(nameInput, nameErr, "");
  });
  msgInput.addEventListener("input", () => {
    if (msgInput.value.trim()) setFieldError(msgInput, msgErr, "");
  });

  document.getElementById("contact-brief-form")!.addEventListener("submit", e => {
    e.preventDefault();
    const name = nameInput.value.trim();
    const msg = msgInput.value.trim();

    let firstInvalid: HTMLElement | null = null;
    if (!name) {
      setFieldError(nameInput, nameErr, "Please enter your name or team.");
      firstInvalid = nameInput;
    } else {
      setFieldError(nameInput, nameErr, "");
    }

    if (!msg) {
      setFieldError(msgInput, msgErr, "Please write a brief message or role summary.");
      if (!firstInvalid) firstInvalid = msgInput;
    } else {
      setFieldError(msgInput, msgErr, "");
    }

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    const bodyText = `Thank you, ${name}. Your message for Grzegorz Seweryn is formatted and ready to open in your email client.`;
    document.getElementById("contact-dlg-body")!.textContent = bodyText;

    const mailSubject = encodeURIComponent(`UX Role / Inquiry [${name}]`);
    const mailBody = encodeURIComponent(`From: ${name}\n\n${msg}`);
    document.getElementById("contact-mailto-link")!.setAttribute("href", `mailto:${PORTFOLIO_META.email}?subject=${mailSubject}&body=${mailBody}`);
    dialog.showModal();
  });
}

// ROUTE 6: 404
function renderNotFound(main: HTMLElement): void {
  document.title = "404 — Page Not Found" + COPY.siteTitleSuffix;
  const ch = window.innerWidth >= 768 ? 16 : 8;
  main.innerHTML = `
    <section class="sub-sec" data-surface="sodium">
      <div class="grid">
        <div class="col-full">
          ${svgBitmapText("404", ch, TOKENS.ink, { className: "notfound-bitmap", ariaHidden: true, bold: true })}
          <h1 class="t-h1" tabindex="-1">Page not found.</h1>
          <p class="t-body" style="margin-top:14px;max-width:48ch;">This page does not exist or may have moved when clean URLs were introduced.</p>
          <div style="margin-top:28px;">
            <a class="btn-text t-lead u-anim" href="/">back to overview →</a>
          </div>
        </div>
      </div>
    </section>
  `;
}

// History API Router (supports clean URLs + automatic legacy hash /#/... redirects)
const SITE_ORIGIN = "https://grzegorzseweryn.pl";

const ROUTE_SEO = {
  home: {
    title: COPY.homeTitle,
    description:
      "Portfolio of Grzegorz Seweryn, Junior UX Researcher & Product Designer in Kraków. Empirical mixed-methods research, interface design, and motion craft.",
    ogType: "website"
  },
  work: {
    title: "UX Research & Design Case Studies — Grzegorz Seweryn",
    description:
      "Selected UX research and product design case studies by Grzegorz Seweryn: Kraków Urban Services & Stakeholder Research (N = 446) and PetCare Medication Coordination.",
    ogType: "website"
  },
  krakow: {
    title: "Kraków Touristification Study — Grzegorz Seweryn",
    description:
      "Mixed-methods stakeholder and spatial friction study in Kraków (N = 446 residents, 10 interviews), translating user segments into public-service and mobility recommendations.",
    ogType: "article"
  },
  petcare: {
    title: "PetCare UX Research & UI Case Study — Grzegorz Seweryn",
    description:
      "End-to-end UX research and product design case study by Grzegorz Seweryn: 4 caregiver interviews, 5 usability tests (4/4 sev 3-4 fixes), rejected UI flows, and 14 screens.",
    ogType: "article"
  },
  about: {
    title: "About Grzegorz Seweryn — UX Researcher & Product Designer",
    description:
      "Background of Grzegorz Seweryn in Kraków: frontline customer support and Jira bug triage (Lunching, Alior Bank, Warta), paired with MA Sociology and BA Graphic Design & UX.",
    ogType: "profile"
  },
  contact: {
    title: "Contact Grzegorz Seweryn — UX & Product Design Roles",
    description:
      "Contact Grzegorz Seweryn for junior UX Research or Product Design roles in Kraków, Warsaw, or Remote. View LinkedIn, GitHub, or send an inquiry.",
    ogType: "website"
  }
} as const;

interface RouteMatch {
  view: "home" | "work" | "study" | "about" | "contact" | "404";
  param?: string;
  key: string;
  canonicalPath: string;
}

function normalizePathname(raw: string): string {
  const path = (raw || "/").split(/[?#]/)[0];
  if (path === "/" || path === "") return "/";
  return "/" + path.replace(/^\/+|\/+$/g, "");
}

function legacyHashToPath(hash: string): string | null {
  if (!hash || !hash.startsWith("#/")) return null;
  const clean = normalizePathname(hash.slice(1));
  if (clean === "/krakow-touristification-thesis.pdf") return "/work/krakow-touristification";
  if (clean === "/projekty/portfolio-desk" || clean === "/work/portfolio-desk") return "/work";
  if (clean === "/projekty") return "/work";
  if (clean.startsWith("/projekty/")) return "/work/" + clean.slice("/projekty/".length);
  if (clean === "/o-mnie") return "/about";
  if (clean === "/kontakt") return "/contact";
  return clean;
}

function parseRoute(pathname: string): RouteMatch {
  const clean = normalizePathname(pathname);
  if (clean === "/") return { view: "home", key: "home", canonicalPath: "/" };
  const parts = clean.split("/").filter(Boolean);
  if ((parts[0] === "work" || parts[0] === "projekty") && parts.length === 1) {
    return { view: "work", key: "work", canonicalPath: "/work" };
  }
  if ((parts[0] === "work" || parts[0] === "projekty") && parts.length === 2) {
    const id = decodeURIComponent(parts[1]);
    return { view: "study", param: id, key: "study:" + id, canonicalPath: `/work/${encodeURIComponent(id)}` };
  }
  if ((parts[0] === "about" || parts[0] === "o-mnie") && parts.length === 1) {
    return { view: "about", key: "about", canonicalPath: "/about" };
  }
  if ((parts[0] === "contact" || parts[0] === "kontakt") && parts.length === 1) {
    return { view: "contact", key: "contact", canonicalPath: "/contact" };
  }
  return { view: "404", key: "404:" + clean, canonicalPath: clean };
}

function buildRouteDescription(route: RouteMatch, isNotFound: boolean): { description: string; ogType: string } {
  if (isNotFound) {
    return {
      description: "The requested page could not be found on grzegorzseweryn.pl.",
      ogType: "website"
    };
  }
  if (route.view === "work") return ROUTE_SEO.work;
  if (route.view === "about") return ROUTE_SEO.about;
  if (route.view === "contact") return ROUTE_SEO.contact;
  if (route.view === "study") {
    if (route.param === "krakow-touristification") return ROUTE_SEO.krakow;
    if (route.param === "petcare") return ROUTE_SEO.petcare;
    const found = state.projects.find(p => p.id === route.param);
    if (found) return { description: found.summary, ogType: "article" };
  }
  return ROUTE_SEO.home;
}

function buildRouteJsonLd(route: RouteMatch, canonicalHref: string, description: string): Record<string, unknown> {
  const personEntity = {
    "@type": "Person",
    "@id": `${SITE_ORIGIN}/#person`,
    name: PORTFOLIO_META.shortName,
    url: `${SITE_ORIGIN}/`,
    image: [`${SITE_ORIGIN}/grzegorz-seweryn.jpg`, `${SITE_ORIGIN}/og-linkedin.png`],
    jobTitle: PORTFOLIO_META.role,
    description: "Junior UX Researcher and Product Designer based in Kraków, Poland, combining empirical mixed-methods social research with end-to-end interface design and design systems.",
    email: `mailto:${PORTFOLIO_META.email}`,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Kraków",
      addressCountry: "PL"
    },
    homeLocation: {
      "@type": "Place",
      name: "Kraków, Poland"
    },
    alumniOf: [
      { "@type": "CollegeOrUniversity", name: "Jagiellonian University" },
      { "@type": "CollegeOrUniversity", name: "WSE im. ks. Józefa Tischnera" }
    ],
    sameAs: [PORTFOLIO_META.linkedin, PORTFOLIO_META.github],
    knowsAbout: [
      "UX Research",
      "Product Design",
      "Mixed-Methods Research",
      "Usability Testing",
      "Accessibility",
      "Design Systems",
      "Information Architecture"
    ]
  };

  const websiteEntity = {
    "@type": "WebSite",
    "@id": `${SITE_ORIGIN}/#website`,
    url: `${SITE_ORIGIN}/`,
    name: "Grzegorz Seweryn — Portfolio",
    description: ROUTE_SEO.home.description,
    inLanguage: "en",
    publisher: { "@id": `${SITE_ORIGIN}/#person` }
  };

  const graph: Record<string, unknown>[] = [websiteEntity, personEntity];

  if (route.view === "home") {
    graph.push({
      "@type": "ProfilePage",
      "@id": `${SITE_ORIGIN}/#profilepage`,
      url: `${SITE_ORIGIN}/`,
      name: document.title,
      isPartOf: { "@id": `${SITE_ORIGIN}/#website` },
      mainEntity: { "@id": `${SITE_ORIGIN}/#person` }
    });
  } else if (route.view === "about") {
    graph.push(
      {
        "@type": "ProfilePage",
        "@id": `${canonicalHref}#webpage`,
        url: canonicalHref,
        name: document.title,
        description,
        isPartOf: { "@id": `${SITE_ORIGIN}/#website` },
        mainEntity: { "@id": `${SITE_ORIGIN}/#person` }
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_ORIGIN}/` },
          { "@type": "ListItem", position: 2, name: "About", item: canonicalHref }
        ]
      }
    );
  } else if (route.view === "work") {
    graph.push(
      {
        "@type": "CollectionPage",
        "@id": `${canonicalHref}#webpage`,
        url: canonicalHref,
        name: document.title,
        description,
        isPartOf: { "@id": `${SITE_ORIGIN}/#website` },
        about: { "@id": `${SITE_ORIGIN}/#person` }
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_ORIGIN}/` },
          { "@type": "ListItem", position: 2, name: "Work", item: canonicalHref }
        ]
      }
    );
  } else if (route.view === "study") {
    const p = state.projects.find(item => item.id === route.param);
    graph.push(
      {
        "@type": "Article",
        "@id": `${canonicalHref}#article`,
        headline: p ? p.title : document.title,
        description,
        url: canonicalHref,
        inLanguage: "en",
        author: { "@id": `${SITE_ORIGIN}/#person` },
        publisher: { "@id": `${SITE_ORIGIN}/#person` },
        mainEntityOfPage: { "@type": "WebPage", "@id": canonicalHref }
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_ORIGIN}/` },
          { "@type": "ListItem", position: 2, name: "Work", item: `${SITE_ORIGIN}/work` },
          { "@type": "ListItem", position: 3, name: p ? p.title : (route.param || "Study"), item: canonicalHref }
        ]
      }
    );
  } else if (route.view === "contact") {
    graph.push(
      {
        "@type": "ContactPage",
        "@id": `${canonicalHref}#webpage`,
        url: canonicalHref,
        name: document.title,
        description,
        isPartOf: { "@id": `${SITE_ORIGIN}/#website` },
        mainEntity: { "@id": `${SITE_ORIGIN}/#person` }
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_ORIGIN}/` },
          { "@type": "ListItem", position: 2, name: "Contact", item: canonicalHref }
        ]
      }
    );
  }

  return { "@context": "https://schema.org", "@graph": graph };
}

function syncHeadMeta(route: RouteMatch): void {
  const isMissingStudy = route.view === "study" && !state.projects.some(p => p.id === route.param);
  const isNotFound = route.view === "404" || isMissingStudy;
  const canonicalHref = SITE_ORIGIN + route.canonicalPath;
  const { description, ogType } = buildRouteDescription(route, isNotFound);

  let linkEl = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (isNotFound) {
    if (linkEl) linkEl.remove();
  } else {
    if (!linkEl) {
      linkEl = document.createElement("link");
      linkEl.rel = "canonical";
      document.head.appendChild(linkEl);
    }
    linkEl.href = canonicalHref;
  }

  const setMeta = (selector: string, content: string) => {
    const el = document.querySelector<HTMLMetaElement>(selector);
    if (el) el.content = content;
  };
  setMeta('meta[name="description"]', description);
  let ogUrlMeta = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
  if (isNotFound) {
    if (ogUrlMeta) ogUrlMeta.remove();
  } else {
    if (!ogUrlMeta) {
      ogUrlMeta = document.createElement("meta");
      ogUrlMeta.setAttribute("property", "og:url");
      document.head.appendChild(ogUrlMeta);
    }
    ogUrlMeta.content = canonicalHref;
  }
  setMeta('meta[property="og:type"]', ogType);
  setMeta('meta[property="og:title"]', document.title);
  setMeta('meta[property="og:description"]', description);
  setMeta('meta[name="twitter:title"]', document.title);
  setMeta('meta[name="twitter:description"]', description);

  let ldEl = document.getElementById("structured-data") as HTMLScriptElement | null;
  if (isNotFound) {
    if (ldEl) ldEl.remove();
  } else {
    if (!ldEl) {
      ldEl = document.createElement("script");
      ldEl.type = "application/ld+json";
      ldEl.id = "structured-data";
      document.head.appendChild(ldEl);
    }
    ldEl.textContent = JSON.stringify(buildRouteJsonLd(route, canonicalHref, description));
  }

  let robotsMeta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
  if (isNotFound) {
    if (!robotsMeta) {
      robotsMeta = document.createElement("meta");
      robotsMeta.name = "robots";
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.content = "noindex";
  } else if (robotsMeta) {
    robotsMeta.remove();
  }
}

function updateActiveNav(route: RouteMatch): void {
  const mapHref: Record<string, string> = {
    home: "/",
    work: "/work",
    study: "/work",
    about: "/about",
    contact: "/contact"
  };
  const target = mapHref[route.view] || "";
  document.querySelectorAll("#header-nav a, #menu-nav a").forEach(a => {
    if (a.getAttribute("href") === target) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
}

let currentRouteKey: string | null = null;

function mountRoute(route: RouteMatch, skipWipe: boolean): void {
  const main = document.getElementById("main")!;
  const doSwap = () => {
    while (state.routeCleanup.length > 0) {
      const fn = state.routeCleanup.pop();
      try { if (fn) fn(); } catch {}
    }
    hideTip();

    if (route.view === "home") renderHome(main);
    else if (route.view === "work") renderProjectsIndex(main);
    else if (route.view === "study") renderProjectDetail(main, route.param || "");
    else if (route.view === "about") renderAbout(main);
    else if (route.view === "contact") renderContact(main);
    else renderNotFound(main);

    syncHeadMeta(route);
    updateActiveNav(route);
    setupObservers();
    window.scrollTo(0, 0);

    if (!skipWipe) {
      const h1 = main.querySelector<HTMLElement>("h1");
      if (h1) h1.focus({ preventScroll: true });
    }
  };

  updateActiveNav(route);
  if (skipWipe) doSwap();
  else playWipe(() => state.motionOn, doSwap);
}

function navigateTo(rawPath: string): void {
  const targetPath = normalizePathname(rawPath);
  const next = parseRoute(targetPath);
  if (normalizePathname(window.location.pathname) !== targetPath) {
    window.history.pushState(null, "", targetPath);
  }
  if (next.key === currentRouteKey) return;
  currentRouteKey = next.key;
  mountRoute(next, false);
}

function init(): void {
  const host = window.location.hostname;
  if (import.meta.env.PROD && host !== "localhost" && host !== "127.0.0.1") {
    injectAnalytics({
      mode: "production",
      framework: "vite",
      scriptSrc: "/_gs/m.js",
      viewEndpoint: "/_gs/v",
      eventEndpoint: "/_gs/e",
      sessionEndpoint: "/_gs/s"
    });
  }

  initChrome();
  initTrail(() => state.motionOn);

  const migratedPath = legacyHashToPath(window.location.hash);
  if (migratedPath) {
    window.history.replaceState(null, "", migratedPath);
  }

  const initial = parseRoute(window.location.pathname);
  currentRouteKey = initial.key;
  mountRoute(initial, true);

  document.addEventListener("click", e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const target = e.target as Element | null;
    const anchor = target ? target.closest("a") : null;
    if (!anchor) return;
    if (anchor.target && anchor.target !== "_self") return;
    if (anchor.hasAttribute("download")) return;
    const rawHref = anchor.getAttribute("href") || "";
    if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) return;
    let url: URL;
    try {
      url = new URL(rawHref, window.location.origin);
    } catch {
      return;
    }
    if (url.origin !== window.location.origin) return;
    if (url.pathname.startsWith("/petcare/") || /\.(html|svg|png|jpg|jpeg|webp|xml|txt|pdf|ico|json|webmanifest)$/i.test(url.pathname)) {
      return;
    }
    e.preventDefault();
    navigateTo(url.pathname);
  });

  window.addEventListener("popstate", () => {
    const next = parseRoute(window.location.pathname);
    if (next.key === currentRouteKey) return;
    currentRouteKey = next.key;
    mountRoute(next, false);
  });

  window.addEventListener("hashchange", () => {
    if (window.location.hash === "#main") return;
    const fromHash = legacyHashToPath(window.location.hash);
    if (fromHash) {
      window.history.replaceState(null, "", fromHash);
      const next = parseRoute(fromHash);
      if (next.key === currentRouteKey) return;
      currentRouteKey = next.key;
      mountRoute(next, false);
    }
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
