import {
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
  TOKENS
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
  : { grid: defaultMonogramGrid(), subtitle: "UX Researcher & Product Designer · Kraków" };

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
      btn.textContent = label;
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
  menuNav.innerHTML = [
    { label: "home", href: "#/" },
    ...NAV_ITEMS,
    { label: "contact", href: "#/contact" }
  ].map(n => `<a class="t-h1" href="${esc(n.href)}">${esc(n.label)}</a>`).join("");

  const footer = document.getElementById("site-footer")!;
  const stairCells = 96;
  let stairRects = "";
  for (let i = 0; i < stairCells; i++) {
    const col = TRACK_COLORS[Math.floor(i / 4) % 4];
    stairRects += `<rect x="${i}" y="0" width="1" height="1" fill="${col}"/>`;
  }
  footer.innerHTML = `
    <div class="grid">
      <div class="col-full">
        ${svgBitmapText(PORTFOLIO_META.name, 8, TOKENS.sodium, { fluid: true, className: "footer-logo-svg", ariaHidden: true })}
      </div>
    </div>
    <div class="grid footer-cols">
      <div class="footer-block">
        <p class="t-micro footer-block-head">location</p>
        <p class="t-small">${esc(PORTFOLIO_META.shortName)}<br>${esc(PORTFOLIO_META.city)}<br><a class="u-anim" href="mailto:${esc(PORTFOLIO_META.email)}">${esc(PORTFOLIO_META.email)}</a><br><a class="u-anim" href="${esc(PORTFOLIO_META.linkedin)}" target="_blank" rel="noopener noreferrer">linkedin ↗</a> · <a class="u-anim" href="${esc(PORTFOLIO_META.github)}" target="_blank" rel="noopener noreferrer">github ↗</a></p>
      </div>
      <div class="footer-block">
        <p class="t-micro footer-block-head">status</p>
        <p class="t-small">${esc(PORTFOLIO_META.availability)}<br>Entry-level &amp; junior UX Research or Product Design<br><a class="u-anim" href="mailto:${esc(PORTFOLIO_META.email)}?subject=${encodeURIComponent("CV Request - Grzegorz Seweryn")}">request cv / resume ↗</a></p>
      </div>
      <div class="footer-block">
        <p class="t-micro footer-block-head">pages</p>
        <ul class="footer-nav-list">
          <li><a class="btn-text t-small u-anim" href="#/">home</a></li>
          ${NAV_ITEMS.map(n => `<li><a class="btn-text t-small u-anim" href="${esc(n.href)}">${esc(n.label)}</a></li>`).join("")}
          <li><a class="btn-text t-small u-anim" href="#/contact">contact</a></li>
        </ul>
      </div>
      <div class="footer-block">
        <p class="t-micro footer-block-head">colophon</p>
        <p class="t-small">${esc(COPY.colophon)}</p>
      </div>
    </div>
    <div class="grid footer-bottom">
      <p class="footer-honesty t-small">${esc(COPY.honesty)}</p>
      <p class="footer-ver t-micro">kraków · 2026</p>
    </div>
    <svg class="footer-staircase" viewBox="0 0 ${stairCells} 1" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true">${stairRects}</svg>
  `;

  document.getElementById("motion-toggle-desktop")!.addEventListener("click", () => setMotionState(!state.motionOn));
  document.getElementById("motion-toggle-mobile")!.addEventListener("click", () => setMotionState(!state.motionOn));
  setMotionState(state.motionOn);

  const menuEl = document.getElementById("menu")!;
  const openBtn = document.getElementById("menu-open-btn")!;
  const closeBtn = document.getElementById("menu-close-btn")!;

  function closeMenu(returnFocus: boolean) {
    menuEl.classList.remove("is-open");
    document.documentElement.classList.remove("menu-open");
    openBtn.setAttribute("aria-expanded", "false");
    if (returnFocus) openBtn.focus();
  }

  function openMenu() {
    playWipe(() => state.motionOn, () => {
      menuEl.classList.add("is-open");
      document.documentElement.classList.add("menu-open");
      openBtn.setAttribute("aria-expanded", "true");
      closeBtn.focus();
    });
  }

  openBtn.addEventListener("click", openMenu);
  closeBtn.addEventListener("click", () => closeMenu(true));
  menuEl.addEventListener("click", e => {
    if ((e.target as Element).closest("a")) closeMenu(false);
  });
  menuEl.addEventListener("keydown", e => {
    if (e.key === "Escape") {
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
          const delay = Math.min(batch, 7) * 40;
          batch++;
          window.setTimeout(() => {
            el.classList.remove("is-pending");
            el.classList.add("is-shown");
          }, delay);
          revealIO!.unobserve(el);
        }
      }
    }, { threshold: 0.12 });
    revealEls.forEach(el => revealIO!.observe(el));
  }
}

// Reusable Project Card Markup
function projectCardMarkup(p: ProjectItem): string {
  const disc = disciplineById(p.discipline);
  return `
    <article class="project-card reveal-block" data-pid="${esc(p.id)}">
      <a class="project-card-link" href="#/work/${esc(p.id)}">
        <div class="project-media-frame">
          <canvas class="project-media-canvas" data-pcanvas="${esc(p.id)}" role="img" aria-label="Preview of ${esc(p.title)}"></canvas>
        </div>
        <div class="project-card-bar" style="background-color:${disc.chipBg};"></div>
        <div class="project-card-meta t-micro">
          <span class="tnum">${esc(p.year)}</span>
          <span aria-hidden="true">·</span>
          <span class="disc-meta"><span class="disc-square" style="background:${disc.chipBg};"></span>${esc(disc.label)}</span>
          <span aria-hidden="true">·</span>
          <span>${esc(p.client.toLowerCase())}</span>
        </div>
        <h3 class="t-lead project-card-title">${esc(p.title)}</h3>
        <p class="t-small project-card-summary">${esc(p.summary)}</p>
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

  main.innerHTML = `
    <section class="hero-sec" id="hero" data-surface="sodium">
      <h1 class="visually-hidden">${esc(COPY.heroH1)}</h1>
      <div class="grid" style="padding-inline:0;">
        <div class="hero-top-address t-lead reveal-text">
          ${COPY.heroAddress.map(l => `<div>${esc(l)}</div>`).join("")}
        </div>
        <div class="hero-top-date t-micro tnum">${esc(COPY.heroDate)}</div>
      </div>

      <figure class="hero-display-wrap">
        <canvas class="hero-canvas" id="hero-canvas" aria-hidden="true"></canvas>
        <div class="grid hero-sub-row" style="padding-inline:0;">
          <figcaption class="hero-caption t-micro" id="hero-cycle-caption">${esc(HERO_CYCLE[0].caption)}</figcaption>
        </div>
      </figure>

      <div class="grid hero-bottom-row" style="padding-inline:0;">
        <div class="hero-split-wrap t-lead reveal-text">
          ${COPY.heroSplit.map(line => {
            const onlyR = !line.left && line.right ? " only-right" : "";
            return `<div class="split-line${onlyR}"><span>${esc(line.left)}</span><span class="frag-right">${esc(line.right)}</span></div>`;
          }).join("")}
        </div>
        <p class="hero-final-wrap t-lead">${esc(COPY.heroFinal)}</p>
      </div>
    </section>

    <section class="sec" id="about" data-surface="sodium">
      <div class="grid">
        <p class="col-1-3 t-micro">perspective</p>
        <h2 class="col-5-12 t-h2 reveal-text">${esc(COPY.aboutLead)}</h2>
      </div>
      <div class="grid about-paras">
        <p class="about-para-1 t-body t-editorial-prose reveal-text">${esc(COPY.aboutP1)}</p>
        <div class="about-para-2">
          <p class="t-body t-editorial-prose reveal-text">${esc(COPY.aboutP2)}</p>
          <div class="about-links-row">
            <a class="btn-text t-micro u-anim" href="#/about">more about my background →</a>
            <a class="btn-text t-micro u-anim" href="#/contact">get in touch →</a>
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
          <p class="t-micro">local time · kraków cet/cest</p>
          <div id="clock-wrap"></div>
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

    <section class="sec" id="featured-work" data-surface="sodium">
      <div class="grid">
        <p class="col-1-3 t-micro">selected studies</p>
        <h2 class="col-5-12 t-h2 reveal-text">${esc(COPY.featuredLead)}</h2>
        <div class="col-full projects-grid" id="home-projects-grid"></div>
        <div class="col-full section-actions-bar">
          <a class="btn-primary t-small" href="#/work"><span>view both studies · ${state.projects.length}</span></a>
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

    <section class="sec" id="poster" data-surface="paper">
      <div class="grid">
        <div class="poster-head-left t-small">
          ${COPY.posterLeftHead.map(l => `<div>${esc(l)}</div>`).join("")}
        </div>
        <h2 class="poster-head-right t-h2">
          ${COPY.posterRightHead.map(l => `<div>${esc(l)}</div>`).join("")}
        </h2>
      </div>
      <div class="grid">
        <figure class="col-full">
          <div class="poster-wall-wrap" id="poster-wall"></div>
          <figcaption class="poster-caption t-micro">click any module to shift palette and weave. procedurally generated in 40 lines of code.</figcaption>
        </figure>
      </div>
    </section>

    <section class="sec" id="availability" data-surface="sodium">
      <div class="grid">
        <p class="col-1-3 t-micro">availability</p>
        <h2 class="col-5-12 t-h2 reveal-text">Looking for my first junior UX role [full-time, internship, or project work].</h2>
        <div class="col-full passes-cta-row">
          <a class="btn-primary t-small" href="#/contact"><span>get in touch</span></a>
          <a class="btn-text t-small u-anim" href="mailto:${esc(PORTFOLIO_META.email)}?subject=${encodeURIComponent("CV Request - Grzegorz Seweryn")}">request cv / resume ↗</a>
        </div>
      </div>
    </section>
  `;

  initHeroCanvas(() => state.motionOn, addCleanup);
  initStatsAndClock();
  initDisciplinePanels();

  const homeGrid = document.getElementById("home-projects-grid")!;
  const featuredList = state.projects.slice(0, 6);
  homeGrid.innerHTML = featuredList.map(projectCardMarkup).join("");
  mountProjectCanvases(homeGrid, featuredList);

  initProcessSection();
  initPosterWall();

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
      <div class="stat-glyph">${svgBitmapText(fmtVal(s.val), 10, TOKENS.sodium, { className: "stat-svg", ariaHidden: true, bold: true })}</div>
      <p class="t-small t-sodium stat-label">${esc(s.label)}</p>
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
      <div class="countdown-row">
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
  const weavePlus = (x: number, y: number, phase: number) => {
    const px = (x + phase) % 6;
    const py = (y + phase) % 6;
    return (px === 1 && py <= 2) || (py === 1 && px <= 2) || (px === 4 && py >= 3) || (py === 4 && px >= 3) ? 1 : 0;
  };
  const weaveCross = (x: number, y: number, phase: number) => {
    const px = (x + phase) % 4;
    const py = (y + phase) % 4;
    return px === 1 || py === 1 ? 1 : 0;
  };
  const weaveTartan = (x: number, y: number, phase: number) => {
    const px = (x + phase) % 4;
    const py = (y + phase) % 4;
    return (px < 2) !== (py < 2) || (px === 1 && py === 1) ? 1 : 0;
  };
  const weaveBasket = (x: number, y: number, phase: number) => {
    const px = (x + phase) % 4;
    const py = (y + phase) % 4;
    const block = ((Math.floor((x + phase) / 4) + Math.floor((y + phase) / 4)) % 2) === 0;
    return block ? (py % 2 === 0 ? 1 : 0) : (px % 2 === 0 ? 1 : 0);
  };

  const PANEL_STYLES: Record<DisciplineId, { colA: string; colB: string; band: string; weave: (x: number, y: number, p: number) => number }> = {
    research: { colA: "#D94E8F", colB: "#1456D1", band: "#D94E8F", weave: weavePlus },
    design: { colA: "#6EE7B7", colB: "#0F8B5F", band: "#6EE7B7", weave: weaveCross }
  };

  grid.innerHTML = DISCIPLINES.map(d => {
    const count = state.projects.filter(p => p.discipline === d.id).length;
    const style = PANEL_STYLES[d.id];
    const unit = count === 1 ? "study" : "studies";
    return `
      <div class="track-fig">
        <button type="button" class="track-panel-btn" data-disc="${esc(d.id)}" style="--track-band:${style.band}" aria-label="${esc(d.label)}: ${count} ${unit}. Filter work.">
          <svg class="track-panel-svg" viewBox="0 0 80 72" shape-rendering="crispEdges" aria-hidden="true"></svg>
          <div class="track-card-body">
            <div>
              <p class="track-card-title">${esc(d.label)}</p>
              <p class="t-small track-card-desc">${esc(d.desc)}</p>
            </div>
            <div class="track-card-foot">
              <span class="t-micro tnum">${count} ${unit}</span>
              <svg class="track-card-arrow" width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path d="M2 12L12 2M12 2H4M12 2V10" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/>
              </svg>
            </div>
          </div>
        </button>
      </div>
    `;
  }).join("");

  const controllers: (() => void)[] = [];
  DISCIPLINES.forEach(d => {
    const btn = grid.querySelector<HTMLButtonElement>(`.track-panel-btn[data-disc="${d.id}"]`)!;
    const svg = btn.querySelector(".track-panel-svg")!;
    const panel = PANEL_STYLES[d.id];
    const cell = 4;
    const cols = 20;
    const rows = 18;
    let busy = false;
    let animTimer = 0;

    function drawGrid(phase: number) {
      let out = `<rect x="0" y="0" width="${cols * cell}" height="${rows * cell}" fill="${panel.colA}"/>`;
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          if (panel.weave(x, y, phase) === 1) {
            out += `<rect x="${x * cell}" y="${y * cell}" width="${cell}" height="${cell}" fill="${panel.colB}"/>`;
          }
        }
      }
      svg.innerHTML = out;
    }

    drawGrid(0);

    function play() {
      if (!state.motionOn || busy) return;
      busy = true;
      let step = 0;
      animTimer = window.setInterval(() => {
        step++;
        drawGrid(step % 6);
        if (step >= 6) {
          window.clearInterval(animTimer);
          drawGrid(0);
          busy = false;
        }
      }, 90);
    }

    btn.addEventListener("mouseenter", play);
    btn.addEventListener("focus", play);
    btn.addEventListener("click", () => {
      state.projectsFilter.disciplines = [d.id];
      window.location.hash = "#/work";
    });

    const io = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          io.disconnect();
          play();
        }
      }
    }, { threshold: 0.4 });
    io.observe(btn);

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
  }, 5500);
  addCleanup(() => window.clearInterval(idleTimer));
}

function initProcessSection(): void {
  const wrap = document.getElementById("process-cols")!;
  wrap.innerHTML = PROCESS_STAGES.map(stage => `
    <div class="day-col">
      ${svgBitmapText(stage.num, 8, TOKENS.ink, { className: "day-num-svg", ariaHidden: true, bold: true })}
      <h3 class="t-lead">${esc(stage.title)}</h3>
      <p class="t-micro day-doors">${esc(stage.duration)} · ${esc(stage.subtitle)}</p>
      <div class="day-session-list">
        ${stage.items.map(it => {
          const disc = disciplineById(it.discipline);
          return `
            <a class="day-session-row" href="#/work/${esc(it.projectId)}" data-disc="${esc(it.discipline)}">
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

function initPosterWall(): void {
  const wall = document.getElementById("poster-wall")!;
  const CHIPS_LEFT = {
    tl: [
      { text: "grzegorz seweryn · portfolio", indent: 0 },
      { text: "ux research · product design", indent: 1 },
      { text: "evidence over personal preference", indent: 0 },
      { text: "with methodology and limits included", indent: 2 }
    ],
    mr: [
      { text: "petcare · warm editorial", indent: 1 },
      { text: "14 screens · light & dark", indent: 0 },
      { text: "interactive prototype · figma", indent: 2 }
    ],
    bl: [
      { text: "kraków, poland / remote", indent: 1 },
      { text: "ba graphic design & ux · ma sociology", indent: 0 },
      { text: "wcag 2.2 aa · ibm carbon tokens", indent: 2 }
    ]
  };

  const CHIPS_RIGHT = {
    tl: [
      { text: "kraków touristification thesis", indent: 0 },
      { text: "446 verified survey responses", indent: 1 },
      { text: "10 in-depth interviews (45–70 min)", indent: 0 },
      { text: "88.1% agree tourism raises rents", indent: 2 },
      { text: "jagiellonian university · 2026", indent: 1 }
    ],
    mr: [
      { text: "petcare · shared care record", indent: 1 },
      { text: "4 discovery idis · 5 usability tests", indent: 0 },
      { text: "explicit uncertainty & recovery", indent: 2 }
    ],
    bl: [
      { text: "warm editorial design system", indent: 1 },
      { text: "instrument serif & plus jakarta sans", indent: 0 },
      { text: "light-first onboarding & dark mode", indent: 2 }
    ]
  };

  const chipsHTML = (data: typeof CHIPS_LEFT) => `
    <div class="poster-chips-layer" aria-hidden="true">
      <div class="chip-group chip-group-tl">
        ${data.tl.map(c => `<span class="poster-chip-line t-small chip-indent-${c.indent}">${esc(c.text)}</span>`).join("")}
      </div>
      <div class="chip-group chip-group-mr">
        ${data.mr.map(c => `<span class="poster-chip-line t-small chip-rindent-${c.indent}">${esc(c.text)}</span>`).join("")}
      </div>
      <div class="chip-group chip-group-bl">
        ${data.bl.map(c => `<span class="poster-chip-line t-small chip-indent-${c.indent}">${esc(c.text)}</span>`).join("")}
      </div>
    </div>
  `;

  wall.innerHTML = `
    <div class="poster-stack poster-stack-left" id="poster-left">
      <button type="button" class="poster-mod" id="mod-m1" aria-label="Change palette: plus weave"></button>
      <button type="button" class="poster-mod" id="mod-m3" aria-label="Change palette: basket weave"></button>
      <button type="button" class="poster-mod" id="mod-m4" aria-label="Change palette: tartan weave"></button>
      ${chipsHTML(CHIPS_LEFT)}
    </div>
    <div class="poster-stack poster-stack-right" id="poster-right">
      <button type="button" class="poster-mod" id="mod-m6" aria-label="Change palette: top tartan weave"></button>
      <button type="button" class="poster-mod" id="mod-m2" aria-label="Change palette: cross weave"></button>
      <button type="button" class="poster-mod" id="mod-m5" aria-label="Change palette: side basket weave"></button>
      ${chipsHTML(CHIPS_RIGHT)}
    </div>
  `;

  const syncU = () => {
    const left = document.getElementById("poster-left");
    if (left) wall.style.setProperty("--poster-u", `${Math.round(left.getBoundingClientRect().width / 8)}px`);
  };
  syncU();
  window.addEventListener("resize", syncU, { passive: true });
  addCleanup(() => window.removeEventListener("resize", syncU));

  const PALETTES = [
    ["#F3ACF0", "#FF5A36"],
    ["#2370E8", "#18B47E"],
    ["#F5B700", "#FF5A36"],
    ["#F3ACF0", "#2370E8"],
    ["#18B47E", "#F5B700"],
    ["#A98BF7", "#FF5A36"]
  ];

  const weaveCross = (x: number, y: number, p: number) => ((x + p) % 4 === 1 || (y + p) % 4 === 1 ? 1 : 0);
  const weavePlus = (x: number, y: number, p: number) => {
    const px = (x + p) % 6;
    const py = (y + p) % 6;
    return (px === 1 && py <= 2) || (py === 1 && px <= 2) || (px === 4 && py >= 3) || (py === 4 && px >= 3) ? 1 : 0;
  };
  const weaveTartan = (x: number, y: number, p: number) => {
    const px = (x + p) % 4;
    const py = (y + p) % 4;
    return (px < 2) !== (py < 2) || (px === 1 && py === 1) ? 1 : 0;
  };
  const weaveBasket = (x: number, y: number, p: number) => {
    const px = (x + p) % 4;
    const py = (y + p) % 4;
    const block = ((Math.floor((x + p) / 4) + Math.floor((y + p) / 4)) % 2) === 0;
    return block ? (py % 2 === 0 ? 1 : 0) : (px % 2 === 0 ? 1 : 0);
  };

  const MODULES = [
    { id: "mod-m1", cols: 20, rows: 25, paletteIdx: 0, weave: weavePlus, solidMask: (_x: number, y: number) => (y < 7 ? 0 : -1) },
    { id: "mod-m2", cols: 20, rows: 25, paletteIdx: 1, weave: weaveCross, solidMask: (x: number) => (x >= 13 ? 1 : -1) },
    { id: "mod-m3", cols: 20, rows: 20, paletteIdx: 2, weave: weaveBasket, solidMask: (_x: number, y: number) => (y >= 13 ? 0 : -1) },
    { id: "mod-m4", cols: 20, rows: 20, paletteIdx: 3, weave: weaveTartan, solidMask: (_x: number, y: number) => (y >= 16 ? 1 : -1) },
    { id: "mod-m5", cols: 20, rows: 20, paletteIdx: 4, weave: weaveBasket, solidMask: (x: number) => (x < 4 ? 0 : -1) },
    { id: "mod-m6", cols: 20, rows: 20, paletteIdx: 5, weave: weaveTartan, solidMask: (_x: number, y: number) => (y < 4 ? 0 : -1) }
  ];

  MODULES.forEach(mod => {
    const btn = document.getElementById(mod.id);
    if (!btn) return;
    const cell = 4;
    const w = mod.cols * cell;
    const h = mod.rows * cell;
    let palIdx = mod.paletteIdx;
    let phase = 0;
    let timer = 0;

    const draw = () => {
      const [colA, colB] = PALETTES[palIdx];
      let rects = `<rect x="0" y="0" width="${w}" height="${h}" fill="${colA}"/>`;
      for (let y = 0; y < mod.rows; y++) {
        for (let x = 0; x < mod.cols; x++) {
          const mask = mod.solidMask(x, y);
          const tone = mask !== -1 ? mask : mod.weave(x, y, phase);
          if (tone === 1) rects += `<rect x="${x * cell}" y="${y * cell}" width="${cell}" height="${cell}" fill="${colB}"/>`;
        }
      }
      btn.innerHTML = `<svg viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
    };

    draw();

    btn.addEventListener("click", () => {
      palIdx = (palIdx + 1) % PALETTES.length;
      if (!state.motionOn) {
        phase = (phase + 1) % 6;
        draw();
        return;
      }
      window.clearInterval(timer);
      let steps = 0;
      draw();
      timer = window.setInterval(() => {
        phase = (phase + 1) % 6;
        draw();
        steps++;
        if (steps >= 4) window.clearInterval(timer);
      }, 70);
    });

    btn.addEventListener("mouseenter", () => {
      if (!state.motionOn) return;
      window.clearInterval(timer);
      let steps = 0;
      timer = window.setInterval(() => {
        phase = (phase + 1) % 6;
        draw();
        steps++;
        if (steps >= 3) window.clearInterval(timer);
      }, 85);
    });

    addCleanup(() => window.clearInterval(timer));
  });
}

// ROUTE 2: WORK (#/work)
function renderProjectsIndex(main: HTMLElement): void {
  document.title = "work" + COPY.siteTitleSuffix;
  main.innerHTML = `
    <section class="sub-sec" data-surface="sodium">
      <div class="grid">
        <p class="col-1-3 t-micro">work</p>
        <div class="col-5-12">
          <h1 class="t-h1" tabindex="-1">Case studies &amp; research.</h1>
          <p class="t-body" style="margin-top:16px;">Research and design, with methodology and limits included. Hover any preview for a stepped pixel pulse, or open a study to inspect full findings and prototypes.</p>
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
      state.projectsFilter.disciplines.length === 0 || state.projectsFilter.disciplines.includes(p.discipline)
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
          <ul class="t-small t-editorial-prose" style="margin-top:4px;display:grid;gap:4px;">
            ${per.goals.map(g => `<li>· ${esc(g)}</li>`).join("")}
          </ul>
        </div>
        <div>
          <p class="t-micro">frustrations</p>
          <ul class="t-small t-editorial-prose" style="margin-top:4px;display:grid;gap:4px;">
            ${per.frustrations.map(f => `<li>· ${esc(f)}</li>`).join("")}
          </ul>
        </div>
        <blockquote style="margin:0;margin-top:auto;padding-top:10px;border-top:1px solid var(--ink);" class="t-micro t-editorial-prose">${esc(per.quote)}</blockquote>
      </article>
    `;
  }).join("");
}

function appendTabPager(
  panel: HTMLElement,
  tabOrder: string[],
  tabLabels: Record<string, string>,
  activeTab: string,
  scrollTargetId: string,
  onJump: (nextId: string) => void
): void {
  const curIdx = tabOrder.indexOf(activeTab);
  const prevTab = tabOrder[(curIdx - 1 + tabOrder.length) % tabOrder.length];
  const nextTab = tabOrder[(curIdx + 1) % tabOrder.length];
  const navRow = document.createElement("div");
  navRow.style.cssText = "margin-top:28px;padding-top:16px;border-top:1px solid var(--ink);display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;";
  navRow.innerHTML = `
    <button type="button" class="chip-toggle t-micro" data-jump="${prevTab}">← ${esc(tabLabels[prevTab])}</button>
    <button type="button" class="chip-toggle t-micro" data-jump="${nextTab}">${esc(tabLabels[nextTab])} →</button>
  `;
  navRow.querySelectorAll<HTMLButtonElement>("[data-jump]").forEach(b => {
    b.addEventListener("click", () => {
      onJump(b.dataset.jump!);
      document.getElementById(scrollTargetId)?.scrollIntoView({ behavior: state.motionOn ? "smooth" : "auto", block: "nearest" });
    });
  });
  panel.appendChild(navRow);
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

  document.title = p.title + COPY.siteTitleSuffix;
  main.innerHTML = `
    <section class="sub-sec" data-surface="paper">
      <div class="grid">
        <div class="col-1-6">
          <figure>
            <canvas class="detail-canvas" id="detail-media" role="img" aria-label="Preview of ${esc(p.title)}"></canvas>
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
          <p class="t-small" style="margin-top:14px;">
            ${esc(p.client)} · <span class="tnum">${esc(p.year)}</span> ·
            <span class="disc-meta"><span class="disc-square" style="background:${disc.chipBg};"></span>${esc(disc.label)}</span>
          </p>
          <p class="t-micro" style="margin-top:8px;">role: ${esc(p.role.toLowerCase())} · tools: ${esc(p.tools.toLowerCase())}</p>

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
              </div>
            ` : ""}
          </div>

          <div style="margin-top:28px;display:flex;flex-wrap:wrap;gap:16px;align-items:center;">
            ${p.url ? `<a class="btn-primary t-small" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer"><span>open prototype ↗</span></a>` : ""}
            ${p.secondaryUrl ? `<a class="btn-text t-small u-anim" href="${esc(p.secondaryUrl)}" target="_blank" rel="noopener noreferrer">${esc(p.secondaryLabel || "research board ↗")}</a>` : ""}
            <a class="btn-text t-small u-anim" href="#/contact">discuss this study</a>
          </div>

          <div class="speaker-prev-next">
            <a class="btn-text t-small u-anim" href="#/work/${esc(prevP.id)}">← prev · ${esc(prevP.title.toLowerCase())}</a>
            <a class="btn-text t-small u-anim" href="#/work/${esc(nextP.id)}">next · ${esc(nextP.title.toLowerCase())} →</a>
          </div>
        </div>
      </div>

      ${p.id === "krakow-touristification" ? `
        <div class="grid" style="margin-top:64px;border-top:2px solid var(--ink);padding-top:40px;">
          <p class="col-1-3 t-micro">ux personas &amp; synthesis</p>
          <div class="col-5-12">
            <h2 class="t-h2">Resident archetypes &amp; UX opportunities.</h2>
            <p class="t-body t-editorial-prose" style="margin-top:12px;">synthesized directly from k-means clusters [n = 446] and 10 in-depth interviews. translating sociological patterns into concrete civic and product opportunities.</p>
          </div>

          <div class="col-full" style="margin-top:24px;border:2px solid var(--ink);padding:20px;background:var(--paper);">
            <p class="t-micro">key takeaway [for product &amp; research teams]</p>
            <p class="t-lead t-editorial-prose" style="margin-top:8px;">residents agree most on housing and price pressure [88.1% rents, uniform across districts], while noise and cultural displacement follow a clear spatial gradient. property ownership, not length of residence, anchors residents from leaving.</p>
          </div>

          <div class="col-full persona-grid" style="margin-top:20px;">
            ${renderPersonaGridHtml(KRAKOW_THESIS_DATA.personas)}
          </div>

          <div class="col-full" style="margin-top:28px;">
            <p class="t-micro">from empirical findings to ux &amp; service opportunities [hmw synthesis]</p>
            <table class="data-table responsive-table" style="margin-top:12px;">
              <thead>
                <tr>
                  <th class="t-micro">empirical finding</th>
                  <th class="t-micro">how might we</th>
                  <th class="t-micro">service / product direction</th>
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

          <div class="col-full" id="thesis-tabs" style="margin-top:28px;display:flex;flex-wrap:wrap;gap:10px;">
            <button type="button" class="chip-toggle t-small" data-tab="quant" aria-pressed="true">01 · survey &amp; registers</button>
            <button type="button" class="chip-toggle t-small" data-tab="models" aria-pressed="false">02 · models &amp; typology</button>
            <button type="button" class="chip-toggle t-small" data-tab="qual" aria-pressed="false">03 · qualitative matrix</button>
            <button type="button" class="chip-toggle t-small" data-tab="joint" aria-pressed="false">04 · joint display &amp; instruments</button>
          </div>

          <div class="col-full" id="thesis-dossier-panel" style="margin-top:24px;"></div>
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

          <div class="col-full" style="margin-top:32px;">
            <div class="ds-spec-wrap" id="petcare-ds-board">
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;border-bottom:2px solid var(--ink);padding-bottom:14px;">
                <div>
                  <span class="t-micro">warm editorial system · token &amp; type spec [portfolio view]</span>
                  <h3 class="t-h2" style="margin-top:4px;">PetCare Design System Architecture</h3>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
                  <button type="button" class="chip-toggle t-micro" id="ds-light-btn" aria-pressed="true">light polarity</button>
                  <button type="button" class="chip-toggle t-micro" id="ds-dark-btn" aria-pressed="false">dark polarity</button>
                  <a class="btn-primary btn-sm t-micro" href="./petcare/design-system.html" target="_blank" rel="noopener noreferrer"><span>open app showcase ↗</span></a>
                </div>
              </div>

              <div id="petcare-ds-swatches" class="ds-spec-grid"></div>

              <div style="margin-top:18px;display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;">
                <div style="border:1.5px solid var(--ink);padding:14px;background:var(--paper);">
                  <p class="t-micro">typography pairing</p>
                  <p class="t-small fw-600" style="margin-top:8px;">Instrument Serif [display headings] + Plus Jakarta Sans [UI &amp; state body]</p>
                  <p class="t-micro t-editorial-prose" style="margin-top:6px;">editorial hierarchy calms multi-caregiver tension while strict monochrome labels avoid colour alarmism.</p>
                </div>

                <div style="border:1.5px solid var(--ink);padding:14px;background:var(--sodium);">
                  <p class="t-micro">accessibility &amp; contrast verification</p>
                  <ul class="t-micro t-editorial-prose" style="margin-top:8px;display:grid;gap:4px;">
                    ${PETCARE_CASE_DATA.designSystem.accessibilityChecks.map(ac => `<li><strong>${esc(ac.metric)}</strong> · ${esc(ac.detail)}</li>`).join("")}
                  </ul>
                </div>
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

          <div class="col-full" id="petcare-tabs" style="margin-top:28px;display:flex;flex-wrap:wrap;gap:10px;">
            <button type="button" class="chip-toggle t-small" data-ptab="discovery" aria-pressed="true">01 · discovery [4 idis]</button>
            <button type="button" class="chip-toggle t-small" data-ptab="usability" aria-pressed="false">02 · usability tests [n = 5]</button>
            <button type="button" class="chip-toggle t-small" data-ptab="ia" aria-pressed="false">03 · information architecture &amp; states</button>
            <button type="button" class="chip-toggle t-small" data-ptab="features" aria-pressed="false">04 · key features &amp; prototype</button>
          </div>

          <div class="col-full" id="petcare-dossier-panel" style="margin-top:24px;"></div>
        </div>
      ` : ""}

      <dialog class="raster-dialog lightbox-dialog" id="project-lightbox" aria-label="Zoomed project image">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <span class="t-small fw-600" id="lightbox-caption">${esc(p.title)} · ${esc(p.client)} (${esc(p.year)})</span>
          <button type="button" class="chip-toggle t-micro" id="close-lightbox-btn">close · esc</button>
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
      if (p.image) openLightbox(p.image, `${p.title} · ${p.client} (${p.year})`);
    });
    document.getElementById("close-lightbox-btn")!.addEventListener("click", () => lbDialog.close());
    lbDialog.addEventListener("click", e => {
      if (e.target === lbDialog) lbDialog.close();
    });
  }

  if (p.id === "krakow-touristification") {
    let activeTab = "quant";
    let modelView: "ols" | "logit" = "ols";
    let themeOrigin: "all" | "deductive" | "inductive" = "all";
    const panel = document.getElementById("thesis-dossier-panel")!;
    const tabBtns = Array.from(document.querySelectorAll<HTMLButtonElement>("#thesis-tabs [data-tab]"));

    function renderDossier() {
      tabBtns.forEach(b => b.setAttribute("aria-pressed", b.dataset.tab === activeTab ? "true" : "false"));

      if (activeTab === "quant") {
        panel.innerHTML = `
          <div style="display:grid;gap:36px;">
            <div>
              <p class="t-micro">table 4.3 · cost block c (n = 436–444 · 1–5 likert scale)</p>
              <table class="data-table responsive-table" style="margin-top:12px;">
                <thead>
                  <tr>
                    <th class="t-micro">code</th>
                    <th class="t-micro">statement</th>
                    <th class="t-micro">mean</th>
                    <th class="t-micro">agree %</th>
                    <th class="t-micro">consensus bar</th>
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
              <p class="t-micro">table 4.7 · two registers: city-wide consensus vs graded district effects (kruskal-wallis)</p>
              <table class="data-table responsive-table" style="margin-top:12px;">
                <thead>
                  <tr>
                    <th class="t-micro">item</th>
                    <th class="t-micro">register</th>
                    <th class="t-micro">old town</th>
                    <th class="t-micro">kazimierz</th>
                    <th class="t-micro">podgórze</th>
                    <th class="t-micro">district gradient (1–5)</th>
                    <th class="t-micro">ε² / p</th>
                  </tr>
                </thead>
                <tbody>
                  ${KRAKOW_THESIS_DATA.registers.map(r => `
                    <tr>
                      <td data-label="item" class="t-small"><strong>${esc(r.code)}</strong> · ${esc(r.label)}</td>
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
                      <td data-label="ε² / p" class="t-micro tnum">ε²=${r.epsilonSq.toFixed(3)} · p=${r.p < 0.002 ? "&lt;0.001" : r.p.toFixed(3)}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>
        `;
      } else if (activeTab === "models") {
        const rows = modelView === "ols" ? KRAKOW_THESIS_DATA.olsTerms : KRAKOW_THESIS_DATA.logitTerms;
        panel.innerHTML = `
          <div style="display:grid;gap:32px;">
            <div>
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
                <p class="t-micro">${modelView === "ols" ? "table 4.8 · ols attitude model (n = 428, r² = 0.801)" : "table 4.9 · logit move-out intention (n = 430, 68 events, pseudo-r² = 0.275)"}</p>
                <div style="display:flex;gap:8px;">
                  <button type="button" class="chip-toggle t-micro" data-model="ols" aria-pressed="${modelView === "ols" ? "true" : "false"}">ols attitude (β)</button>
                  <button type="button" class="chip-toggle t-micro" data-model="logit" aria-pressed="${modelView === "logit" ? "true" : "false"}">logit move-out (or)</button>
                </div>
              </div>
              <table class="data-table responsive-table" style="margin-top:12px;">
                <thead>
                  <tr>
                    <th class="t-micro">predictor</th>
                    <th class="t-micro">${modelView === "ols" ? "std β" : "odds ratio"}</th>
                    <th class="t-micro">95% ci</th>
                    <th class="t-micro">p-value</th>
                    <th class="t-micro">status</th>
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
            </div>

            <div>
              <p class="t-micro">table 4.10 · k-means typology poles (k = 2 · cost/benefit correlation r = -0.73)</p>
              <div style="margin-top:12px;display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;">
                ${KRAKOW_THESIS_DATA.clusters.map((c, ci) => `
                  <div style="border:2px solid var(--ink);padding:20px;background:${ci === 0 ? "var(--pink)" : "var(--sodium)"};color:#0A0A0A;">
                    <p class="t-micro">cluster 0${ci + 1}</p>
                    <h3 class="t-h2" style="margin-top:6px;">${esc(c.name)} · ${c.sharePct}%</h3>
                    <p class="t-small tnum" style="margin-top:10px;">n = ${c.n} · mean costs ${c.costs.toFixed(2)} · mean benefits ${c.benefits.toFixed(2)}</p>
                    <p class="t-small fw-600 tnum" style="margin-top:6px;">considering leaving: ${c.consideringMovePct}%</p>
                  </div>
                `).join("")}
              </div>
            </div>
          </div>
        `;
        panel.querySelectorAll<HTMLButtonElement>("[data-model]").forEach(btn => {
          btn.addEventListener("click", () => {
            modelView = btn.dataset.model as "ols" | "logit";
            renderDossier();
          });
        });
      } else if (activeTab === "qual") {
        const filteredThemes = KRAKOW_THESIS_DATA.themes.filter(t => themeOrigin === "all" || t.origin === themeOrigin);
        const intColor = (v: number) => v === 2 ? "#0A0A0A" : v === 1 ? "var(--blue)" : "var(--paper)";
        panel.innerHTML = `
          <div style="display:grid;gap:36px;">
            <div>
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
                <p class="t-micro">chapter v · coding matrix (10 interviews × 11 themes)</p>
                <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                  <button type="button" class="chip-toggle t-micro" data-origin="all" aria-pressed="${themeOrigin === "all" ? "true" : "false"}">all (11)</button>
                  <button type="button" class="chip-toggle t-micro" data-origin="deductive" aria-pressed="${themeOrigin === "deductive" ? "true" : "false"}">deductive (7)</button>
                  <button type="button" class="chip-toggle t-micro" data-origin="inductive" aria-pressed="${themeOrigin === "inductive" ? "true" : "false"}">inductive (4)</button>
                </div>
              </div>
              <div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:16px;align-items:center;" class="t-micro">
                <span style="display:inline-flex;align-items:center;gap:6px;"><span style="width:12px;height:12px;border:1.5px solid var(--ink);background:var(--paper);display:inline-block;"></span>0 = absent</span>
                <span style="display:inline-flex;align-items:center;gap:6px;"><span style="width:12px;height:12px;border:1.5px solid var(--ink);background:var(--blue);display:inline-block;"></span>1 = present</span>
                <span style="display:inline-flex;align-items:center;gap:6px;"><span style="width:12px;height:12px;border:1.5px solid var(--ink);background:var(--ink);display:inline-block;"></span>2 = central</span>
              </div>
              <div style="overflow-x:auto;margin-top:12px;">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th class="t-micro">theme</th>
                      <th class="t-micro">origin</th>
                      ${KRAKOW_THESIS_DATA.respondents.map(r => `<th class="t-micro" title="${esc(r.district)} [${esc(r.note)}]">${esc(r.name)}</th>`).join("")}
                    </tr>
                  </thead>
                  <tbody>
                    ${filteredThemes.map(t => `
                      <tr>
                        <td class="t-small"><strong>${esc(t.code)}</strong> · ${esc(t.label)}</td>
                        <td class="t-micro">${esc(t.origin)}</td>
                        ${t.intensity.map(v => `<td style="text-align:center;"><span title="${v === 2 ? "central" : v === 1 ? "present" : "absent"}" style="display:inline-block;width:16px;height:16px;border:1.5px solid var(--ink);background:${intColor(v)};"></span></td>`).join("")}
                      </tr>
                    `).join("")}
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
        panel.querySelectorAll<HTMLButtonElement>("[data-origin]").forEach(btn => {
          btn.addEventListener("click", () => {
            themeOrigin = btn.dataset.origin as "all" | "deductive" | "inductive";
            renderDossier();
          });
        });
      } else {
        panel.innerHTML = `
          <div style="display:grid;gap:36px;">
            <div>
              <p class="t-micro">table 6.1 · convergent joint display (survey n = 446 + 10 interviews)</p>
              <table class="data-table responsive-table" style="margin-top:12px;">
                <thead>
                  <tr>
                    <th class="t-micro">dimension</th>
                    <th class="t-micro">quantitative</th>
                    <th class="t-micro">qualitative</th>
                    <th class="t-micro">status</th>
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

            <div>
              <p class="t-micro">research instruments (click any figure to zoom)</p>
              <div style="margin-top:12px;display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;">
                ${KRAKOW_THESIS_DATA.instruments.map(inst => `
                  <figure style="border:2px solid var(--ink);padding:14px;background:var(--paper);">
                    <button type="button" class="inst-zoom-btn" data-src="${esc(inst.src)}" data-cap="${esc(inst.title)}" style="display:block;width:100%;padding:0;border:none;background:none;cursor:pointer;">
                      <img src="${esc(inst.src)}" alt="${esc(inst.title)}" style="width:100%;height:auto;display:block;border:1px solid var(--ink);">
                    </button>
                    <figcaption style="margin-top:10px;">
                      <p class="t-small fw-600">${esc(inst.title)}</p>
                      <p class="t-micro" style="margin-top:4px;">${esc(inst.caption)}</p>
                    </figcaption>
                  </figure>
                `).join("")}
              </div>
            </div>
          </div>
        `;
        panel.querySelectorAll<HTMLButtonElement>(".inst-zoom-btn").forEach(btn => {
          btn.addEventListener("click", () => {
            openLightbox(btn.dataset.src!, btn.dataset.cap!);
          });
        });
      }

      const tabOrder = ["quant", "models", "qual", "joint"];
      const tabLabels: Record<string, string> = {
        quant: "01 · survey & registers",
        models: "02 · models & typology",
        qual: "03 · qualitative matrix",
        joint: "04 · joint display"
      };
      appendTabPager(panel, tabOrder, tabLabels, activeTab, "thesis-tabs", nextId => {
        activeTab = nextId;
        renderDossier();
      });
    }

    tabBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        activeTab = btn.dataset.tab!;
        renderDossier();
      });
    });

    renderDossier();
  }

  if (p.id === "petcare") {
    const dsBoard = document.getElementById("petcare-ds-board");
    const dsSwatches = document.getElementById("petcare-ds-swatches");
    const dsLightBtn = document.getElementById("ds-light-btn");
    const dsDarkBtn = document.getElementById("ds-dark-btn");

    function renderDsSwatches(theme: "light" | "dark") {
      if (!dsBoard || !dsSwatches) return;
      dsLightBtn?.setAttribute("aria-pressed", theme === "light" ? "true" : "false");
      dsDarkBtn?.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
      const list = theme === "light" ? PETCARE_CASE_DATA.designSystem.lightTokens : PETCARE_CASE_DATA.designSystem.darkTokens;
      dsSwatches.innerHTML = list.map(t => `
        <div class="ds-swatch-card">
          <div class="ds-swatch-chip" style="background:${t.hex};"></div>
          <p class="t-micro fw-600">${esc(t.label)}</p>
          <p class="t-micro tnum" style="opacity:0.78;">${esc(t.token)} · ${esc(t.hex)}</p>
        </div>
      `).join("");
    }

    dsLightBtn?.addEventListener("click", () => renderDsSwatches("light"));
    dsDarkBtn?.addEventListener("click", () => renderDsSwatches("dark"));
    renderDsSwatches("light");

    let activePtab = "discovery";
    const pPanel = document.getElementById("petcare-dossier-panel")!;
    const pTabBtns = Array.from(document.querySelectorAll<HTMLButtonElement>("#petcare-tabs [data-ptab]"));

    function renderPetcareDossier() {
      pTabBtns.forEach(b => b.setAttribute("aria-pressed", b.dataset.ptab === activePtab ? "true" : "false"));

      if (activePtab === "discovery") {
        pPanel.innerHTML = `
          <div style="display:grid;gap:36px;">
            <div>
              <p class="t-micro">discovery cohort [4 anonymized caregiver interviews · volunteer sample]</p>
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
              <p class="t-micro">evidence chain [research-audit.md · E01–E08 verbatim trace to product decisions]</p>
              <table class="data-table responsive-table" style="margin-top:12px;">
                <thead>
                  <tr>
                    <th class="t-micro">id / participant</th>
                    <th class="t-micro">verbatim statement</th>
                    <th class="t-micro">interpretation</th>
                    <th class="t-micro">product decision</th>
                  </tr>
                </thead>
                <tbody>
                  ${PETCARE_CASE_DATA.evidenceChain.map(e => `
                    <tr>
                      <td data-label="id" class="t-small fw-600">${esc(e.id)} · ${esc(e.source)}</td>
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
        pPanel.innerHTML = `
          <div style="display:grid;gap:36px;">
            <div>
              <p class="t-micro">round 1 think-aloud cohort [n = 5 participants · tasks T01–T06, T08 · 26/35 unassisted]</p>
              <table class="data-table responsive-table" style="margin-top:12px;">
                <thead>
                  <tr>
                    <th class="t-micro">id</th>
                    <th class="t-micro">caregiver profile</th>
                    <th class="t-micro">pet &amp; context</th>
                    <th class="t-micro">digital fluency</th>
                    <th class="t-micro">session note</th>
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
              <p class="t-micro">test task protocol [T01–T08 · validation.md]</p>
              <table class="data-table responsive-table" style="margin-top:12px;">
                <thead>
                  <tr>
                    <th class="t-micro">task</th>
                    <th class="t-micro">initial state</th>
                    <th class="t-micro">success condition</th>
                  </tr>
                </thead>
                <tbody>
                  ${PETCARE_CASE_DATA.testTasks.map(tk => `
                    <tr>
                      <td data-label="task" class="t-small fw-600 tnum">${esc(tk.id)}</td>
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
              <p class="t-micro">usability defect ledger &amp; visual v3 resolution [U-01..U-06]</p>
              <table class="data-table responsive-table" style="margin-top:12px;">
                <thead>
                  <tr>
                    <th class="t-micro">id</th>
                    <th class="t-micro">severity</th>
                    <th class="t-micro">task</th>
                    <th class="t-micro">session observation</th>
                    <th class="t-micro">visual v3 fix</th>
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
        pPanel.innerHTML = `
          <div style="display:grid;gap:36px;">
            <div>
              <p class="t-micro">information architecture sitemap [4 product branches · onboarding, daily hub, record, sharing]</p>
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
              <ul class="t-small t-editorial-prose" style="margin-top:8px;display:grid;gap:6px;">
                ${PETCARE_CASE_DATA.reversibleDecisions.map(rd => `<li>· ${esc(rd)}</li>`).join("")}
              </ul>
            </div>

            <div>
              <p class="t-micro">8-dimension explicit state vocabulary [no implicit inferences]</p>
              <table class="data-table responsive-table" style="margin-top:12px;">
                <thead>
                  <tr>
                    <th class="t-micro">dimension</th>
                    <th class="t-micro">ui label</th>
                    <th class="t-micro">semantic rule</th>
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
        pPanel.innerHTML = `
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
                <a class="btn-primary t-small" href="./petcare/prototype.html" target="_blank" rel="noopener noreferrer"><span>open prototype ↗</span></a>
                <a class="chip-toggle t-micro" href="./petcare/design-system.html" target="_blank" rel="noopener noreferrer">design system board ↗</a>
                <a class="chip-toggle t-micro" href="${esc(p.secondaryUrl || "#")}" target="_blank" rel="noopener noreferrer">figma visual v3 ↗</a>
              </div>
            </div>
          </div>
        `;
      }

      const pOrder = ["discovery", "usability", "ia", "features"];
      const pLabels: Record<string, string> = {
        discovery: "01 · discovery [4 idis]",
        usability: "02 · usability tests [n = 5]",
        ia: "03 · architecture & states",
        features: "04 · key features & prototype"
      };
      appendTabPager(pPanel, pOrder, pLabels, activePtab, "petcare-tabs", nextId => {
        activePtab = nextId;
        renderPetcareDossier();
      });
    }

    pTabBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        activePtab = btn.dataset.ptab!;
        renderPetcareDossier();
      });
    });

    renderPetcareDossier();
  }
}

// ROUTE 4: ABOUT (#/about)
function renderAbout(main: HTMLElement): void {
  document.title = "about" + COPY.siteTitleSuffix;
  const resLabels = ["8 × 8", "16 × 16", "32 × 32", "64 × 64", "original"];
  const resVals = [8, 16, 32, 64, 0];

  main.innerHTML = `
    <section class="sub-sec" data-surface="paper">
      <div class="grid">
        <div class="col-1-5">
          <figure>
            <canvas class="detail-canvas is-square" id="about-portrait" role="img" aria-label="Portrait of Grzegorz Seweryn"></canvas>
            <div class="scrubber-wrap">
              <div class="scrubber-head">
                <label class="t-micro" for="about-res">portrait resolution</label>
                <output class="t-micro tnum" id="about-res-out" for="about-res">32 × 32</output>
              </div>
              <input class="scrubber-input" type="range" id="about-res" min="0" max="4" step="1" value="2">
            </div>
          </figure>
        </div>

        <div class="col-7-12">
          <p class="t-micro">about</p>
          <h1 class="t-h1" tabindex="-1" style="margin-top:8px;">Grzegorz Seweryn</h1>
          <p class="t-lead" style="margin-top:16px;">${esc(PORTFOLIO_META.role)} · ${esc(PORTFOLIO_META.city)}</p>
          <p class="t-body t-editorial-prose" style="margin-top:24px;">i am grzegorz, based in kraków, looking for my first role in ux. i enjoy both research and design [especially the bridge between them: understanding a problem, structuring findings, and turning them into concrete product improvements].</p>
          <p class="t-body t-editorial-prose" style="margin-top:16px;">i started with a ba in graphic design and ux at wse im. ks. józefa tischnera, then pursued an ma in sociology at jagiellonian university focusing on data analysis and social research.</p>
          <p class="t-body t-editorial-prose" style="margin-top:16px;">i also enjoy exploring tools that sharpen my workflow: ai-assisted research and design, mcp integrations, and open-source github projects [choosing what is genuinely useful, checking outputs critically, and deciding what belongs in the project].</p>

          <h2 class="t-micro" style="margin-top:48px;">education</h2>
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
  document.title = "contact" + COPY.siteTitleSuffix;
  main.innerHTML = `
    <section class="sub-sec" data-surface="sodium">
      <div class="grid">
        <p class="col-1-3 t-micro">contact</p>
        <div class="col-5-12">
          <h1 class="t-h1" tabindex="-1">Looking for my first UX role.</h1>
          <p class="t-body" style="margin-top:16px;">Open to entry-level and junior UX Research or Product Design positions in Kraków, Warsaw, or remotely. Write directly to <a class="u-anim fw-600" href="mailto:${esc(PORTFOLIO_META.email)}">${esc(PORTFOLIO_META.email)}</a> or send a brief below.</p>
          <div style="margin-top:16px;display:flex;flex-wrap:wrap;gap:10px;">
            <button type="button" class="chip-toggle t-micro" id="copy-email-btn">copy email</button>
            <a class="chip-toggle t-micro" href="mailto:${esc(PORTFOLIO_META.email)}?subject=${encodeURIComponent("CV Request - Grzegorz Seweryn")}">request cv / resume ↗</a>
            <a class="chip-toggle t-micro" href="${esc(PORTFOLIO_META.linkedin)}" target="_blank" rel="noopener noreferrer">linkedin ↗</a>
            <a class="chip-toggle t-micro" href="${esc(PORTFOLIO_META.github)}" target="_blank" rel="noopener noreferrer">github ↗</a>
          </div>
        </div>
      </div>

      <div class="grid" style="margin-top:48px;">
        <p class="col-1-3 t-micro">send a message</p>
        <form class="col-5-12 contact-form-grid" id="contact-brief-form" style="margin-top:0;" novalidate>
          <div class="field-group">
            <label class="t-micro" for="cf-name">name / team *</label>
            <input class="text-input" id="cf-name" type="text" required placeholder="Alex Novak · Product Team">
          </div>
          <div class="field-group">
            <label class="t-micro" for="cf-email">email address *</label>
            <input class="text-input" id="cf-email" type="email" required placeholder="alex@company.com">
          </div>
          <div class="field-group contact-form-full">
            <label class="t-micro" for="cf-msg">role, project, or message *</label>
            <textarea class="textarea-input" id="cf-msg" rows="4" required placeholder="Tell me about the role, team, or research problem..."></textarea>
          </div>
          <div class="contact-form-full" style="display:flex;flex-wrap:wrap;align-items:center;gap:16px;">
            <button type="submit" class="btn-primary t-small"><span>prepare message</span></button>
            <span class="t-micro" id="cf-error" aria-live="polite" style="font-weight:600;"></span>
          </div>
        </form>
      </div>

      <dialog class="raster-dialog" id="contact-dialog" aria-labelledby="contact-dlg-title">
        <p class="t-micro">message ready</p>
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

  document.getElementById("contact-brief-form")!.addEventListener("submit", e => {
    e.preventDefault();
    const name = (document.getElementById("cf-name") as HTMLInputElement).value.trim();
    const email = (document.getElementById("cf-email") as HTMLInputElement).value.trim();
    const msg = (document.getElementById("cf-msg") as HTMLTextAreaElement).value.trim();
    const errEl = document.getElementById("cf-error")!;

    if (!name || !email || !msg) {
      errEl.textContent = "please fill in all required fields.";
      return;
    }
    errEl.textContent = "";

    const bodyText = `Thank you, ${name}. Your message for Grzegorz Seweryn is formatted and ready to open in your email client.`;
    document.getElementById("contact-dlg-body")!.textContent = bodyText;

    const mailSubject = encodeURIComponent(`UX Role / Inquiry [${name}]`);
    const mailBody = encodeURIComponent(`From: ${name} (${email})\n\n${msg}`);
    document.getElementById("contact-mailto-link")!.setAttribute("href", `mailto:${PORTFOLIO_META.email}?subject=${mailSubject}&body=${mailBody}`);
    dialog.showModal();
  });
}

// ROUTE 6: 404
function renderNotFound(main: HTMLElement): void {
  document.title = "not found" + COPY.siteTitleSuffix;
  const ch = window.innerWidth >= 768 ? 16 : 8;
  main.innerHTML = `
    <section class="sub-sec" data-surface="sodium">
      <div class="grid">
        <div class="col-full">
          ${svgBitmapText("404", ch, TOKENS.ink, { className: "notfound-bitmap", ariaHidden: true, bold: true })}
          <h1 class="t-h1" tabindex="-1">Page not found.</h1>
          <div style="margin-top:32px;">
            <a class="btn-text t-lead u-anim" href="#/">back to overview →</a>
          </div>
        </div>
      </div>
    </section>
  `;
}

// Hash Router (supports both new English routes and legacy Polish hashes gracefully)
interface RouteMatch {
  view: "home" | "work" | "study" | "about" | "contact" | "404";
  param?: string;
  key: string;
}

function parseRoute(hash: string): RouteMatch {
  const clean = (hash || "#/").replace(/^#/, "");
  if (clean === "" || clean === "/") return { view: "home", key: "home" };
  const parts = clean.split("/").filter(Boolean);
  if ((parts[0] === "work" || parts[0] === "projekty") && parts.length === 1) return { view: "work", key: "work" };
  if ((parts[0] === "work" || parts[0] === "projekty") && parts.length === 2) return { view: "study", param: decodeURIComponent(parts[1]), key: "study:" + parts[1] };
  if ((parts[0] === "about" || parts[0] === "o-mnie") && parts.length === 1) return { view: "about", key: "about" };
  if ((parts[0] === "contact" || parts[0] === "kontakt") && parts.length === 1) return { view: "contact", key: "contact" };
  return { view: "404", key: "404" };
}

function updateActiveNav(route: RouteMatch): void {
  const mapHref: Record<string, string> = {
    work: "#/work",
    study: "#/work",
    about: "#/about",
    contact: "#/contact"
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

    updateActiveNav(route);
    setupObservers();
    window.scrollTo(0, 0);

    if (!skipWipe) {
      const h1 = main.querySelector<HTMLElement>("h1");
      if (h1) h1.focus({ preventScroll: true });
    }
  };

  if (skipWipe) doSwap();
  else playWipe(() => state.motionOn, doSwap);
}

function init(): void {
  initChrome();
  initTrail(() => state.motionOn);
  const initial = parseRoute(window.location.hash);
  currentRouteKey = initial.key;
  mountRoute(initial, true);

  window.addEventListener("hashchange", () => {
    const next = parseRoute(window.location.hash);
    if (next.key === currentRouteKey) return;
    currentRouteKey = next.key;
    mountRoute(next, false);
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
