import {
  COPY,
  DEFAULT_PROJECTS,
  DISCIPLINES,
  DisciplineId,
  PORTFOLIO_META,
  ProjectItem,
  TOKENS
} from "./data";
import { layoutGlyphLines } from "./glyphs";
import { esc, makeRng, TRAIL_COLORS } from "./canvas";

const BADGE_PALETTE = [
  { id: "0", name: "ink", hex: TOKENS.ink },
  { id: "1", name: "paper", hex: TOKENS.paper },
  { id: "2", name: "sodium", hex: TOKENS.sodium },
  { id: "3", name: "cobalt", hex: TOKENS.blue },
  { id: "4", name: "pink", hex: TOKENS.pink },
  { id: "5", name: "green", hex: TOKENS.green },
  { id: "6", name: "lavender", hex: TOKENS.lavender },
  { id: "7", name: "coral", hex: TOKENS.coral },
  { id: "8", name: "mint", hex: TOKENS.mint }
];

export interface StudioContext {
  getProjects: () => ProjectItem[];
  saveProjects: (list: ProjectItem[]) => void;
  getBadge: () => { grid: string; subtitle: string };
  saveBadge: (badge: { grid: string; subtitle: string }) => void;
  onCleanup: (fn: () => void) => void;
}

export function defaultMonogramGrid(): string {
  // Crisp 16x16 "GS" monogram on paper background
  const art = [
    "1111111111111111",
    "1111111111111111",
    "1133333114444411",
    "1331111144111111",
    "1331111144111111",
    "1331333114444111",
    "1331133111114411",
    "1331133111114411",
    "1133333144444111",
    "1111111111111111",
    "1100000000000011",
    "1111111111111111",
    "1155116611771181",
    "1155116611771181",
    "1111111111111111",
    "1111111111111111"
  ];
  return art.join("");
}

function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "project-" + Date.now();
}

function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image format."));
      img.onload = () => {
        const maxW = 1200;
        const scale = Math.min(1, maxW / Math.max(1, img.width));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.84));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function renderStudioRoute(main: HTMLElement, ctx: StudioContext): void {
  document.title = "studio" + COPY.siteTitleSuffix;
  let activeTab: "cms" | "card" = "cms";
  let editingId: string | null = null;
  let pendingImageData: string | undefined = undefined;
  let statusNotice = "";

  function renderView() {
    const projects = ctx.getProjects();
    const editingProject = editingId ? projects.find(p => p.id === editingId) || null : null;

    main.innerHTML = `
      <section class="sub-sec" data-surface="ink">
        <div class="grid">
          <p class="col-1-3 t-micro">studio</p>
          <div class="col-5-12">
            <h1 class="t-h1" tabindex="-1">Manage case studies &amp; SVG card.</h1>
            <p class="t-body" style="margin-top:16px;">Add new case studies, upload screenshots, reorder projects, or export your portfolio as JSON. Changes save locally in your browser and update the site immediately.</p>
            <div class="studio-tabs" role="tablist" aria-label="Studio tools">
              <button type="button" class="chip-toggle t-small" role="tab" id="tab-cms" aria-selected="${activeTab === "cms" ? "true" : "false"}" aria-pressed="${activeTab === "cms" ? "true" : "false"}">1. your projects · ${projects.length}</button>
              <button type="button" class="chip-toggle t-small" role="tab" id="tab-card" aria-selected="${activeTab === "card" ? "true" : "false"}" aria-pressed="${activeTab === "card" ? "true" : "false"}">2. svg card maker</button>
            </div>
          </div>
        </div>

        <div id="studio-panel-wrap"></div>
      </section>
    `;

    document.getElementById("tab-cms")!.addEventListener("click", () => {
      activeTab = "cms";
      renderView();
    });
    document.getElementById("tab-card")!.addEventListener("click", () => {
      activeTab = "card";
      renderView();
    });

    const wrap = document.getElementById("studio-panel-wrap")!;
    if (activeTab === "cms") {
      renderPortfolioManager(wrap, projects, editingProject);
    } else {
      renderCardMaker(wrap);
    }
  }

  function renderPortfolioManager(
    wrap: HTMLElement,
    projects: ProjectItem[],
    editing: ProjectItem | null
  ) {
    const currentImage = pendingImageData !== undefined ? pendingImageData : editing?.image || "";

    wrap.innerHTML = `
      <div class="grid badge-layout">
        <div class="col-1-6">
          <p class="t-micro">${editing ? `editing · ${esc(editing.title.toLowerCase())}` : "new case study"}</p>
          ${statusNotice ? `<p class="t-small" style="margin-top:12px;padding:8px 12px;background:var(--mint);color:var(--ink);font-weight:600;" role="status">${esc(statusNotice)}</p>` : ""}

          <form id="project-form" class="studio-form-grid" novalidate>
            <div class="field-group contact-form-full">
              <label class="t-micro" for="pf-title">project title *</label>
              <input class="text-input" id="pf-title" type="text" required placeholder="e.g. Onboarding Flow Audit" value="${esc(editing?.title || "")}">
            </div>

            <div class="field-group">
              <label class="t-micro" for="pf-client">client / context *</label>
              <input class="text-input" id="pf-client" type="text" required placeholder="e.g. Self-Initiated Case Study" value="${esc(editing?.client || "")}">
            </div>

            <div class="field-group">
              <label class="t-micro" for="pf-year">year</label>
              <input class="text-input tnum" id="pf-year" type="text" maxlength="9" placeholder="2026" value="${esc(editing?.year || "2026")}">
            </div>

            <div class="field-group">
              <label class="t-micro" for="pf-disc">capability</label>
              <select class="select-input" id="pf-disc">
                ${DISCIPLINES.map(d => `<option value="${d.id}" ${editing?.discipline === d.id ? "selected" : ""}>${esc(d.label)}</option>`).join("")}
              </select>
            </div>

            <div class="field-group">
              <label class="t-micro" for="pf-role">your role</label>
              <input class="text-input" id="pf-role" type="text" placeholder="e.g. UX Research, Product Design" value="${esc(editing?.role || "")}">
            </div>

            <div class="field-group">
              <label class="t-micro" for="pf-tools">methods &amp; tools</label>
              <input class="text-input" id="pf-tools" type="text" placeholder="e.g. Figma, IDI, KLM-GOMS, SPSS" value="${esc(editing?.tools || "")}">
            </div>

            <div class="field-group">
              <label class="t-micro" for="pf-url">prototype / live link (optional)</label>
              <input class="text-input" id="pf-url" type="url" placeholder="https://..." value="${esc(editing?.url || "")}">
            </div>

            <div class="field-group contact-form-full">
              <label class="t-micro" for="pf-summary">short summary (shown on card) *</label>
              <textarea class="textarea-input" id="pf-summary" rows="2" required placeholder="One or two sentences summarising the study...">${esc(editing?.summary || "")}</textarea>
            </div>

            <div class="field-group contact-form-full">
              <label class="t-micro" for="pf-challenge">01. challenge</label>
              <textarea class="textarea-input" id="pf-challenge" rows="2" placeholder="What research question or usability problem did you investigate?">${esc(editing?.challenge || "")}</textarea>
            </div>

            <div class="field-group contact-form-full">
              <label class="t-micro" for="pf-solution">02. solution &amp; method</label>
              <textarea class="textarea-input" id="pf-solution" rows="2" placeholder="How did you structure research, modelling, or UI architecture?">${esc(editing?.solution || "")}</textarea>
            </div>

            <div class="field-group contact-form-full">
              <label class="t-micro" for="pf-outcome">03. outcome</label>
              <textarea class="textarea-input" id="pf-outcome" rows="2" placeholder="Measured impact, participant findings, or deliverables...">${esc(editing?.outcome || "")}</textarea>
            </div>

            <div class="field-group contact-form-full">
              <label class="t-micro" for="pf-limits">04. methodological limits (optional)</label>
              <textarea class="textarea-input" id="pf-limits" rows="2" placeholder="Sample caveats, prototype boundaries, or what still needs testing...">${esc(editing?.limits || "")}</textarea>
            </div>

            <div class="field-group contact-form-full">
              <span class="t-micro">cover image (4:3)</span>
              <label class="studio-dropzone" for="pf-image-file">
                <span class="t-small fw-600">${currentImage ? "replace cover image (jpg / png / webp)" : "click to upload a project screenshot"}</span>
                <span class="t-micro">without an image, a procedural pixel artwork matching the capability is generated automatically.</span>
                <input type="file" id="pf-image-file" accept="image/*" class="visually-hidden">
              </label>
              ${currentImage ? `
                <div style="display:flex;align-items:center;gap:16px;margin-top:8px;">
                  <img class="studio-preview-thumb" src="${esc(currentImage)}" alt="Cover preview" referrerpolicy="no-referrer">
                  <button type="button" class="chip-toggle t-micro" id="pf-clear-img">remove image</button>
                </div>
              ` : ""}
            </div>

            <div class="contact-form-full" style="display:flex;flex-wrap:wrap;gap:12px;margin-top:8px;">
              <button type="submit" class="btn-primary t-small"><span>${editing ? "save changes" : "add case study"}</span></button>
              ${editing ? `<button type="button" class="chip-toggle t-small" id="pf-cancel-edit">cancel</button>` : ""}
            </div>
          </form>
        </div>

        <div class="col-8-12">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
            <p class="t-micro">published studies · ${projects.length}</p>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              <button type="button" class="chip-toggle t-micro" id="pf-export-btn">export json</button>
              <label class="chip-toggle t-micro" for="pf-import-input" style="cursor:pointer;">import json<input type="file" id="pf-import-input" accept="application/json" class="visually-hidden"></label>
              <button type="button" class="chip-toggle t-micro" id="pf-reset-btn">reset defaults</button>
            </div>
          </div>

          <div class="studio-project-list">
            ${projects.map((p, idx) => {
              const disc = DISCIPLINES.find(d => d.id === p.discipline);
              return `
                <div class="studio-project-row">
                  <div>
                    <div class="t-micro tnum">${String(idx + 1).padStart(2, "0")} · ${esc(p.year)} · ${esc(disc?.label || p.discipline)}</div>
                    <div class="t-small fw-600" style="margin-top:4px;"><a class="u-anim" href="#/work/${esc(p.id)}">${esc(p.title)}</a></div>
                    <div class="t-micro" style="opacity:0.75;margin-top:2px;">${esc(p.client)}</div>
                  </div>
                  <div class="studio-project-actions">
                    <button type="button" class="chip-toggle t-micro" data-move-up="${esc(p.id)}" ${idx === 0 ? "disabled" : ""} aria-label="Move up">↑</button>
                    <button type="button" class="chip-toggle t-micro" data-move-down="${esc(p.id)}" ${idx === projects.length - 1 ? "disabled" : ""} aria-label="Move down">↓</button>
                    <button type="button" class="chip-toggle t-micro" data-edit="${esc(p.id)}">edit</button>
                    <button type="button" class="chip-toggle t-micro" data-del="${esc(p.id)}">delete</button>
                  </div>
                </div>
              `;
            }).join("")}
          </div>

          <div style="margin-top:24px;">
            <a class="btn-text t-small u-anim" href="#/work">view work gallery →</a>
          </div>
        </div>
      </div>
    `;

    const fileInput = document.getElementById("pf-image-file") as HTMLInputElement;
    fileInput.addEventListener("change", async () => {
      const f = fileInput.files?.[0];
      if (!f) return;
      try {
        pendingImageData = await compressImageFile(f);
        statusNotice = "Image loaded. Save the form to publish changes.";
        renderView();
      } catch {
        statusNotice = "Could not process image file.";
        renderView();
      }
    });

    const clearImgBtn = document.getElementById("pf-clear-img");
    if (clearImgBtn) {
      clearImgBtn.addEventListener("click", () => {
        pendingImageData = "";
        renderView();
      });
    }

    const cancelBtn = document.getElementById("pf-cancel-edit");
    if (cancelBtn) {
      cancelBtn.addEventListener("click", () => {
        editingId = null;
        pendingImageData = undefined;
        statusNotice = "";
        renderView();
      });
    }

    document.getElementById("project-form")!.addEventListener("submit", e => {
      e.preventDefault();
      const title = (document.getElementById("pf-title") as HTMLInputElement).value.trim();
      const client = (document.getElementById("pf-client") as HTMLInputElement).value.trim();
      const year = (document.getElementById("pf-year") as HTMLInputElement).value.trim() || "2026";
      const discipline = (document.getElementById("pf-disc") as HTMLSelectElement).value as DisciplineId;
      const role = (document.getElementById("pf-role") as HTMLInputElement).value.trim() || "UX Research & Product Design";
      const tools = (document.getElementById("pf-tools") as HTMLInputElement).value.trim() || "Figma, Empirical Research";
      const url = (document.getElementById("pf-url") as HTMLInputElement).value.trim();
      const summary = (document.getElementById("pf-summary") as HTMLTextAreaElement).value.trim();
      const challenge = (document.getElementById("pf-challenge") as HTMLTextAreaElement).value.trim();
      const solution = (document.getElementById("pf-solution") as HTMLTextAreaElement).value.trim();
      const outcome = (document.getElementById("pf-outcome") as HTMLTextAreaElement).value.trim();
      const limits = (document.getElementById("pf-limits") as HTMLTextAreaElement).value.trim();

      if (!title || !client || !summary) {
        statusNotice = "Please fill in required fields: title, client, and short summary.";
        renderView();
        return;
      }

      const palMap: Record<DisciplineId, [string, string, string, string]> = {
        research: [TOKENS.pink, TOKENS.blue, TOKENS.ink, TOKENS.paper],
        design: [TOKENS.green, TOKENS.lavender, TOKENS.ink, TOKENS.paper]
      };

      const finalImage = pendingImageData !== undefined ? (pendingImageData || undefined) : editing?.image;
      const list = ctx.getProjects().slice();

      if (editing) {
        const idx = list.findIndex(p => p.id === editing.id);
        if (idx >= 0) {
          list[idx] = {
            ...editing,
            title,
            client,
            year,
            discipline,
            role,
            tools,
            url: url || undefined,
            summary,
            challenge: challenge || summary,
            solution: solution || "Structured empirical evaluation and evidence-led interface redesign.",
            outcome: outcome || "Documented findings and interactive prototype.",
            limits: limits || undefined,
            image: finalImage,
            accentPal: palMap[discipline]
          };
        }
        statusNotice = `Saved changes to "${title}".`;
      } else {
        const baseId = slugify(title);
        const uniqueId = list.some(p => p.id === baseId) ? `${baseId}-${Date.now().toString().slice(-4)}` : baseId;
        list.unshift({
          id: uniqueId,
          title,
          client,
          year,
          discipline,
          role,
          tools,
          url: url || undefined,
          summary,
          challenge: challenge || summary,
          solution: solution || "Structured empirical evaluation and evidence-led interface redesign.",
          outcome: outcome || "Documented findings and interactive prototype.",
          limits: limits || undefined,
          image: finalImage,
          accentPal: palMap[discipline],
          featured: true,
          custom: true
        });
        statusNotice = `Added "${title}" to the top of your portfolio.`;
      }

      ctx.saveProjects(list);
      editingId = null;
      pendingImageData = undefined;
      renderView();
    });

    wrap.querySelectorAll<HTMLButtonElement>("[data-edit]").forEach(btn => {
      btn.addEventListener("click", () => {
        editingId = btn.dataset.edit || null;
        pendingImageData = undefined;
        statusNotice = "";
        renderView();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    wrap.querySelectorAll<HTMLButtonElement>("[data-del]").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.del;
        const list = ctx.getProjects().filter(p => p.id !== id);
        if (editingId === id) {
          editingId = null;
          pendingImageData = undefined;
        }
        ctx.saveProjects(list);
        statusNotice = "Removed case study from the list.";
        renderView();
      });
    });

    wrap.querySelectorAll<HTMLButtonElement>("[data-move-up]").forEach(btn => {
      btn.addEventListener("click", () => {
        const list = ctx.getProjects().slice();
        const i = list.findIndex(p => p.id === btn.dataset.moveUp);
        if (i > 0) {
          [list[i - 1], list[i]] = [list[i], list[i - 1]];
          ctx.saveProjects(list);
          renderView();
        }
      });
    });

    wrap.querySelectorAll<HTMLButtonElement>("[data-move-down]").forEach(btn => {
      btn.addEventListener("click", () => {
        const list = ctx.getProjects().slice();
        const i = list.findIndex(p => p.id === btn.dataset.moveDown);
        if (i >= 0 && i < list.length - 1) {
          [list[i], list[i + 1]] = [list[i + 1], list[i]];
          ctx.saveProjects(list);
          renderView();
        }
      });
    });

    document.getElementById("pf-export-btn")!.addEventListener("click", () => {
      const json = JSON.stringify(ctx.getProjects(), null, 2);
      const blob = new Blob([json], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "grzegorz-seweryn-portfolio.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    });

    const importInput = document.getElementById("pf-import-input") as HTMLInputElement;
    importInput.addEventListener("change", () => {
      const f = importInput.files?.[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].title) {
            ctx.saveProjects(parsed);
            statusNotice = `Imported ${parsed.length} projects from JSON.`;
            renderView();
          } else {
            statusNotice = "JSON file does not contain a valid project list.";
            renderView();
          }
        } catch {
          statusNotice = "Failed to parse JSON file.";
          renderView();
        }
      };
      reader.readAsText(f);
    });

    document.getElementById("pf-reset-btn")!.addEventListener("click", () => {
      ctx.saveProjects(DEFAULT_PROJECTS.slice());
      editingId = null;
      pendingImageData = undefined;
      statusNotice = "Restored default case studies from your GitHub portfolio.";
      renderView();
    });
  }

  function renderCardMaker(wrap: HTMLElement) {
    const badge = ctx.getBadge();
    wrap.innerHTML = `
      <div class="grid badge-layout">
        <div class="col-1-6">
          <canvas class="badge-editor-canvas" id="badge-canvas" tabindex="0" role="img" aria-label="16 by 16 pixel grid for designing a monogram. Use arrow keys and Space."></canvas>
          <p class="t-micro badge-status" id="badge-status" aria-live="polite">row 1, col 1, paper.</p>
          <div class="palette-group" role="radiogroup" aria-label="Color palette" id="badge-palette">
            ${BADGE_PALETTE.map((c, idx) => `
              <button type="button" class="palette-swatch" role="radio" aria-checked="${idx === 3 ? "true" : "false"}" aria-label="${idx + 1}: ${esc(c.name)}" data-col="${esc(c.id)}" style="background-color:${c.hex};"></button>
            `).join("")}
          </div>
          <div class="badge-tools" id="badge-tools">
            <button type="button" class="chip-toggle t-small" data-tool="pen" aria-pressed="true">pen</button>
            <button type="button" class="chip-toggle t-small" data-tool="erase" aria-pressed="false">eraser</button>
            <button type="button" class="chip-toggle t-small" data-tool="fill" aria-pressed="false">fill</button>
            <button type="button" class="chip-toggle t-small" data-tool="mirror" aria-pressed="false">mirror</button>
            <button type="button" class="chip-toggle t-small" id="badge-random">random</button>
            <button type="button" class="chip-toggle t-small" id="badge-clear">clear</button>
            <button type="button" class="chip-toggle t-small" id="badge-undo">undo</button>
          </div>
        </div>
        <div class="col-8-12">
          <figure>
            <svg class="badge-preview-svg" id="badge-preview" viewBox="0 0 320 480" shape-rendering="crispEdges" role="img" aria-label="SVG business card for Grzegorz Seweryn"></svg>
            <figcaption class="t-micro" style="margin-top:8px;">preview · 320 × 480 vector svg card ready to download or share.</figcaption>
          </figure>
          <div class="field-group badge-name-field">
            <label class="t-micro" for="badge-name-input">card role / subtitle</label>
            <input class="text-input" type="text" id="badge-name-input" maxlength="34" value="${esc(badge.subtitle)}">
          </div>
          <div class="badge-dl-wrap">
            <button type="button" class="btn-primary t-small" id="badge-dl-btn"><span>download svg card</span></button>
          </div>
        </div>
      </div>
    `;

    const canvas = document.getElementById("badge-canvas") as HTMLCanvasElement;
    const statusEl = document.getElementById("badge-status")!;
    const previewSvg = document.getElementById("badge-preview")!;
    const nameInput = document.getElementById("badge-name-input") as HTMLInputElement;
    const paletteBtns = Array.from(document.querySelectorAll<HTMLButtonElement>("#badge-palette .palette-swatch"));
    const toolBtns = Array.from(document.querySelectorAll<HTMLButtonElement>("#badge-tools [data-tool]"));

    let grid = badge.grid.split("");
    const history: string[] = [];
    let currentColor = "3";
    let mode = "pen";
    let mirror = false;
    let keyR = 0;
    let keyC = 0;
    let canvasFocused = false;
    let painting = false;
    let paintModeOverride: string | null = null;

    function pushHistory() {
      history.push(grid.join(""));
      if (history.length > 20) history.shift();
    }

    function persist() {
      ctx.saveBadge({ grid: grid.join(""), subtitle: nameInput.value.slice(0, 34) });
    }

    function drawEditor() {
      const rect = canvas.getBoundingClientRect();
      const maxPx = Math.min(rect.width || 320, 560);
      const cell = Math.max(12, Math.floor(maxPx / 16));
      const size = cell * 16;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(size * dpr)) {
        canvas.width = Math.round(size * dpr);
        canvas.height = Math.round(size * dpr);
      }
      const c2d = canvas.getContext("2d");
      if (!c2d) return;
      c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      c2d.fillStyle = TOKENS.ink;
      c2d.fillRect(0, 0, size, size);

      for (let r = 0; r < 16; r++) {
        for (let c = 0; c < 16; c++) {
          const palObj = BADGE_PALETTE[Number(grid[r * 16 + c])] || BADGE_PALETTE[1];
          c2d.fillStyle = palObj.hex;
          c2d.fillRect(c * cell + 1, r * cell + 1, cell - 1, cell - 1);
        }
      }
      if (canvasFocused) {
        c2d.strokeStyle = TOKENS.sodium;
        c2d.lineWidth = 2;
        c2d.strokeRect(keyC * cell + 2, keyR * cell + 2, cell - 4, cell - 4);
      }
    }

    function updateStatus() {
      const palObj = BADGE_PALETTE[Number(grid[keyR * 16 + keyC])] || BADGE_PALETTE[1];
      statusEl.textContent = `row ${keyR + 1}, col ${keyC + 1}, ${palObj.name}.`;
    }

    function drawPreview() {
      const logoLayout = layoutGlyphLines(["SEWERYN"], 2, false);
      let logoRects = "";
      const lCellH = 2.4;
      const lCellW = lCellH * 1.25;
      const lx0 = 16;
      const ly0 = Math.round((48 - 9 * lCellH) / 2);
      for (let i = 0; i < logoLayout.cells.length; i++) {
        const cell = logoLayout.cells[i];
        logoRects += `<rect x="${(lx0 + cell.x * lCellW).toFixed(2)}" y="${(ly0 + cell.y * lCellH).toFixed(2)}" width="${lCellW}" height="${lCellH}" fill="${TOKENS.sodium}"/>`;
      }

      const spriteSize = 16 * 15;
      const sx0 = (320 - spriteSize) / 2;
      const sy0 = 68;
      let spriteRects = "";
      for (let r = 0; r < 16; r++) {
        for (let c = 0; c < 16; c++) {
          const palObj = BADGE_PALETTE[Number(grid[r * 16 + c])] || BADGE_PALETTE[1];
          spriteRects += `<rect x="${sx0 + c * 15}" y="${sy0 + r * 15}" width="15" height="15" fill="${palObj.hex}"/>`;
        }
      }

      let stripRects = "";
      for (let row = 0; row < 2; row++) {
        for (let i = 0; i < 16; i++) {
          stripRects += `<rect x="${i * 20}" y="${432 + row * 24}" width="20" height="24" fill="${TRAIL_COLORS[(i + row * 3) % TRAIL_COLORS.length]}"/>`;
        }
      }

      const sub = nameInput.value || PORTFOLIO_META.role;
      previewSvg.innerHTML = `
        <rect x="0" y="0" width="320" height="480" fill="${TOKENS.sodium}"/>
        <rect x="0" y="0" width="320" height="48" fill="${TOKENS.ink}"/>
        ${logoRects}
        ${spriteRects}
        <text x="16" y="354" font-family="Inter Tight, Helvetica Neue, Helvetica, Arial, sans-serif" font-size="24" font-weight="600" fill="${TOKENS.ink}">${esc(PORTFOLIO_META.shortName)}</text>
        <text x="16" y="382" font-family="Inter Tight, Helvetica Neue, Helvetica, Arial, sans-serif" font-size="13" font-weight="500" fill="${TOKENS.ink}">${esc(sub)}</text>
        <text x="16" y="406" font-family="Inter Tight, Helvetica Neue, Helvetica, Arial, sans-serif" font-size="12" font-weight="500" fill="${TOKENS.ink}">${esc(PORTFOLIO_META.email)}</text>
        ${stripRects}
      `;
    }

    function paintAt(r: number, c: number, col: string) {
      if (r < 0 || r >= 16 || c < 0 || c >= 16) return;
      grid[r * 16 + c] = col;
      if (mirror) grid[r * 16 + (15 - c)] = col;
    }

    function floodFill(r: number, c: number, newCol: string) {
      const target = grid[r * 16 + c];
      if (target === newCol) return;
      const queue: [number, number][] = [[r, c]];
      const seen = new Set<number>();
      while (queue.length > 0) {
        const [cr, cc] = queue.shift()!;
        const k = cr * 16 + cc;
        if (cr < 0 || cr >= 16 || cc < 0 || cc >= 16 || seen.has(k) || grid[k] !== target) continue;
        seen.add(k);
        grid[k] = newCol;
        queue.push([cr - 1, cc], [cr + 1, cc], [cr, cc - 1], [cr, cc + 1]);
      }
    }

    function coordsFromEvent(e: PointerEvent) {
      const rect = canvas.getBoundingClientRect();
      const c = Math.min(15, Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * 16)));
      const r = Math.min(15, Math.max(0, Math.floor(((e.clientY - rect.top) / rect.height) * 16)));
      return { r, c };
    }

    canvas.addEventListener("contextmenu", e => e.preventDefault());
    canvas.addEventListener("pointerdown", e => {
      e.preventDefault();
      canvas.focus();
      const { r, c } = coordsFromEvent(e);
      keyR = r;
      keyC = c;
      pushHistory();
      if (e.button === 2) {
        painting = true;
        paintModeOverride = "1";
        paintAt(r, c, "1");
      } else if (mode === "fill") {
        floodFill(r, c, currentColor);
      } else {
        painting = true;
        paintModeOverride = mode === "erase" ? "1" : currentColor;
        paintAt(r, c, paintModeOverride);
      }
      try { canvas.setPointerCapture(e.pointerId); } catch {}
      persist();
      drawEditor();
      drawPreview();
      updateStatus();
    });

    canvas.addEventListener("pointermove", e => {
      if (!painting || !paintModeOverride) return;
      const { r, c } = coordsFromEvent(e);
      keyR = r;
      keyC = c;
      paintAt(r, c, paintModeOverride);
      persist();
      drawEditor();
      drawPreview();
      updateStatus();
    });

    const stopPaint = () => {
      painting = false;
      paintModeOverride = null;
    };
    canvas.addEventListener("pointerup", stopPaint);
    canvas.addEventListener("pointercancel", stopPaint);
    canvas.addEventListener("focus", () => { canvasFocused = true; drawEditor(); updateStatus(); });
    canvas.addEventListener("blur", () => { canvasFocused = false; drawEditor(); });

    function selectColor(colId: string) {
      currentColor = colId;
      paletteBtns.forEach(b => b.setAttribute("aria-checked", b.dataset.col === colId ? "true" : "false"));
    }

    canvas.addEventListener("keydown", e => {
      if (e.key === "ArrowRight") keyC = Math.min(15, keyC + 1);
      else if (e.key === "ArrowLeft") keyC = Math.max(0, keyC - 1);
      else if (e.key === "ArrowDown") keyR = Math.min(15, keyR + 1);
      else if (e.key === "ArrowUp") keyR = Math.max(0, keyR - 1);
      else if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        pushHistory();
        if (mode === "fill") floodFill(keyR, keyC, currentColor);
        else paintAt(keyR, keyC, mode === "erase" ? "1" : currentColor);
        persist();
        drawPreview();
      } else if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        pushHistory();
        paintAt(keyR, keyC, "1");
        persist();
        drawPreview();
      } else if (e.key >= "1" && e.key <= "9") {
        selectColor(String(Number(e.key) - 1));
      } else return;
      e.preventDefault();
      drawEditor();
      updateStatus();
    });

    paletteBtns.forEach(btn => btn.addEventListener("click", () => selectColor(btn.dataset.col!)));
    toolBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        const t = btn.dataset.tool!;
        if (t === "mirror") {
          mirror = !mirror;
          btn.setAttribute("aria-pressed", mirror ? "true" : "false");
          return;
        }
        mode = t;
        toolBtns.forEach(b => {
          if (b.dataset.tool !== "mirror") {
            b.setAttribute("aria-pressed", b.dataset.tool === mode ? "true" : "false");
          }
        });
      });
    });

    document.getElementById("badge-random")!.addEventListener("click", () => {
      pushHistory();
      const rng = makeRng(Date.now());
      const accent = String(3 + Math.floor(rng() * 6));
      const g = new Array(256).fill("1");
      for (let r = 2; r <= 13; r++) {
        for (let c = 0; c < 8; c++) {
          if (rng() < 0.42) {
            g[r * 16 + c] = accent;
            g[r * 16 + (15 - c)] = accent;
          }
        }
      }
      grid = g;
      persist();
      drawEditor();
      drawPreview();
      updateStatus();
    });

    document.getElementById("badge-clear")!.addEventListener("click", () => {
      pushHistory();
      grid = new Array(256).fill("1");
      persist();
      drawEditor();
      drawPreview();
      updateStatus();
    });

    document.getElementById("badge-undo")!.addEventListener("click", () => {
      if (history.length === 0) return;
      grid = history.pop()!.split("");
      persist();
      drawEditor();
      drawPreview();
      updateStatus();
    });

    nameInput.addEventListener("input", () => {
      persist();
      drawPreview();
    });

    document.getElementById("badge-dl-btn")!.addEventListener("click", () => {
      const ser = new XMLSerializer();
      const clone = previewSvg.cloneNode(true) as SVGSVGElement;
      clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      clone.setAttribute("width", "320");
      clone.setAttribute("height", "480");
      const svgText = `<?xml version="1.0" encoding="UTF-8"?>\n` + ser.serializeToString(clone);
      const blob = new Blob([svgText], { type: "image/svg+xml;charset=utf-8" });
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = "grzegorz-seweryn-card.svg";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    });

    const ro = new ResizeObserver(drawEditor);
    ro.observe(canvas);
    ctx.onCleanup(() => ro.disconnect());

    drawEditor();
    drawPreview();
    updateStatus();
  }

  renderView();
}
