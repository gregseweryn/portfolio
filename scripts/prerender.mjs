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

const PERSON_ENTITY = {
  "@type": "Person",
  "@id": `${ORIGIN}/#person`,
  name: "Grzegorz Seweryn",
  url: `${ORIGIN}/`,
  image: [`${ORIGIN}/grzegorz-seweryn.jpg`, `${ORIGIN}/og-linkedin.png`],
  jobTitle: "Junior UX Researcher & Product Designer",
  description:
    "Junior UX Researcher and Product Designer based in Kraków, Poland, combining empirical mixed-methods social research with end-to-end interface design and design systems.",
  email: "mailto:grzegorz.seweryn99@gmail.com",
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
  sameAs: [
    "https://www.linkedin.com/in/gseweryn/",
    "https://github.com/gregseweryn"
  ],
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

const WEBSITE_ENTITY = {
  "@type": "WebSite",
  "@id": `${ORIGIN}/#website`,
  url: `${ORIGIN}/`,
  name: "Grzegorz Seweryn — Portfolio",
  description:
    "Portfolio of Grzegorz Seweryn, Junior UX Researcher & Product Designer in Kraków. Empirical mixed-methods research, interface design, and motion craft.",
  inLanguage: "en",
  publisher: { "@id": `${ORIGIN}/#person` }
};

function buildJsonLd(route) {
  if (route.noindex) return null;
  const canonicalUrl = `${ORIGIN}${route.canonicalPath}`;
  const graph = [WEBSITE_ENTITY, PERSON_ENTITY];

  if (route.canonicalPath === "/") {
    graph.push({
      "@type": "ProfilePage",
      "@id": `${ORIGIN}/#profilepage`,
      url: `${ORIGIN}/`,
      name: route.title,
      isPartOf: { "@id": `${ORIGIN}/#website` },
      mainEntity: { "@id": `${ORIGIN}/#person` }
    });
  } else if (route.canonicalPath === "/about") {
    graph.push(
      {
        "@type": "ProfilePage",
        "@id": `${canonicalUrl}#webpage`,
        url: canonicalUrl,
        name: route.title,
        description: route.description,
        isPartOf: { "@id": `${ORIGIN}/#website` },
        mainEntity: { "@id": `${ORIGIN}/#person` }
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${ORIGIN}/` },
          { "@type": "ListItem", position: 2, name: "About", item: canonicalUrl }
        ]
      }
    );
  } else if (route.canonicalPath === "/work") {
    graph.push(
      {
        "@type": "CollectionPage",
        "@id": `${canonicalUrl}#webpage`,
        url: canonicalUrl,
        name: route.title,
        description: route.description,
        isPartOf: { "@id": `${ORIGIN}/#website` },
        about: { "@id": `${ORIGIN}/#person` }
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${ORIGIN}/` },
          { "@type": "ListItem", position: 2, name: "Work", item: canonicalUrl }
        ]
      }
    );
  } else if (route.canonicalPath.startsWith("/work/")) {
    graph.push(
      {
        "@type": "Article",
        "@id": `${canonicalUrl}#article`,
        headline: route.articleHeadline || route.title,
        description: route.description,
        url: canonicalUrl,
        inLanguage: "en",
        author: { "@id": `${ORIGIN}/#person` },
        publisher: { "@id": `${ORIGIN}/#person` },
        mainEntityOfPage: { "@type": "WebPage", "@id": canonicalUrl }
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${ORIGIN}/` },
          { "@type": "ListItem", position: 2, name: "Work", item: `${ORIGIN}/work` },
          {
            "@type": "ListItem",
            position: 3,
            name: route.breadcrumbLabel || route.articleHeadline || route.title,
            item: canonicalUrl
          }
        ]
      }
    );
  } else if (route.canonicalPath === "/contact") {
    graph.push(
      {
        "@type": "ContactPage",
        "@id": `${canonicalUrl}#webpage`,
        url: canonicalUrl,
        name: route.title,
        description: route.description,
        isPartOf: { "@id": `${ORIGIN}/#website` },
        mainEntity: { "@id": `${ORIGIN}/#person` }
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${ORIGIN}/` },
          { "@type": "ListItem", position: 2, name: "Contact", item: canonicalUrl }
        ]
      }
    );
  }

  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph });
}

const STATIC_NAV_LINKS = [
  { label: "home", href: "/" },
  { label: "work", href: "/work" },
  { label: "about", href: "/about" },
  { label: "contact", href: "/contact" }
];

function buildHeaderNavHtml(canonicalPath) {
  return STATIC_NAV_LINKS.map((n) => {
    const isCurrent =
      n.href === canonicalPath || (n.href === "/work" && canonicalPath?.startsWith("/work/"));
    return `<a class="nav-link t-micro u-anim" href="${n.href}"${isCurrent ? ' aria-current="page"' : ""}>${n.label}</a>`;
  }).join("");
}

function buildMenuNavHtml(canonicalPath) {
  return STATIC_NAV_LINKS.map((n) => {
    const isCurrent =
      n.href === canonicalPath || (n.href === "/work" && canonicalPath?.startsWith("/work/"));
    return `<a class="t-h1" href="${n.href}"${isCurrent ? ' aria-current="page"' : ""}>${n.label}</a>`;
  }).join("");
}

const STATIC_FOOTER_HTML = `
    <div class="grid footer-cols">
      <div class="footer-block">
        <p class="t-micro footer-block-head">location</p>
        <p class="t-small">Grzegorz Seweryn<br>Kraków, Poland<br><a class="u-anim" href="mailto:grzegorz.seweryn99@gmail.com">grzegorz.seweryn99@gmail.com</a><br><span class="footer-social-links"><a class="u-anim" href="https://www.linkedin.com/in/gseweryn/" target="_blank" rel="noopener noreferrer">linkedin ↗</a><a class="u-anim" href="https://github.com/gregseweryn" target="_blank" rel="noopener noreferrer">github ↗</a></span></p>
      </div>
      <div class="footer-block">
        <p class="t-micro footer-block-head">status</p>
        <p class="t-small">Open to Junior Roles in Kraków, Warsaw, or Remote<br>Seeking my first role in UX Research or Product Design<br><a class="u-anim" href="mailto:grzegorz.seweryn99@gmail.com?subject=CV%20Request%20-%20Grzegorz%20Seweryn">request cv / resume ↗</a></p>
      </div>
      <div class="footer-block">
        <p class="t-micro footer-block-head">pages</p>
        <ul class="footer-nav-list">
          ${STATIC_NAV_LINKS.map((n) => `<li><a class="btn-text t-small u-anim" href="${n.href}">${n.label}</a></li>`).join("")}
        </ul>
      </div>
    </div>
    <div class="grid footer-bottom">
      <p class="footer-honesty t-small">© 2026 Grzegorz Seweryn. All research verified against primary records. Zero cookies or third-party trackers.</p>
      <p class="footer-ver t-micro">kraków 2026</p>
    </div>`;

const ROUTES = [
  {
    outFile: "index.html",
    canonicalPath: "/",
    ogType: "website",
    title: "Grzegorz Seweryn — Junior UX Researcher & Product Designer",
    description:
      "Portfolio of Grzegorz Seweryn, Junior UX Researcher & Product Designer in Kraków. Empirical mixed-methods research, interface design, and motion craft.",
    body: `
      <section class="hero-sec" id="hero" data-surface="sodium">
        <div class="grid" style="padding-inline:0;">
          <h1 class="hero-top-address t-lead" tabindex="-1">
            <span class="hero-address-line">Grzegorz Seweryn</span>
            <span class="hero-address-line">Junior UX Researcher &amp; Product Designer</span>
            <span class="hero-address-line">Kraków, Warsaw, or Remote</span>
          </h1>
          <div class="hero-top-date t-micro tnum">open to first ux role, 2026</div>
        </div>
        <div class="hero-split-wrap t-lead">
          <p>Junior UX researcher and product designer trained in frontline support &amp; Jira bug triage (Lunching, Alior Bank, Warta) and paired with formal degrees in Graphic Design &amp; UX (BA, WSE im. ks. Józefa Tischnera) and Sociology &amp; Data Analysis (MA, Jagiellonian University).</p>
        </div>
      </section>
      <section class="sec" id="featured-work" data-surface="paper">
        <div class="grid">
          <div class="col-full">
            <h2 class="t-h2">Two studies: public-service and mobility research in Kraków, and medication UX in PetCare.</h2>
            <ul>
              <li>
                <h3><a href="/work/krakow-touristification">Kraków Touristification [Who Pays for a Tourist City] — Urban Services &amp; Stakeholder Research (2026)</a></h3>
                <p>Mixed-methods study of stakeholder conflict, user segmentation, and spatial and service friction across Old Town, Kazimierz, and Podgórze (N = 446 residents, 10 interviews), translated into public-service and mobility priorities.</p>
              </li>
              <li>
                <h3><a href="/work/petcare">PetCare [Shared Pet-Care Record] — End-to-End UX Research &amp; Product Design (2026)</a></h3>
                <p>End-to-end UX research and product design project for households managing pet medication together, moving from 4 discovery interviews and 5 moderated usability tests (4/4 severity 3–4 issues fixed) into an 8-dimension state architecture, 14 UI screens, and a clickable HTML prototype.</p>
              </li>
            </ul>
            <p><a href="/work">View all studies</a> · <a href="/about">Experience, tools &amp; education</a> · <a href="/contact">Get in touch</a></p>
          </div>
        </div>
      </section>
      <section class="sec" id="disciplines" data-surface="ink">
        <div class="grid">
          <div class="col-full">
            <h2 class="t-h2 t-paper">Four core capabilities across research, interface design, design systems, and accessibility.</h2>
            <ul>
              <li><strong>UX Research:</strong> In-depth interviews, survey and Likert scale design, moderated think-aloud usability testing, statistical modelling in SPSS and Excel, qualitative coding.</li>
              <li><strong>UX &amp; UI Design:</strong> User journey mapping, information architecture, task flows, Figma prototypes, edge-case and error-recovery states, heuristic evaluation.</li>
              <li><strong>Design Systems:</strong> Semantic color and surface tokens, light and dark polarity parity, typography pairing, component state matrices.</li>
              <li><strong>Accessibility:</strong> WCAG 2.2 AA contrast verification, status clarity without colour alone, touch-target discipline, semantic HTML and reduced motion.</li>
            </ul>
          </div>
        </div>
      </section>
      <section class="sec" id="about" data-surface="sodium">
        <div class="grid">
          <div class="col-full">
            <h2 class="t-h2">Before running formal UX studies, I watched real customers get stuck in banking, insurance, and SaaS interfaces every day.</h2>
            <p>Working on frontline support and operations at Lunching, Alior Bank, and Warta showed me where unclear flows stall customers and drive up support costs, and how to document and track fixes with developers in Jira. Paired with Graphic Design &amp; UX (BA, WSE) and Sociology &amp; Data Analysis (MA, Jagiellonian University).</p>
          </div>
        </div>
      </section>`
  },
  {
    outFile: "work/index.html",
    canonicalPath: "/work",
    ogType: "website",
    title: "UX Research & Design Case Studies — Grzegorz Seweryn",
    description:
      "Selected UX research and product design case studies by Grzegorz Seweryn: Kraków Urban Services & Stakeholder Research (N = 446) and PetCare Medication Coordination.",
    body: `
      <section class="sub-sec" data-surface="sodium">
        <div class="grid">
          <div class="col-full">
            <h1 class="t-h1">Case studies &amp; research.</h1>
            <p class="t-lead">Research and design by Grzegorz Seweryn, with methodology and limits included.</p>
            <article>
              <h2><a href="/work/krakow-touristification">Kraków Touristification [Who Pays for a Tourist City]</a></h2>
              <p>Urban Services &amp; Stakeholder Research, Kraków (2026). Mixed-methods study across Old Town, Kazimierz, and Podgórze: N = 446 verified residents, 10 in-depth interviews, 2 resident segments (R² = 0.80), and 4 public-service and mobility recommendations.</p>
            </article>
            <article>
              <h2><a href="/work/petcare">PetCare [Shared Pet-Care Record]</a></h2>
              <p>End-to-End UX Research &amp; Product Design Case Study (2026). 4 caregiver discovery interviews (E01–E08), 5 moderated think-aloud usability tests (26/35 unassisted, 4/4 sev 3–4 defects resolved), 8-dimension state architecture, Warm Editorial design system, 14 UI screens, and live browser prototype.</p>
            </article>
          </div>
        </div>
      </section>`
  },
  {
    outFile: "work/krakow-touristification/index.html",
    canonicalPath: "/work/krakow-touristification",
    ogType: "article",
    articleHeadline: "Kraków Touristification — Urban Services & Stakeholder Research",
    breadcrumbLabel: "Kraków Touristification",
    title: "Kraków Touristification Study — Grzegorz Seweryn",
    description:
      "Mixed-methods stakeholder and spatial friction study in Kraków (N = 446 residents, 10 interviews), translating user segments into public-service and mobility recommendations.",
    body: `
      <section class="sub-sec" data-surface="paper">
        <div class="grid">
          <div class="col-full">
            <h1 class="t-h1">Kraków Touristification [Who Pays for a Tourist City]</h1>
            <p class="t-lead">Mixed-methods study of stakeholder conflict, user segmentation, and spatial and service friction across Old Town, Kazimierz, and Podgórze (N = 446 verified residents, 10 interviews), translated into public-service and mobility priorities.</p>
            <h2>01. Challenge</h2>
            <p>In 2024 Kraków welcomed 14.7 million visitors and short-term rentals reached ~42% of District I housing stock, while municipal planning still relied on pre-COVID data.</p>
            <h2>02. Solution &amp; Methodology</h2>
            <p>Ran a convergent mixed-methods study pairing a survey of 446 central-district residents with 10 in-depth interviews (45–70 min). Used SPSS regressions (R² = 0.80) and K-means clustering to separate city-wide structural pressures from district-specific friction, then translated findings into resident segments and public-service recommendations.</p>
            <h2>03. Outcome</h2>
            <p>88.1% cited higher rents, 76.8% higher everyday prices, 65.7% lost local shops, and 57.6% harder daily movement, while only 8.5% trusted municipal management. Segmentation split respondents into In Conflict (57.3%) and Reconciled (42.7%), showing home ownership anchors residents (OR = 0.44) while renters absorb displacement, and 9 of 10 interviewees requested short-term rental regulation unprompted.</p>
            <h2>04. Methodological Limits</h2>
            <p>Recruitment via local neighbourhood Facebook groups forms an opportunity sample, so significance tests serve as heuristic guides. The cross-sectional design maps current district gradients and stakeholder priorities rather than longitudinal causality.</p>
            <p><a href="/work">← All studies</a> · <a href="/work/petcare">Next study: PetCare →</a></p>
          </div>
        </div>
      </section>`
  },
  {
    outFile: "work/petcare/index.html",
    canonicalPath: "/work/petcare",
    ogType: "article",
    articleHeadline: "PetCare — Shared Pet-Care Record UX Case Study",
    breadcrumbLabel: "PetCare",
    title: "PetCare UX Research & UI Case Study — Grzegorz Seweryn",
    description:
      "End-to-end UX research and product design case study by Grzegorz Seweryn: 4 caregiver interviews, 5 usability tests (4/4 sev 3-4 fixes), rejected UI flows, and 14 screens.",
    body: `
      <section class="sub-sec" data-surface="paper">
        <div class="grid">
          <div class="col-full">
            <h1 class="t-h1">PetCare [Shared Pet-Care Record]</h1>
            <p class="t-lead">5 moderated think-aloud tests (26/35 unassisted) exposed 1 critical medication-safety error (U-01) and 3 major flow blockers before final UI design across 14 screens and a clickable HTML prototype.</p>
            <h2>01. Challenge</h2>
            <p>Across 4 caregiver IDIs (Marta, Paweł, Karolina, Aneta), morning uncertainty—empty blister, silent chat, fear of double-dosing—was the hardest coordination failure without treating an unlogged slot as an automatic missed dose.</p>
            <h2>02. Solution &amp; Methodology</h2>
            <p>Mapped an E01–E08 evidence chain into an 8-dimension state architecture separating Plan, Report, Observation, Freshness, and Append-Only Amendment, validated in 5 think-aloud usability tests (fixing critical severity-4 defect U-01), and designed in Instrument Serif + Plus Jakarta Sans Light and Dark polarity.</p>
            <h2>03. Outcome &amp; Rejected Variants</h2>
            <p>Resolved all 4 severity 3–4 Round 1 defects (split mixed observation timestamps from dose-given status in U-01, replaced save jargon and low-contrast offline bars in U-03/U-04, and fixed dead-end detail back routes in U-02), verified 5.07:1 minimum WCAG AA contrast, and built a clickable prototype.</p>
            <h2>04. Methodological Limits</h2>
            <p>Discovery (N = 4) and Round 1 low-fi testing (n = 5) relied on a small volunteer sample in single moderated lab sessions, with no longitudinal testing under real domestic stress (morning rush, post-op fatigue, or multi-phone sync conflicts). Shared sync in the HTML prototype is simulated locally, and the final 14-screen UI awaits Round 2 testing.</p>
            <p><a href="/petcare/prototype">Open interactive prototype</a> · <a href="/petcare/design-system">Open Design System board</a> · <a href="/work">All studies</a></p>
          </div>
        </div>
      </section>`
  },
  {
    outFile: "about/index.html",
    canonicalPath: "/about",
    ogType: "profile",
    title: "About Grzegorz Seweryn — UX Researcher & Product Designer",
    description:
      "Background of Grzegorz Seweryn in Kraków: frontline customer support and Jira bug triage (Lunching, Alior Bank, Warta), paired with MA Sociology and BA Graphic Design & UX.",
    body: `
      <section class="sub-sec" data-surface="paper">
        <div class="grid">
          <div class="col-1-5">
            <img src="/grzegorz-seweryn.jpg" alt="Grzegorz Seweryn — Junior UX Researcher and Product Designer in Kraków" width="768" height="1024">
          </div>
          <div class="col-7-12">
            <h1 class="t-h1">Grzegorz Seweryn</h1>
            <p class="t-lead">Junior UX Researcher &amp; Product Designer, Kraków, Poland</p>
            <p>I am Grzegorz, based in Kraków, looking for my first role in UX Research or Product Design. Before moving into dedicated UX case studies, I worked on the frontline of commercial products at Lunching, Alior Bank, and Warta, observing where real users stall and generate support costs, reproducing UI bugs in Jira, and tracking fixes with developers.</p>
            <p>My formal education pairs that operational view with interface craft and research rigour: a BA in Graphic Design and UX at WSE im. ks. Józefa Tischnera and an MA in Sociology (Data Analysis &amp; Social Research) at Jagiellonian University.</p>
            <h2>Experience [Frontline &amp; Ops]</h2>
            <ul>
              <li><strong>Lunching — Customer Support:</strong> Frontline user support &amp; Jira bug triage, reproducing recurring SaaS UI issues and tracking fixes with developers.</li>
              <li><strong>Alior Bank — Customer Support:</strong> Retail banking client support guiding customers through digital procedures and identity steps where unclear flows caused drop-offs.</li>
              <li><strong>Warta — Insurance Data Operations:</strong> Policy data processing, accuracy verification, and administrative edge-case resolution.</li>
            </ul>
            <h2>Education</h2>
            <ul>
              <li><strong>MA — Jagiellonian University:</strong> Sociology [Data Analysis &amp; Social Research] — Empirical methods, surveys (N = 446), IDI, SPSS.</li>
              <li><strong>BA — WSE im. ks. Józefa Tischnera:</strong> Graphic Design &amp; UX — Typography, interface design, prototyping.</li>
            </ul>
            <h2>Methods &amp; Toolkit</h2>
            <p>In-depth interviews, Likert survey design, moderated think-aloud usability testing, SPSS and Excel statistical modelling, reflexive thematic analysis, heuristic evaluation, KLM-GOMS, WCAG 2.2 AA audits, Figma prototypes, design tokens, Jira, HTML, CSS, and TypeScript.</p>
            <p><a href="/work">Explore both case studies</a> · <a href="/contact">Get in touch</a></p>
          </div>
        </div>
      </section>`
  },
  {
    outFile: "contact/index.html",
    canonicalPath: "/contact",
    ogType: "website",
    title: "Contact Grzegorz Seweryn — UX & Product Design Roles",
    description:
      "Contact Grzegorz Seweryn for junior UX Research or Product Design roles in Kraków, Warsaw, or Remote. View LinkedIn, GitHub, or send an inquiry.",
    body: `
      <section class="sub-sec" data-surface="sodium">
        <div class="grid">
          <div class="col-full">
            <h1 class="t-h1">Looking for my first UX role.</h1>
            <p class="t-lead">Grzegorz Seweryn — Open to entry-level and junior UX Research or Product Design positions in Kraków, Warsaw, or Remote.</p>
            <p>Email: <a href="mailto:grzegorz.seweryn99@gmail.com">grzegorz.seweryn99@gmail.com</a> · <a href="https://www.linkedin.com/in/gseweryn/" rel="noopener noreferrer">LinkedIn</a> · <a href="https://github.com/gregseweryn" rel="noopener noreferrer">GitHub</a></p>
          </div>
        </div>
      </section>`
  },
  {
    outFile: "404.html",
    canonicalPath: null,
    ogType: "website",
    noindex: true,
    title: "404 — Page Not Found — Grzegorz Seweryn",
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
    /<meta\s+property="og:type"\s+content="[^"]*">/i,
    `<meta property="og:type" content="${escHtml(route.ogType || "website")}">`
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

  const jsonLd = buildJsonLd(route);
  if (jsonLd) {
    out = out.replace(
      /<script\s+type="application\/ld\+json"\s+id="structured-data">[\s\S]*?<\/script>/i,
      `<script type="application/ld+json" id="structured-data">\n  ${jsonLd}\n  </script>`
    );
  } else {
    out = out.replace(
      /<script\s+type="application\/ld\+json"\s+id="structured-data">[\s\S]*?<\/script>\s*/i,
      ""
    );
  }

  if (route.noindex) {
    out = out.replace("</head>", `  <meta name="robots" content="noindex">\n</head>`);
  }

  out = out.replace(
    /<nav class="main-nav" aria-label="Main navigation" id="header-nav"><\/nav>/i,
    `<nav class="main-nav" aria-label="Main navigation" id="header-nav">${buildHeaderNavHtml(route.canonicalPath)}</nav>`
  );
  out = out.replace(
    /<nav class="menu-overlay-links col-full" aria-label="Mobile navigation" id="menu-nav"><\/nav>/i,
    `<nav class="menu-overlay-links col-full" aria-label="Mobile navigation" id="menu-nav">${buildMenuNavHtml(route.canonicalPath)}</nav>`
  );
  out = out.replace(
    /<footer class="site-footer" role="contentinfo" data-surface="ink" id="site-footer"><\/footer>/i,
    `<footer class="site-footer" role="contentinfo" data-surface="ink" id="site-footer">${STATIC_FOOTER_HTML}\n  </footer>`
  );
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
