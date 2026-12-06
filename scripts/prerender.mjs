import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const DIST = resolve(process.cwd(), "dist");
const ORIGIN = "https://grzegorzseweryn.pl";
const template = readFileSync(resolve(DIST, "index.html"), "utf8");

function escHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

const ROUTES = [
  {
    outFile: "index.html",
    canonicalPath: "/",
    title: "Grzegorz Seweryn · Junior UX Researcher & Product Designer",
    description:
      "Portfolio of Grzegorz Seweryn, Junior UX Researcher & Product Designer in Kraków. Empirical mixed-methods research, interface design, and motion craft.",
    body: `
      <section class="sub-sec" data-surface="sodium">
        <div class="grid">
          <div class="col-full">
            <h1 class="t-h1">Grzegorz Seweryn · Junior UX Researcher &amp; Product Designer</h1>
            <p class="t-lead">I combine academic empirical research (N = 446 survey + 14 in-depth interviews) with end-to-end UX/UI product craft in Kraków, Warsaw, or Remote.</p>
            <nav aria-label="Featured studies">
              <ul>
                <li><a href="/work/krakow-touristification">Kraków Old Town Touristification · Mixed-Methods MA Study (2025–2026)</a></li>
                <li><a href="/work/petcare">PetCare Medication Coordination · Discovery, Usability Testing &amp; Visual v3 (2025)</a></li>
                <li><a href="/work">View all studies</a> · <a href="/about">About</a> · <a href="/contact">Contact</a></li>
              </ul>
            </nav>
          </div>
        </div>
      </section>`
  },
  {
    outFile: "work/index.html",
    canonicalPath: "/work",
    title: "work · Grzegorz Seweryn",
    description:
      "Selected UX research and product design case studies by Grzegorz Seweryn: Kraków Old Town Touristification and PetCare Medication Coordination.",
    body: `
      <section class="sub-sec" data-surface="paper">
        <div class="grid">
          <div class="col-full">
            <h1 class="t-h1">Selected Studies</h1>
            <p class="t-lead">Two documented end-to-end projects spanning mixed-methods sociological research, usability testing, and design systems.</p>
            <ul>
              <li><a href="/work/krakow-touristification">Kraków Old Town Touristification (N = 446 residents + 10 IDIs)</a></li>
              <li><a href="/work/petcare">PetCare Medication Coordination (4 IDIs, 5 usability tests, 14 UI screens)</a></li>
            </ul>
          </div>
        </div>
      </section>`
  },
  {
    outFile: "work/krakow-touristification/index.html",
    canonicalPath: "/work/krakow-touristification",
    title: "Kraków Old Town Touristification · Grzegorz Seweryn",
    description:
      "Mixed-methods empirical research study (N = 446 central-district residents and 10 in-depth interviews) investigating touristification, displacement pressure, and civic policy in Kraków.",
    body: `
      <section class="sub-sec" data-surface="paper">
        <div class="grid">
          <div class="col-full">
            <h1 class="t-h1">Kraków Old Town Touristification</h1>
            <p class="t-lead">MA Empirical Mixed-Methods Thesis (2025–2026): N = 446 verified residents across Stare Miasto, Kazimierz, and Stradom + 10 semi-structured interviews analysed in SPSS and MAXQDA.</p>
            <p><a href="/work">← All studies</a> · <a href="/work/petcare">Next study: PetCare →</a></p>
          </div>
        </div>
      </section>`
  },
  {
    outFile: "work/petcare/index.html",
    canonicalPath: "/work/petcare",
    title: "PetCare Medication Coordination · Grzegorz Seweryn",
    description:
      "End-to-end UX research and product design case study for shared household pet care: 4 caregiver IDIs, 8-dimension state architecture, 5 usability tests, and 14 Visual v3 screens.",
    body: `
      <section class="sub-sec" data-surface="paper">
        <div class="grid">
          <div class="col-full">
            <h1 class="t-h1">PetCare Medication Coordination</h1>
            <p class="t-lead">Shared household pet medication coordination designed from 4 caregiver discovery interviews and 5 moderated think-aloud usability tests into 14 Visual v3 screens and a clickable HTML prototype.</p>
            <p><a href="/petcare/prototype.html">Open interactive prototype</a> · <a href="/petcare/design-system.html">Open Design System board</a></p>
          </div>
        </div>
      </section>`
  },
  {
    outFile: "about/index.html",
    canonicalPath: "/about",
    title: "about · Grzegorz Seweryn",
    description:
      "Background, research methods, design systems toolkit, and education of Grzegorz Seweryn: MA Sociology (Jagiellonian University) and BA Graphic Design & UX.",
    body: `
      <section class="sub-sec" data-surface="paper">
        <div class="grid">
          <div class="col-full">
            <h1 class="t-h1">Grzegorz Seweryn</h1>
            <p class="t-lead">Junior UX Researcher &amp; Product Designer in Kraków. BA in Graphic Design &amp; UX, MA in Sociology (Jagiellonian University), plus 4 years of customer operations and Jira bug triage.</p>
            <p><a href="/work">Explore case studies</a> · <a href="/contact">Get in touch</a></p>
          </div>
        </div>
      </section>`
  },
  {
    outFile: "contact/index.html",
    canonicalPath: "/contact",
    title: "contact · Grzegorz Seweryn",
    description:
      "Contact Grzegorz Seweryn for entry-level and junior UX Research or Product Design roles in Kraków, Warsaw, or Remote.",
    body: `
      <section class="sub-sec" data-surface="sodium">
        <div class="grid">
          <div class="col-full">
            <h1 class="t-h1">Let’s talk about your product, research problem, or team.</h1>
            <p class="t-lead">Open to entry-level and junior UX Research or Product Design positions in Kraków, Warsaw, or Remote. Email: grzegorz.seweryn99@gmail.com.</p>
          </div>
        </div>
      </section>`
  },
  {
    outFile: "404.html",
    canonicalPath: null,
    noindex: true,
    title: "404 · Page Not Found · Grzegorz Seweryn",
    description: "The requested page could not be found on grzegorzseweryn.pl.",
    body: `
      <section class="sub-sec" data-surface="sodium">
        <div class="grid">
          <div class="col-full">
            <h1 class="t-h1">Page not found.</h1>
            <p class="t-body">This URL does not exist. Return to the <a href="/">portfolio overview</a> or browse <a href="/work">selected case studies</a>.</p>
          </div>
        </div>
      </section>`
  }
];

function renderRouteHtml(route) {
  let out = template;
  const escapedTitle = escHtml(route.title);
  const escapedDesc = escHtml(route.description);

  out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapedTitle}</title>`);
  out = out.replace(
    /<meta\s+name="description"\s+content="[^"]*">/i,
    `<meta name="description" content="${escapedDesc}">`
  );
  out = out.replace(
    /<meta\s+property="og:title"\s+content="[^"]*">/i,
    `<meta property="og:title" content="${escapedTitle}">`
  );
  out = out.replace(
    /<meta\s+property="og:description"\s+content="[^"]*">/i,
    `<meta property="og:description" content="${escapedDesc}">`
  );
  out = out.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*">/i,
    `<meta name="twitter:title" content="${escapedTitle}">`
  );
  out = out.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*">/i,
    `<meta name="twitter:description" content="${escapedDesc}">`
  );

  if (route.canonicalPath) {
    const url = `${ORIGIN}${route.canonicalPath}`;
    out = out.replace(
      /<link\s+rel="canonical"\s+href="[^"]*">/i,
      `<link rel="canonical" href="${url}">`
    );
    out = out.replace(
      /<meta\s+property="og:url"\s+content="[^"]*">/i,
      `<meta property="og:url" content="${url}">`
    );
  } else {
    out = out.replace(/<link\s+rel="canonical"\s+href="[^"]*">\s*/i, "");
    out = out.replace(/<meta\s+property="og:url"\s+content="[^"]*">\s*/i, "");
  }

  if (route.noindex) {
    out = out.replace("</head>", `  <meta name="robots" content="noindex">\n</head>`);
  }

  out = out.replace(
    /<main id="main" tabindex="-1"><\/main>/i,
    `<main id="main" tabindex="-1">${route.body}\n  </main>`
  );

  return out;
}

for (const route of ROUTES) {
  const dest = resolve(DIST, route.outFile);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, renderRouteHtml(route), "utf8");
}

console.log(`[prerender] Generated ${ROUTES.length} static HTML entry points.`);
