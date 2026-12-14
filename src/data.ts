import krakowCoverImg from "./assets/images/krakow-cover.svg";
import petcareMockupImg from "./assets/images/petcare-iphone-mockup.webp";

export interface CapabilityCard {
  id: string;
  label: string;
  bg: string;
  fg: string;
  desc: string;
  methods: string[];
}

export interface Discipline {
  id: DisciplineId;
  label: string;
  bg: string;
  fg: string;
  chipBg: string;
  chipFg: string;
  desc: string;
  methods: string[];
}

export interface ProjectItem {
  id: string;
  title: string;
  client: string;
  year: string;
  discipline: DisciplineId;
  capabilities?: DisciplineId[];
  role: string;
  tools: string;
  proofMetrics?: string[];
  summary: string;
  challenge: string;
  solution: string;
  outcome: string;
  limits?: string;
  url?: string;
  secondaryUrl?: string;
  secondaryLabel?: string;
  researchBoardUrl?: string;
  researchBoardLabel?: string;
  image?: string;
  accentPal: [string, string, string, string];
  featured?: boolean;
  custom?: boolean;
}

export interface ProcessStage {
  id: string;
  num: string;
  title: string;
  subtitle: string;
  duration: string;
  items: {
    step: string;
    title: string;
    detail: string;
    discipline: DisciplineId;
    projectId: string;
  }[];
}

export interface ToolkitGroup {
  id: string;
  num: string;
  label: string;
  summary: string;
  items: string[];
}

export interface WorkingPrinciple {
  num: string;
  title: string;
  body: string;
}

export interface WorkExperienceItem {
  period: string;
  role: string;
  place: string;
}

export const TOKENS = {
  sodium: "#B8F2D6",
  ink: "#0A0A0A",
  paper: "#F5FBF8",
  blue: "#1456D1",
  pink: "#D94E8F",
  green: "#0F8B5F",
  lavender: "#8B72EE",
  coral: "#FF5A5A",
  mint: "#6EE7B7"
} as const;

export const PORTFOLIO_META = {
  name: "GRZEGORZ SEWERYN",
  shortName: "Grzegorz Seweryn",
  role: "Junior UX Researcher & Product Designer",
  city: "Kraków, Poland",
  availability: "Open to Junior Roles in Kraków, Warsaw, or Remote",
  email: "grzegorz.seweryn99@gmail.com",
  linkedin: "https://www.linkedin.com/in/gseweryn/",
  github: "https://github.com/gregseweryn",
  edition: "portfolio 2026",
  surveyCount: 446,
  interviewsCount: 14,
  petcareScreens: 14
};

export const PORTRAIT_IMAGE = "/grzegorz-seweryn.jpg";

export const NAV_ITEMS = [
  { label: "home", href: "/" },
  { label: "work", href: "/work" },
  { label: "about", href: "/about" },
  { label: "contact", href: "/contact" }
];

export type DisciplineId = "research" | "design";

export const CAPABILITIES: CapabilityCard[] = [
  {
    id: "research",
    label: "ux research",
    bg: "#D94E8F",
    fg: "#0A0A0A",
    desc: "Asking unbiased questions, observing real behaviour, and turning evidence into clear priorities.",
    methods: [
      "In-depth interviews and participant screening",
      "Survey design, scales, and reliability checks",
      "Moderated think-aloud usability testing",
      "Statistical modelling in SPSS and Excel",
      "Qualitative coding and mixed-methods synthesis"
    ]
  },
  {
    id: "design",
    label: "ux & ui design",
    bg: "#6EE7B7",
    fg: "#0A0A0A",
    desc: "Structuring user journeys, flows, and interfaces around real edge cases and everyday use.",
    methods: [
      "User journey and process mapping",
      "Information architecture and task flows",
      "Wireframes and interactive Figma prototypes",
      "Edge-case, offline, and error-recovery states",
      "Heuristic evaluation and KLM-GOMS modelling"
    ]
  },
  {
    id: "systems",
    label: "design systems",
    bg: "#8B72EE",
    fg: "#0A0A0A",
    desc: "Documenting color tokens, typography, and component states so light and dark interfaces stay consistent.",
    methods: [
      "Semantic color and surface tokens",
      "Light and dark polarity parity",
      "Typography pairing and scale hierarchy",
      "Component state matrices and status rules",
      "Interactive HTML, CSS, and TypeScript specs"
    ]
  },
  {
    id: "a11y",
    label: "accessibility",
    bg: "#1456D1",
    fg: "#FFFFFF",
    desc: "Checking contrast, language clarity, touch targets, and reduced motion as part of normal design craft.",
    methods: [
      "WCAG 2.2 AA contrast verification",
      "Status clarity without relying on color alone",
      "Touch-target and keyboard focus discipline",
      "Plain-language error and microcopy review",
      "Reduced-motion support and semantic HTML"
    ]
  }
];

export const DISCIPLINES: Discipline[] = [
  {
    id: "research",
    label: "ux research",
    bg: "#D94E8F",
    fg: "#0A0A0A",
    chipBg: "#D94E8F",
    chipFg: "#0A0A0A",
    desc: "Asking unbiased questions, observing real behaviour, and turning evidence into clear priorities.",
    methods: [
      "In-depth interviews and participant screening",
      "Survey design, scales, and reliability checks",
      "Moderated think-aloud usability testing",
      "Statistical modelling in SPSS and Excel",
      "Qualitative coding and mixed-methods synthesis"
    ]
  },
  {
    id: "design",
    label: "ux & ui design",
    bg: "#6EE7B7",
    fg: "#0A0A0A",
    chipBg: "#0F8B5F",
    chipFg: "#FFFFFF",
    desc: "Structuring user journeys, flows, design systems, and accessible interfaces around real edge cases.",
    methods: [
      "User journey and process mapping",
      "Information architecture and task flows",
      "Wireframes and interactive Figma prototypes",
      "Design systems, color tokens, and light/dark UI",
      "WCAG 2.2 AA contrast and edge-state coverage"
    ]
  }
];

export const DEFAULT_PROJECTS: ProjectItem[] = [
  {
    id: "krakow-touristification",
    title: "Kraków Touristification [Who Pays for a Tourist City]",
    client: "Urban Services & Stakeholder Research, Kraków",
    year: "2026",
    discipline: "research",
    role: "Sole Researcher: Study Design, Fieldwork, SPSS & Qualitative Synthesis [Jagiellonian University MA Project]",
    tools: "Mixed-Methods Survey [N = 446], 10 IDIs, K-Means Segmentation, SPSS, Thematic Coding",
    proofMetrics: ["N = 446 residents", "10 IDIs", "2 user segments", "R² = 0.80"],
    summary: "Mixed-methods study of stakeholder conflict, user segmentation, and spatial and service friction across Old Town, Kazimierz, and Podgórze (N = 446 residents, 10 interviews), translated into public-service and mobility priorities.",
    challenge: "In 2024 Kraków welcomed 14.7 million visitors and short-term rentals reached ~42% of District I housing stock, while municipal planning still relied on pre-COVID data. Permanent residents lacked current empirical evidence to prioritize housing, daily mobility, and street-level service interventions.",
    solution: "Ran a convergent mixed-methods study pairing a survey of 446 verified central-district residents with 10 in-depth interviews (45–70 min each). Used SPSS regressions (R² = 0.80) and K-means clustering to separate city-wide structural pressures from district-specific friction, then synthesized interview transcripts into resident segments and actionable public-service recommendations.",
    outcome: "Residents converged on economic costs over noise: 88.1% cited higher rents, 76.8% higher everyday prices, 65.7% lost local shops, and 57.6% harder daily movement, while only 8.5% trusted municipal management. Segmentation split respondents into In Conflict (57.3%, 27.1% considering leaving) and Reconciled (42.7%, 1.6%), showing that home ownership anchors residents (OR = 0.44) while renters absorb displacement, and 9 of 10 interviewees requested short-term rental regulation unprompted.",
    limits: "Recruitment via local neighbourhood Facebook groups forms an opportunity sample, so significance tests serve as heuristic guides. The cross-sectional design maps current district gradients and stakeholder priorities rather than longitudinal causality.",
    image: krakowCoverImg,
    accentPal: ["#D873B3", "#2370E8", "#0A0A0A", "#FFFFFF"],
    featured: true
  },
  {
    id: "petcare",
    title: "PetCare [Shared Pet-Care Record]",
    client: "End-to-End Case Study [UX Research & Product Design]",
    year: "2026",
    discipline: "design",
    role: "Sole Researcher & Product Designer [Discovery IDI, Usability Testing, IA, Warm Editorial UI]",
    tools: "4 IDIs, 5 Usability Tests, State Architecture, Figma, Interactive HTML/JS Prototype",
    proofMetrics: ["4 IDIs", "5 usability tests [26/35]", "4/4 sev 3-4 fixed", "14 UI screens"],
    summary: "An end-to-end UX research and product design project for households managing pet medication together, moving from 4 discovery interviews and 5 moderated usability tests into an explicit state architecture and Warm Editorial design system.",
    challenge: "When several people medicate a pet, a simple reminder answers only half the question. Across 4 caregiver IDIs, the hardest moment was morning uncertainty [empty blister, silent WhatsApp, fear of double-dosing] without treating an unlogged entry as an automatic missed dose.",
    solution: "Ran 4 discovery interviews [E01–E08 evidence chain], designed an 8-dimension state architecture [Plan vs Report vs Observation vs Freshness vs Append-Only Amendment], validated low-fi flows in 5 think-aloud sessions [26/35 unassisted, fixing critical U-01 status confusion], and designed the final UI [Warm Editorial Light & Dark] with a live browser prototype.",
    outcome: "Resolved all 4 critical and major Round 1 defects [U-01..U-04] before shipping 14 screens [Instrument Serif + Plus Jakarta Sans], a documented Warm Editorial Design System board, and a clickable 10-view browser prototype covering onboarding, reporting, observations, offline recovery, and vet summary.",
    limits: "Discovery [N = 4] and Round 1 low-fi testing [n = 5] relied on a small volunteer sample in single moderated lab sessions. We have not run longitudinal testing under real domestic stress [morning rush, multi-day post-op fatigue, or concurrent multi-phone sync]. Shared sync in the HTML prototype is simulated locally without a live backend, and the final 14-screen UI awaits a second round of participant testing.",
    url: "/petcare/prototype",
    secondaryUrl: "https://www.figma.com/design/AIuCtCLcsTiQYPGS9C81sb/PetCare?node-id=269-4528",
    secondaryLabel: "inspect in figma ↗",
    researchBoardUrl: "https://www.figma.com/board/J4DQBh1Y1qsfWurfPOn6MR/Research-for-PetCare-App?node-id=0-1&t=Dn7f7aNNtw3TEdZB-1",
    researchBoardLabel: "figjam research board ↗",
    image: petcareMockupImg,
    accentPal: ["#0F8B5F", "#8B72EE", "#0A0A0A", "#F5FBF8"],
    featured: true
  }
];

export const PROCESS_STAGES: ProcessStage[] = [
  {
    id: "p1",
    num: "01",
    title: "understand the problem first",
    subtitle: "research, segmentation & friction patterns",
    duration: "stage 01: discovery",
    items: [
      { step: "01.1", title: "stakeholder interviews & surveys", detail: "isolating where users lose time, trust, or access before drawing screens", discipline: "research", projectId: "krakow-touristification" },
      { step: "01.2", title: "segmentation & mixed-methods synthesis", detail: "pairing N=446 quantitative clusters with 10 qualitative interviews", discipline: "research", projectId: "krakow-touristification" }
    ]
  },
  {
    id: "p2",
    num: "02",
    title: "connect findings to concrete ui",
    subtitle: "architecture, flows & design systems",
    duration: "stage 02: synthesis & design",
    items: [
      { step: "02.1", title: "clearer flows & explicit states", detail: "translating caregiver mental models into unambiguous reporting states", discipline: "design", projectId: "petcare" },
      { step: "02.2", title: "warm editorial system & prototype", detail: "building light-first onboarding, light/dark modes, and live HTML flow", discipline: "design", projectId: "petcare" }
    ]
  },
  {
    id: "p3",
    num: "03",
    title: "check what the result tells us",
    subtitle: "measurement, testing & honest limits",
    duration: "stage 03: validation",
    items: [
      { step: "03.1", title: "sample boundaries & heuristic scope", detail: "stating opportunity-sample boundaries and cross-sectional limits openly", discipline: "research", projectId: "krakow-touristification" },
      { step: "03.2", title: "transparent caveats & next tests", detail: "separating participant evidence from interpretation and stating limits openly", discipline: "design", projectId: "petcare" }
    ]
  }
];

export const WORK_EXPERIENCE: WorkExperienceItem[] = [
  {
    period: "Lunching — Customer Support",
    role: "Frontline user support & Jira bug triage",
    place: "kraków: handled live SaaS user friction, reproduced recurring UI bugs, and escalated structured Jira tickets directly through engineering fixes"
  },
  {
    period: "Alior Bank — Customer Support",
    role: "Retail banking client support",
    place: "kraków: guided customers through digital banking and identity procedures where unclear flows caused drop-offs and support calls"
  },
  {
    period: "Warta — Insurance Data Operations",
    role: "Policy data processing & quality control",
    place: "kraków: audited structured insurance records, caught data discrepancies, and resolved administrative edge cases"
  }
];

export const TOOLKIT_GROUPS: ToolkitGroup[] = [
  {
    id: "research",
    num: "01",
    label: "research",
    summary: "asking unbiased questions and gathering structured evidence",
    items: [
      "In-depth interviews and guide authoring",
      "Survey and Likert scale design",
      "Participant recruitment and screening",
      "Moderated think-aloud usability testing"
    ]
  },
  {
    id: "design",
    num: "02",
    label: "ux & ui design",
    summary: "turning findings into clear journeys and calm interfaces",
    items: [
      "User journey and process mapping",
      "Information architecture and task flows",
      "Wireframes and interactive Figma prototypes",
      "Design systems, color tokens, and typography"
    ]
  },
  {
    id: "analysis",
    num: "03",
    label: "analysis & a11y",
    summary: "separating signal from noise across data and screens",
    items: [
      "SPSS and Excel statistical modelling",
      "Reflexive thematic analysis and coding",
      "Heuristic evaluation and KLM-GOMS modelling",
      "WCAG 2.2 AA contrast and touch-target audits"
    ]
  },
  {
    id: "workflow",
    num: "04",
    label: "workflow & tooling",
    summary: "collaborating with product teams and building live artifacts",
    items: [
      "Jira bug triage and Miro synthesis boards",
      "HTML, CSS, and TypeScript prototyping",
      "GitHub and open-source tool evaluation",
      "AI-assisted research and MCP workflows"
    ]
  }
];

export const WORKING_PRINCIPLES: WorkingPrinciple[] = [
  {
    num: "01",
    title: "understand the problem first",
    body: "start with interviews and structured data before drawing screens, so every product decision rests on user behaviour rather than personal taste."
  },
  {
    num: "02",
    title: "connect findings to concrete ui",
    body: "the best insight changes the product itself: a clearer state label, a safer return route, a stripped-back step, or a more honest explanation."
  },
  {
    num: "03",
    title: "check what the result actually tells us",
    body: "separate participant evidence from own interpretation, and distinguish a clickable prototype from a shipped system. when sample limits remain, state them openly."
  }
];

export const EXPERIENCE_LIST = [
  { period: "MA — Jagiellonian University", role: "Sociology [Data Analysis & Social Research]", place: "Kraków — Empirical methods, surveys (N = 446), IDI, SPSS" },
  { period: "BA — WSE im. ks. Józefa Tischnera", role: "Graphic Design & UX", place: "Kraków — Typography, interface design, prototyping" }
];

export const HERO_CYCLE = [
  { desktop: "SEWERYN", mobile: ["SEWERYN"], caption: "[click/tap or move cursor]" },
  { desktop: "RESEARCH", mobile: ["RESEARCH"], caption: "empirical mixed-methods research & synthesis" },
  { desktop: "DESIGN", mobile: ["DESIGN"], caption: "interface architecture, systems & evidence-led ui" }
];

export const COPY = {
  siteTitleSuffix: " — Grzegorz Seweryn",
  homeTitle: "Grzegorz Seweryn — Junior UX Researcher & Product Designer",
  heroH1: "Grzegorz Seweryn [Junior UX Researcher and Product Designer based in Kraków, Poland].",
  heroAddress: ["Grzegorz Seweryn", "Junior UX Researcher & Product Designer", "Kraków, Warsaw, or Remote"],
  heroDate: "open to first ux role, 2026",
  heroSplit: [
    { left: "", right: "junior ux researcher and product designer" },
    { left: "trained in frontline support & jira triage", right: "at lunching, alior bank, and warta" },
    { left: "GRZEGORZ SEWERYN", right: "" },
    { left: "paired with graphic design & data analysis", right: "at wse and jagiellonian university" },
    { left: "turning live user friction and mixed methods", right: "into clearer interfaces and systems" }
  ],
  heroFinal: "with methodology and limits included.",
  aboutLead: "Before running formal UX studies, I watched real customers get stuck in banking, insurance, and SaaS interfaces every day.",
  aboutP1: "Working on frontline support and operations at Lunching, Alior Bank, and Warta showed me where unclear flows stall customers and drive up support costs. At Lunching I reproduced recurring interface errors, wrote structured tickets in Jira, and followed fixes through with developers.",
  aboutP2: "That operational triage sits beside formal degrees in Graphic Design & UX (BA, WSE) and Sociology & Data Analysis (MA, Jagiellonian University), shown in two case studies: stakeholder and mobility research in Kraków (N = 446 + 10 IDIs) and shared medication UX in PetCare.",
  disciplinesLead: "Four core capabilities across research, interface design, design systems, and accessibility.",
  featuredLead: "Two studies: public-service and mobility research in Kraków, and medication UX in PetCare.",
  processLead: "Understand the problem first, connect findings to concrete UI, and check what the result actually tells us.",
  honesty: "© 2026 Grzegorz Seweryn. All research verified against primary records. Zero cookies or third-party trackers."
};

export const KRAKOW_THESIS_DATA = {
  metrics: [
    { label: "survey corpus", value: "N = 446", note: "Old Town, Kazimierz & Podgórze" },
    { label: "in-depth interviews", value: "10 IDIs", note: "45–70 min, 11 themes" },
    { label: "cost index α", value: "0.92", note: "highest agreement on rents (88.1%)" },
    { label: "ols fit", value: "R² = 0.80", note: "N = 428, costs β = -0.52" }
  ],
  costItems: [
    { code: "C4", label: "Tourism drives up rents", n: 444, mean: 4.39, agreePct: 88.1, disagreePct: 1.4 },
    { code: "C3", label: "Tourism drives up the price of everyday services", n: 439, mean: 4.15, agreePct: 76.8, disagreePct: 4.3 },
    { code: "C5", label: "Everyday shops are displaced by tourist businesses", n: 440, mean: 3.81, agreePct: 65.7, disagreePct: 14.5 },
    { code: "C7", label: "The district is over-exploited by tourism", n: 441, mean: 3.59, agreePct: 56.7, disagreePct: 18.6 },
    { code: "C6", label: "Getting around day to day has become harder", n: 436, mean: 3.56, agreePct: 57.6, disagreePct: 17.2 },
    { code: "C8", label: "The district is turning into an attraction, not a place to live", n: 442, mean: 3.52, agreePct: 54.5, disagreePct: 23.5 },
    { code: "C2", label: "Public space is no longer freely accessible", n: 440, mean: 3.49, agreePct: 53.0, disagreePct: 23.0 },
    { code: "C1", label: "Tourist noise disrupts sleep or rest", n: 441, mean: 3.19, agreePct: 39.2, disagreePct: 29.5 },
    { code: "C9", label: "A sense of being a stranger in my own neighbourhood", n: 440, mean: 3.08, agreePct: 39.1, disagreePct: 32.5 }
  ],
  benefitItems: [
    { code: "D4", label: "Tourism creates jobs and earning opportunities", n: 433, mean: 3.41, agreePct: 48.7 },
    { code: "D1", label: "Better cultural and entertainment offer", n: 430, mean: 3.05, agreePct: 37.0 },
    { code: "D5", label: "Tourists bring life and energy to the area", n: 430, mean: 2.89, agreePct: 28.8 },
    { code: "D3", label: "Pride in living somewhere people want to visit", n: 434, mean: 2.83, agreePct: 26.3 },
    { code: "D2", label: "Better-kept, more attractive public space", n: 437, mean: 2.59, agreePct: 22.0 },
    { code: "D6", label: "Better urban infrastructure", n: 428, mean: 2.52, agreePct: 16.6 }
  ],
  registers: [
    { code: "C4", label: "Tourism drives up rents", register: "city-wide", means: [4.43, 4.45, 4.30], epsilonSq: 0.003, p: 0.193 },
    { code: "E2", label: "Short-term rental is a serious problem in my area", register: "city-wide", means: [4.01, 3.99, 3.76], epsilonSq: 0.010, p: 0.044 },
    { code: "F1", label: "The city manages tourism growth effectively", register: "city-wide", means: [1.99, 2.11, 2.24], epsilonSq: 0.003, p: 0.189 },
    { code: "C8", label: "The district is turning into an attraction, not a place to live", register: "graded", means: [3.93, 3.79, 2.79], epsilonSq: 0.148, p: 0.001 },
    { code: "C1", label: "Tourist noise disrupts sleep or rest", register: "graded", means: [3.31, 3.77, 2.47], epsilonSq: 0.177, p: 0.001 }
  ],
  olsTerms: [
    { term: "Perceived costs", estimate: -0.520, ciLow: -0.582, ciHigh: -0.445, p: 0.0, sig: true },
    { term: "Perceived benefits", estimate: 0.462, ciLow: 0.401, ciHigh: 0.523, p: 0.0, sig: true },
    { term: "District: Podgórze", estimate: -0.119, ciLow: -0.235, ciHigh: -0.003, p: 0.0436, sig: true },
    { term: "Owns their home", estimate: 0.048, ciLow: -0.051, ciHigh: 0.147, p: 0.3381, sig: false },
    { term: "District: Kazimierz", estimate: -0.042, ciLow: -0.142, ciHigh: 0.059, p: 0.4159, sig: false },
    { term: "Years in the district", estimate: -0.017, ciLow: -0.070, ciHigh: 0.035, p: 0.5165, sig: false },
    { term: "Age", estimate: 0.008, ciLow: -0.051, ciHigh: 0.067, p: 0.8016, sig: false },
    { term: "Gender: woman", estimate: 0.003, ciLow: -0.086, ciHigh: 0.092, p: 0.9502, sig: false },
    { term: "Works in tourism", estimate: 0.001, ciLow: -0.149, ciHigh: 0.151, p: 0.9903, sig: false }
  ],
  logitTerms: [
    { term: "Perceived costs", estimate: 5.538, ciLow: 2.784, ciHigh: 11.015, p: 0.0, sig: true },
    { term: "District: Podgórze", estimate: 2.425, ciLow: 1.087, ciHigh: 5.411, p: 0.0305, sig: true },
    { term: "Years in the district", estimate: 1.450, ciLow: 1.001, ciHigh: 2.102, p: 0.0496, sig: true },
    { term: "Works in tourism", estimate: 1.350, ciLow: 0.583, ciHigh: 3.128, p: 0.4838, sig: false },
    { term: "Age", estimate: 1.292, ciLow: 0.860, ciHigh: 1.939, p: 0.2170, sig: false },
    { term: "Gender: woman", estimate: 1.283, ciLow: 0.683, ciHigh: 2.410, p: 0.4376, sig: false },
    { term: "District: Kazimierz", estimate: 1.089, ciLow: 0.532, ciHigh: 2.228, p: 0.8157, sig: false },
    { term: "Perceived benefits", estimate: 0.543, ciLow: 0.340, ciHigh: 0.868, p: 0.0107, sig: true },
    { term: "Owns their home", estimate: 0.441, ciLow: 0.201, ciHigh: 0.970, p: 0.0417, sig: true }
  ],
  clusters: [
    { name: "In conflict", n: 251, sharePct: 57.3, costs: 4.26, benefits: 2.32, consideringMovePct: 27.1 },
    { name: "Reconciled", n: 187, sharePct: 42.7, costs: 2.82, benefits: 3.63, consideringMovePct: 1.6 }
  ],
  respondents: [
    { name: "Hanna", district: "Old Town", note: "6y, owner, decided to leave" },
    { name: "Stefania", district: "Old Town", note: "lifelong, 70+, owner" },
    { name: "Marian", district: "Old Town", note: "5th gen, restaurateur" },
    { name: "Dorota", district: "Kazimierz", note: "8y, owner, considering" },
    { name: "Kinga", district: "Kazimierz", note: "4y, student, renter" },
    { name: "Adam", district: "Kazimierz", note: "20y, architect, owner" },
    { name: "Natalia", district: "Podgórze", note: "15y, teacher, councillor" },
    { name: "Paweł", district: "Podgórze", note: "7y, hospitality, renter" },
    { name: "Bartek", district: "Podgórze", note: "12y, IT, owner" },
    { name: "Damian", district: "Central", note: "mobile boundary case" }
  ],
  themes: [
    { code: "T1", label: "A building without neighbours", origin: "deductive", intensity: [2, 2, 2, 2, 1, 2, 1, 1, 1, 1] },
    { code: "T2", label: "A night that isn't ours", origin: "deductive", intensity: [2, 2, 1, 2, 1, 2, 1, 0, 0, 0] },
    { code: "T3", label: "The infrastructure of everyday life", origin: "deductive", intensity: [2, 2, 1, 1, 2, 1, 1, 1, 2, 2] },
    { code: "T4", label: "From home to stage set", origin: "deductive", intensity: [2, 2, 1, 2, 0, 2, 1, 1, 1, 0] },
    { code: "T5", label: "Benefits, and who gets them", origin: "deductive", intensity: [0, 0, 2, 1, 2, 1, 1, 2, 1, 1] },
    { code: "T6", label: "Authority without trust", origin: "deductive", intensity: [1, 2, 1, 1, 0, 2, 2, 1, 1, 1] },
    { code: "T6a", label: "Regulate short-term rental (9/10 unprompted)", origin: "deductive", intensity: [1, 1, 1, 1, 1, 1, 1, 1, 1, 0] },
    { code: "T7", label: "Adaptive strategies", origin: "inductive", intensity: [2, 2, 1, 1, 1, 1, 0, 0, 0, 0] },
    { code: "T8", label: "The horizon of leaving", origin: "inductive", intensity: [2, 0, 0, 1, 1, 1, 0, 1, 1, 0] },
    { code: "T9", label: "I'm not against tourists", origin: "inductive", intensity: [1, 2, 1, 1, 1, 1, 1, 1, 0, 1] },
    { code: "T10", label: "Gradient and anticipation", origin: "inductive", intensity: [0, 0, 0, 1, 0, 1, 2, 1, 2, 0] }
  ],
  quotes: [
    {
      category: "Everyday Retail Displacement — Podgórze",
      pl: "“To dosłownie boli, jak idziesz po chleb i widzisz, że już nie ma sklepu z chlebem.”",
      en: "“It genuinely hurts when you go out for bread and find the bread shop is not there any more.”",
      author: "Bartek, Podgórze, 12 years resident"
    },
    {
      category: "Loss of Domesticity — Kazimierz",
      pl: "“Kazimierz jest sceną, mieszkańcy są statystami, turyści są publicznością.”",
      en: "“Kazimierz is a stage. The residents are the extras, the tourists are the audience.”",
      author: "Adam, Kazimierz, architect, 20 years resident"
    },
    {
      category: "Distrust of Municipality — Old Town",
      pl: "“Władze miasta sprzedały moją dzielnicę turystom.”",
      en: "“The city authorities sold my district to the tourists.”",
      author: "Stefania, Old Town, lifelong resident"
    },
    {
      category: "System vs Visitors — Old Town",
      pl: "“To nie jest wina turystów (...) To jest wina tych, którzy zezwolili.”",
      en: "“It is not the tourists' fault... It is the fault of the people who allowed it.”",
      author: "Stefania, Old Town"
    }
  ],
  jointDisplay: [
    { dimension: "Housing & short-term rental", quant: "C4 rents 4.39 (88.1% agree), uniform across districts (p = 0.193)", qual: "T1 – a building without neighbours", status: "full", note: "Interviews explain the mechanism behind the survey consensus" },
    { dimension: "Noise & night economy", quant: "C1 graded: Kazimierz 3.77 / Old Town 3.31 / Podgórze 2.47 (ε² = 0.177)", qual: "T2 – a night that isn't ours", status: "full", note: "Identical spatial gradient in both strands" },
    { dimension: "Everyday infrastructure", quant: "C3 services 4.15 (76.8%); C5 shops displaced 3.81 (65.7%)", qual: "T3 – the infrastructure of everyday life", status: "full", note: "Direct convergence on daily living costs" },
    { dimension: "Domesticity & identity", quant: "C8 attraction, not home: 3.93 / 3.79 / 2.79 (ε² = 0.148)", qual: "T4 – from home to stage set", status: "full", note: "Qualitative metaphors name what the scale measures" },
    { dimension: "Benefits", quant: "Benefit index 2.87; highest D4 jobs 3.41 (48.7%)", qual: "T5 – benefits are positional", status: "partial", note: "Survey shows how much; interviews show who benefits and why" },
    { dimension: "Institutions & agency", quant: "F1 trust 1.99–2.24 (p = 0.189); only 8.5% trust city management", qual: "T6 – 9 of 10 call for STR regulation unprompted", status: "full", note: "Shared institutional distrust across all districts" },
    { dimension: "Intention to leave", quant: "Logit: costs OR 5.54, tenure OR 1.45, ownership OR 0.44", qual: "T8 – anchored interviewees are owner-pensioners & rooted families", status: "tension", note: "Divergence resolved: property ownership, not tenure, anchors residents" },
    { dimension: "Internal differentiation", quant: "Typology k = 2: In conflict 57.3% / Reconciled 42.7%", qual: "Interview portraits map onto both poles", status: "full", note: "Polarised attitudes refute a single uniform attitude stage across residents" }
  ],
  personas: [
    {
      code: "archetype 01",
      name: "hanna / dorota",
      cluster: "in conflict [57.3%]",
      avatar: {
        pal: ["#D94E8F", "#B8F2D6", "#0A0A0A", "#FFFFFF"],
        rows: [
          "0000000000000000",
          "0000022222200000",
          "0000222222220000",
          "0002221111222000",
          "0002211111122000",
          "0002112212212000",
          "0002113212312000",
          "0002111111112000",
          "0002111221112000",
          "0002211111122000",
          "0002221221222000",
          "0000221111220000",
          "0000001111000000",
          "0000221111220000",
          "0002222222222000",
          "0022222222222200"
        ]
      },
      context: "central tenant or owner [6-8y in old town / kazimierz]. lives inside dense short-term rental turnover [T1 = 2] and night-economy noise [kazimierz C1 mean 3.77].",
      goals: [
        "predictable quiet hours and intact neighbour ties",
        "everyday shops and services instead of souvenir turnover"
      ],
      frustrations: [
        "district feels like a stage set [C8: 3.93 old town / 3.79 kazimierz]",
        "27.1% in this cluster are actively considering moving out"
      ],
      quote: "“it genuinely hurts when you go out for bread and find the bread shop is not there any more.” [bartek, podgórze]"
    },
    {
      code: "archetype 02",
      name: "stefania",
      cluster: "anchored owner [logit OR = 0.44]",
      avatar: {
        pal: ["#B8F2D6", "#1456D1", "#0A0A0A", "#FFFFFF"],
        rows: [
          "0000003333000000",
          "0000033333300000",
          "0000333333330000",
          "0000331111330000",
          "0000311111130000",
          "0000122112210000",
          "0000123223210000",
          "0000122112210000",
          "0000111111110000",
          "0000011221100000",
          "0000001111000000",
          "0000022112200000",
          "0000222332220000",
          "0002222222222000",
          "0022222222222200",
          "0022222222222200"
        ]
      },
      context: "lifelong homeowner in old town [70+]. bears heavy daily disruption [T7 adaptive coping] yet refuses to leave because property ownership anchors her.",
      goals: [
        "clear municipal regulation of short-term rentals [T6a: 9/10 demand]",
        "keep visiting culture distinct from unregulated market rules [T9]"
      ],
      frustrations: [
        "only 8.5% trust municipal management and 3.5% feel heard",
        "must plan errands around peak tourist hours and side streets"
      ],
      quote: "“it is not the tourists' fault. it is the fault of the people who allowed it.” [stefania, old town]"
    },
    {
      code: "archetype 03",
      name: "paweł / marian",
      cluster: "reconciled [42.7%]",
      avatar: {
        pal: ["#0F8B5F", "#6EE7B7", "#0A0A0A", "#FFFFFF"],
        rows: [
          "0000000000000000",
          "0000022222200000",
          "0000222222220000",
          "0000221111220000",
          "0000211111120000",
          "0000112112110000",
          "0000113113110000",
          "0000111111110000",
          "0000112222110000",
          "0000011111100000",
          "0000002222000000",
          "0000001111000000",
          "0000221331220000",
          "0002222332222000",
          "0022222222222200",
          "0222222222222220"
        ]
      },
      context: "podgórze or hospitality-linked resident [D4 jobs mean 3.41, 48.7% agree]. sees real economic upside [cluster benefits 3.63] and rarely considers leaving [1.6%].",
      goals: [
        "sustain local hospitality livelihoods without losing neighbourhood identity",
        "prevent podgórze from repeating kazimierz's saturation [T10]"
      ],
      frustrations: [
        "even reconciled residents report severe rent pressure [C4: 4.30 in podgórze]",
        "no early-warning signal when residential blocks tip toward STR dominance"
      ],
      quote: "empirical synthesis [T5, marian & paweł]: benefits are real yet positional, visible primarily to property owners and hospitality workers rather than general residents."
    }
  ],
  uxOpportunities: [
    {
      finding: "Two spatial scales: uniform rents [p = 0.193] vs. graded noise [ε² = 0.177]",
      hmw: "How might municipal teams prioritize city-wide regulation separately from district-level enforcement?",
      direction: "Two-tier intervention matrix: apply city-wide short-term rental caps including Podgórze [4.30 rent mean], while focusing night-economy noise enforcement and quiet-hour zoning on Kazimierz [3.77] and Old Town [3.31]."
    },
    {
      finding: "57.6% report harder day-to-day movement [C6: 3.56] + adaptive street rerouting [T3, T7]",
      hmw: "How might public mobility and street layout protect daily errands from peak tourist bottlenecks?",
      direction: "Separate resident transit corridors, curb access, and time-windowed delivery zones from sightseeing routes so older residents and daily commuters do not have to detour around side streets."
    },
    {
      finding: "88.1% rent pressure + 65.7% local shop loss [C4, C5, T1]",
      hmw: "How might housing and neighbourhood services stay visible before residential blocks tip into commercial rentals?",
      direction: "Public block-level short-term rental registry separating commercial flats from permanent homes, paired with ground-floor zoning incentives for everyday groceries, bakeries, and clinics."
    },
    {
      finding: "8.5% trust in city management + 3.5% felt agency [F1]",
      hmw: "How might public-service reporting replace silent complaint forms with visible municipal action?",
      direction: "Closed-loop resident issue tracker showing explicit ticket states [reported / verified / action taken] and response SLAs instead of silent web forms."
    }
  ]
};

export const PETCARE_CASE_DATA = {
  keyTakeaway: "Shared pet-care stress is rarely caused by forgetting a timer. It happens when a second caregiver looks at a pet and cannot tell whether a dose was given, by whom, or if the pill was spat out. Round 1 usability testing [N = 5] also caught a severity 4 bug [U-01] where aggregating an observation time under a 'Reported' label risked double dosing, directly shaping the final UI.",
  topOutcomes: {
    headline: "5 moderated think-aloud tests exposed 1 critical medication-safety error [U-01] and 3 major flow blockers before final UI design.",
    items: [
      { label: "task completion", value: "26 / 35", detail: "unassisted across 5 users [8 assisted, 1 failed T08 from jargon]" },
      { label: "defects resolved", value: "4 / 4", detail: "all Round 1 severity 3–4 issues [U-01..U-04] fixed before final UI" },
      { label: "safety fix [U-01]", value: "split states", detail: "separated dose report from spit-out observation time on Today & Detail views" },
      { label: "validation status", value: "Round 1 only", detail: "final 14-screen UI awaits Round 2 participant testing" }
    ]
  },
  rejectedVariants: [
    {
      id: "U-01",
      severity: "Critical [Sev 4]",
      title: "Combined report label and later observation timestamp",
      whyFailed: "P01 and P03 reacted sharply during T05: showing 'Administration reported' alongside a later observation time [18:18] looked like confirmed ingestion even when the pet spat the pill out.",
      rejected: {
        badge: "Administration reported · 18:18",
        heading: "Evening tablet — Figa",
        body: "Logged at 18:18 · Spit-out note buried inside details",
        meta: "Round 1 Today card merged report status with observation time"
      },
      final: {
        badge: "18:00 Reported as given",
        heading: "Evening tablet — Figa",
        body: "Sam gave at 18:03 [added 18:05] · Separate row: Observation — Spit out half tablet [18:18]",
        meta: "Final UI splits declarative report from post-dose clinical observation"
      }
    },
    {
      id: "U-03 / U-04",
      severity: "Major [Sev 3]",
      title: "Network error jargon and low-contrast offline notice",
      whyFailed: "'No acknowledgement was received' blocked P04 from finishing T08 [the sole incomplete trial], while 3 of 5 participants missed the muted grey stale-data banner in T06.",
      rejected: {
        badge: "Data may be out of date [muted grey bar]",
        heading: "Save error",
        body: "No acknowledgement was received from household sync.",
        meta: "Low-contrast bar overlooked by 3/5 users; jargon blocked P04"
      },
      final: {
        badge: "Offline view — Refresh to check newer doses",
        heading: "Couldn't confirm save",
        body: "Your note is kept on this phone. Check the shared record or try again.",
        meta: "High-contrast alert with inline Refresh + plain-language draft rescue"
      }
    },
    {
      id: "U-02",
      severity: "Major [Sev 3]",
      title: "Dead-end detail screen without safe return to Today",
      whyFailed: "4 of 5 participants hit a dead end when opening a direct detail view or tapping Back, exiting into blank prototype space. Stage 5 review also caught state reset between 'Back to Today' and the bottom tab.",
      rejected: {
        badge: "← Back [orphaned link]",
        heading: "Dose details",
        body: "No persistent bottom bar · Back exited flow to blank frame",
        meta: "4/5 users stranded away from Today schedule"
      },
      final: {
        badge: "← Back to Today [state kept]",
        heading: "Dose details",
        body: "Persistent Today / History / Household bar · Both routes keep saved reports",
        meta: "Consistent navigation and shared state across all 14 screens"
      }
    }
  ],
  studyLimits: [
    "Small volunteer sample: 4 discovery interviews and 5 Round 1 usability sessions uncover major structural defects but cannot capture rare edge behaviours across larger household populations.",
    "Single-session moderated testing: participants tested scenarios in 35–45 minute sessions rather than over consecutive days under real domestic stress [morning rush, post-op sleep deprivation, or competing caregiver schedules].",
    "Simulated household sync: the clickable HTML prototype emulates shared sync, stale-cache alerts, and save failures locally without live multi-device network conflicts.",
    "No Round 2 validation yet: all severity 3–4 Round 1 fixes [U-01..U-04] and the Warm Editorial visual layer still require a second round of participant testing on the final 14 screens."
  ],
  metrics: [
    { label: "discovery research", value: "4 IDIs", note: "Marta, Paweł, Karolina & Aneta [E01–E08]" },
    { label: "usability testing", value: "5 sessions", note: "moderated think-aloud [35–45 min each]" },
    { label: "task completion", value: "26 / 35", note: "unassisted, 8 assisted, 1 incomplete" },
    { label: "ui delivery", value: "14 screens", note: "light & dark + clickable HTML prototype" }
  ],
  personaNote: "Methodological caveat [research-audit.md]: these three role archetypes synthesise recurring caregiver behaviours across discovery [IDI-01..04] and testing [P01..P05], rather than representing isolated demographic stereotypes.",
  personas: [
    {
      code: "role 01",
      name: "Marta / P01 / P03",
      cluster: "care coordinator",
      avatar: {
        pal: ["#6EE7B7", "#1456D1", "#0A0A0A", "#FFFFFF"],
        rows: [
          "0000000000000000",
          "0000222222200000",
          "0002222222220000",
          "0002211111220000",
          "0002111111120000",
          "0002122112210000",
          "0002132112310000",
          "0002111111110000",
          "0002111221110000",
          "0002211111120000",
          "0000221111220000",
          "0000001111000000",
          "0000221111220000",
          "0002223333222000",
          "0022222222222200",
          "0022222222222200"
        ]
      },
      context: "Works partly from home and holds the vet printouts [Figa / Bruno]. Carries the mental load of post-op or chronic multi-dose schedules alongside a partner on shifting hours.",
      goals: [
        "See author, exact dose time, and sync freshness before leaving or giving the next pill",
        "Bring a concise 7-day dose and vomiting summary to the vet instead of guessing"
      ],
      frustrations: [
        "Afraid an accidental click marks a dose as missed or double-logged [tested in T04]",
        "Reacts sharply when UI mixes observation times with 'Reported' labels [U-01]"
      ],
      quote: "“You just have to remember to text.” [Marta, IDI-01, verbatim E01]"
    },
    {
      code: "role 02",
      name: "Paweł / P02 / P04",
      cluster: "occasional helper",
      avatar: {
        pal: ["#B8F2D6", "#0F8B5F", "#0A0A0A", "#FFFFFF"],
        rows: [
          "0000000000000000",
          "0000022222200000",
          "0000222222220000",
          "0000211111120000",
          "0000111111110000",
          "0000112112110000",
          "0000113113110000",
          "0000111111110000",
          "0000112222110000",
          "0000011111100000",
          "0000001111000000",
          "0000221111220000",
          "0002222332222000",
          "0022222332222200",
          "0022222222222200",
          "0022222222222200"
        ]
      },
      context: "Steps in during a partner's shifts or weekends [synthesising Paweł IDI-02, P02/P04, and helper friction described by Aneta in IDI-04]. Drops tools that require multi-step setup or jargon.",
      goals: [
        "Confirm a given dose in seconds using quick time presets without five onboarding steps [E04]",
        "Spot immediately if data on this phone is stale before acting"
      ],
      frustrations: [
        "Blocked by technical wording like 'No acknowledgement was received' [U-03, P04 failed T08]",
        "Misses low-contrast grey offline warnings when scanning quickly [U-04]"
      ],
      quote: "“I need the status more: was it done, by whom, and when.” [Paweł, IDI-02, verbatim E02]"
    },
    {
      code: "role 03",
      name: "Karolina / P05",
      cluster: "backup & co-living",
      avatar: {
        pal: ["#D94E8F", "#B8F2D6", "#0A0A0A", "#FFFFFF"],
        rows: [
          "0000022222000000",
          "0000222222200000",
          "0002221112220000",
          "0002211111220000",
          "0002112112120000",
          "0002113113120000",
          "0002111111120000",
          "0002111221120000",
          "0002211111220000",
          "0000221111220000",
          "0000001111000000",
          "0000221111220000",
          "0002221111222000",
          "0022222332222200",
          "0022222222222200",
          "0022222222222200"
        ]
      },
      context: "Sister or flatmate covering post-op recovery or owner absence [Baxter post-op]. Enters the shared household record without full backstory and fears making mistakes.",
      goals: [
        "Know at a glance whether an empty slot means 'wait' or 'ask' instead of 'missed'",
        "Record exceptions [spit out / vomited / uncertain] cleanly for the primary owner"
      ],
      frustrations: [
        "Ambiguous paper dashes made it unclear if a dose was already given [E03]",
        "Getting trapped in a detail view without an obvious path back to Today [U-02]"
      ],
      quote: "“I didn't know if the dash meant given, or that I should give it.” [Karolina, IDI-03, verbatim E03]"
    }
  ],
  designSystem: {
    fonts: [
      { role: "display serif", name: "Instrument Serif", sample: "Care, together." },
      { role: "ui & body sans", name: "Plus Jakarta Sans", sample: "Explicit uncertainty, calm provenance, zero colour alarmism." }
    ],
    lightTokens: [
      { token: "--bg-canvas", hex: "#F7F5F0", label: "warm paper" },
      { token: "--bg-surface", hex: "#FFFFFF", label: "card surface" },
      { token: "--bg-sage", hex: "#EAF0EB", label: "reported tint" },
      { token: "--bg-butter", hex: "#F6E89E", label: "warm accent" },
      { token: "--ink", hex: "#181715", label: "primary ink" }
    ],
    darkTokens: [
      { token: "--bg-canvas", hex: "#131311", label: "charcoal canvas" },
      { token: "--bg-surface", hex: "#1C1B18", label: "elevated card" },
      { token: "--bg-sage", hex: "#1D2620", label: "dark sage" },
      { token: "--bg-butter", hex: "#3A3319", label: "muted butter" },
      { token: "--ink", hex: "#F5F3EE", label: "warm off-white" }
    ],
    statusPills: [
      "Planned dose",
      "No report recorded",
      "Reported as given",
      "Uncertainty reported",
      "Observation [Spit out]",
      "Data may be out of date"
    ],
    accessibilityChecks: [
      { metric: "5.07:1 minimum", detail: "measured lowest contrast ratio across 5,628 solid-colour text segments" },
      { metric: "48 × 48 px min", detail: "verified click/touch target floor across all primary controls" },
      { metric: "monochrome pills", detail: "status labels rely on explicit phrasing rather than colour alone" }
    ]
  },
  discoveryCohorts: [
    { id: "IDI-01", name: "Marta", context: "Dog [Figa, 8y]: temporary gastric & anti-inflammatory therapy, shared with husband on rotating hours" },
    { id: "IDI-02", name: "Paweł", context: "Cat: chronic therapy, shared with partner and daughter, pragmatic low-overhead helper" },
    { id: "IDI-03", name: "Karolina", context: "Dog [post-op]: lives alone, sister helps during weekdays, paper handoff breakdown" },
    { id: "IDI-04", name: "Aneta", context: "Cat: chronic condition, shared with husband who avoids multi-step logins & configuration" }
  ],
  evidenceChain: [
    { id: "E01", source: "IDI-01 Marta", quote: "“You just have to remember to text.”", interpretation: "Sending a WhatsApp update is an extra cognitive chore.", decision: "Shared entry visible to second caregiver replaces separate texting [T01–T02]." },
    { id: "E02", source: "IDI-02 Paweł", quote: "“I need the status more: was it done, by whom, and when.”", interpretation: "Author and timestamps resolve handoff ambiguity faster than timers.", decision: "Surface caregiver name, event time, and added time on every card [T01, T03]." },
    { id: "E03", source: "IDI-03 Karolina", quote: "“I didn't know if the dash meant given, or that I should give it.”", interpretation: "Overloaded symbols on paper schedules cause opposite readings.", decision: "Separate scheduled plan from caregiver report; use explicit labels [T01, T05]." },
    { id: "E04", source: "IDI-04 Aneta", quote: "“If there are five things to set up and log in, my husband won't use it.”", interpretation: "High setup friction kills adoption by secondary helpers.", decision: "Keep dose reporting to one calm tap path with preset times [T02]." },
    { id: "E05", source: "IDI-02 Paweł", quote: "“Actually getting the cat to swallow the pill is definitely harder.”", interpretation: "Software cannot guarantee physical ingestion.", decision: "Limit claim to 'Reported as given'; add explicit uncertainty & observation logs." },
    { id: "E06", source: "IDI-02 Paweł", quote: "“We don't want five apps just to run daily life.”", interpretation: "Adoption fails if daily overhead beats chat/fridge magnets.", decision: "Keep light-weight flow; validate against existing habits [no heavy onboarding]." },
    { id: "E07", source: "IDI-04 Aneta", quote: "“I wrote down the new time, but the old one stayed on the paper.”", interpretation: "Edits on static paper leave conflicting instructions.", decision: "Preserve amend/correction metadata cleanly in append-only history [T04]." },
    { id: "E08", source: "IDI-04 Aneta", quote: "“When everything goes fine, people simply stop writing it down.”", interpretation: "Silence after a scheduled hour is missing data, not proof of skipping.", decision: "Never auto-convert an unlogged past slot into a 'missed dose' [T05]." }
  ],
  usabilityParticipants: [
    { id: "P01", profile: "Woman, 31 — Primary Coordinator", pet: "Dog Figa [8y, 2x/day]", tech: "High [IT], fluent EN", order: "Order A [7/7 goals, U-01/U-02 caught]" },
    { id: "P02", profile: "Man, 37 — Occasional Helper", pet: "Cat Leon [5y, urology]", tech: "Medium, good EN", order: "Order B [caught U-03, U-04, U-06]" },
    { id: "P03", profile: "Woman, 45 — Cautious Coordinator", pet: "Dog Bruno [9y, post-op]", tech: "Medium, basic EN", order: "Order A [strong U-01 reaction]" },
    { id: "P04", profile: "Man, 58 — Weekend Helper", pet: "Cat Mela [12y, chronic]", tech: "Low, passive EN", order: "Order B [1 incomplete T08, jargon]" },
    { id: "P05", profile: "Woman, 24 — Flatmate Helper", pet: "Dog Baxter [3y, antibiotic]", tech: "Very High, fluent EN", order: "Order A [confirmed T04 / T06]" }
  ],
  usabilityDefects: [
    { id: "U-01", severity: "Critical [Sev 4]", task: "T05 [P01, P03]", finding: "Today view combined 'Administration reported' label with a later observation timestamp [18:18], falsely suggesting full ingestion.", fix: "Separated administration status line from observation/uncertainty line on Today & Dose details." },
    { id: "U-02", severity: "Major [Sev 3]", task: "T01 [4/5 users]", finding: "Direct entry screens lacked a safe route back to Today; Back button exited into empty prototype space.", fix: "Added explicit bottom/header navigation and contextual 'Back to Today' paths across all 14 screens." },
    { id: "U-03", severity: "Major [Sev 3]", task: "T02, T08 [P02, P04]", finding: "Formal phrases like 'No acknowledgement was received' blocked completion for P04.", fix: "Replaced technical jargon with plain language ['Couldn't confirm save. Check shared record or try again']." },
    { id: "U-04", severity: "Major [Sev 3]", task: "T06 [P02, P04, P05]", finding: "3/5 participants overlooked the low-contrast grey 'Data may be out of date' bar.", fix: "Elevated Offline/Stale notice into a high-contrast surface alert with direct Refresh action." },
    { id: "U-05", severity: "Minor [Sev 2]", task: "T03 [P03, P04]", finding: "Users looked for a custom time input before discovering quick presets ['10 mins ago'].", fix: "Retained fast presets alongside a custom time selector on Report/Exception sheets." },
    { id: "U-06", severity: "Minor [Sev 2]", task: "T02 [P02]", finding: "0.9s pending delay lacked a loading spinner, causing double-tap worry.", fix: "Added inline button pending state ['Saving...'] while keeping double-submit disabled." }
  ],
  flowStages: [
    { step: "01 onboarding branch", detail: "00 splash -> 01 sign in -> 01b 6-digit verification code [clean light-first entry before care workspace]." },
    { step: "02 shared daily hub", detail: "today overview [morning/evening plan, author provenance, event vs added time, stale cache guard & bottom nav]." },
    { step: "03 dose actions & edge states", detail: "dose details -> report [preset / custom time] | exception [uncertain / spit out / vomited] | append-only correction | draft rescue." },
    { step: "04 household & sharing", detail: "add pet [dog/cat, empty plan], personal settings [light/dark], invites [pending/expired/revoked keeping history], 7-day vet summary." }
  ],
  testTasks: [
    { id: "T01", status: "tested [n = 5]", start: "other caregiver entry, fresh cache", goal: "read who gave dose and recognize declarative report vs confirmed ingestion" },
    { id: "T02", status: "tested [n = 5]", start: "evening plan without report", goal: "record administration directly from Today without duplicate-tapping during pending save" },
    { id: "T03", status: "tested [n = 5]", start: "interrupted unsaved draft", goal: "resume draft and log medication given 10 min earlier [event time vs added time]" },
    { id: "T04", status: "tested [n = 5]", start: "accidental administration report", goal: "correct mistaken entry with reason without turning it into a missed dose" },
    { id: "T05", status: "tested [n = 5]", start: "past scheduled slot, no entry", goal: "interpret silence as missing data rather than skipped dose and record uncertainty" },
    { id: "T06", status: "tested [n = 5]", start: "offline cached view + newer entry", goal: "spot 'data may be out of date', refresh shared record, avoid double dosing" },
    { id: "T07", status: "deferred [v3]", start: "future plan & older history", goal: "deferred beyond shared-record v2 core [not counted in 26/35 trials]" },
    { id: "T08", status: "tested [n = 5]", start: "simulated save failure -> retry", goal: "preserve typed draft after failure notice and retry cleanly" }
  ],
  expertReviewRepair: "stage 5 expert review also caught a return-path discrepancy: 'back to today' preserved a newly saved report, while the bottom 'today' tab reset to a no-report state. both contextual routes were aligned across today, history, and light/dark toggles.",
  reversibleDecisions: [
    "require dose identity confirmation before logging to prevent hurried wrong-slot taps.",
    "block silent offline writes: preserve local draft, force refresh, and check conflicts before retry.",
    "store event time separately from logged timestamp and append corrections instead of overwriting history."
  ],
  stateVocabulary: [
    { dimension: "Plan", label: "Planned dose", meaning: "Scheduled entry, strictly independent of caregiver reports." },
    { dimension: "Report", label: "No report recorded", meaning: "Silence after a scheduled time never auto-converts into a 'missed dose'." },
    { dimension: "Report", label: "Reported as given", meaning: "Caregiver recorded giving the dose [declarative, not verified biological ingestion]." },
    { dimension: "Report", label: "Uncertainty reported", meaning: "Caregiver explicitly logs not knowing whether the pet received the dose." },
    { dimension: "Observation", label: "Spit out / Vomited", meaning: "Separate post-dose clinical observation; never overwrites prior report facts." },
    { dimension: "Freshness", label: "Data may be out of date", meaning: "Cached view may lag behind household writes; disables unsafe silent overwrites." },
    { dimension: "Write state", label: "Saving / Not saved / Saved", meaning: "Locks repeated clicks during pending writes and preserves draft text on network error." },
    { dimension: "Amendment", label: "Correction retained", meaning: "Append-only correction logs author, timestamp & reason without erasing original history." }
  ],
  keyFeatures: [
    { title: "01 Plan vs Report Separation", desc: "Removes overloaded paper symbols [E03]: scheduled slots remain intact even when reports, observations, or silence occur." },
    { title: "02 Dual Timestamp Provenance", desc: "Captures actual event time [with 1-tap presets] separately from logged timestamp [E02, T03], showing who gave it and when." },
    { title: "03 Explicit Uncertainty & Observations", desc: "Dedicated paths for 'Uncertain', 'Spit out', or 'Vomited' displayed cleanly apart from 'Reported as given' [fixing U-01]." },
    { title: "04 Append-Only Mistake Corrections", desc: "Correcting an accidental tap retains audit history instead of faking a skipped dose [verified safe by P01, P03]." },
    { title: "05 Offline Stale Guard & Draft Rescue", desc: "High-contrast stale cache notice, preserved unsaved drafts on network failure, and duplicate-entry conflict check before retry." },
    { title: "06 Warm Editorial Dual Polarity + Vet Summary", desc: "Calm Instrument Serif + Plus Jakarta Sans Light/Dark UI with strict monochrome status pills and a concise 7-day Vet Summary export." }
  ]
};
