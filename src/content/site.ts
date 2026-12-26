// All copy, roles, disciplines, figures and links, as written on the reference canvas (reference/Hero-v2.dc.html).
// Components read from here, so copy edits never touch layout.

type Link = { label: string; href: string; external?: boolean };

export const person = {
  name: "Vishnu Nadh",
  first: "Vishnu",
  last: "Nadh",
  role: "Frontend engineer & creative developer",
  /** The role line as it breaks in the hero (two lines). */
  roleLines: ["Frontend engineer &", "creative developer"],
  email: "vishnunadh222@gmail.com",
  mailto: "mailto:vishnunadh222@gmail.com?subject=Hello%20Vishnu",
  location: "Bengaluru, IN",
  timeZone: "Asia/Kolkata",
  timeZoneLabel: "IST",
  status: "Available",
} as const;

export const social = {
  linkedin: { label: "LinkedIn", href: "https://www.linkedin.com/in/vishnunadh/", external: true },
  instagram: { label: "Instagram", href: "https://www.instagram.com/__vishnunadh__/", external: true },
  github: { label: "GitHub", href: "https://github.com/Vishnu-Nadh", external: true },
} satisfies Record<string, Link>;

export const site = {
  title: "Vishnu Nadh · Frontend engineer & creative developer",
  description:
    "Vishnu Nadh, frontend engineer in Bengaluru building scalable web products across frontend engineering, technical SEO, design systems and AI-powered experiences.",
  themeColor: "#0A4A50",
  locale: "en_IN",
  /**
   * The production origin, without a trailing slash: canonical, Open Graph url and image, sitemap.xml, robots.txt and
   * llms.txt use it. SITE_URL at build time overrides it (a preview deployment, say).
   */
  url: (process.env.SITE_URL || "https://www.vishnunadh.com").replace(/\/+$/, ""),
} as const;

/** Header nav (shown above 720px). */
export const primaryNav: Link[] = [
  { label: "Experience", href: "#work" },
  { label: "What I do", href: "#what" },
  { label: "About", href: "#about" },
];

/** Menu sheet items, numbered 01–05. */
export const menuNav: Link[] = [
  { label: "What I do", href: "#what" },
  { label: "Impact", href: "#impact" },
  { label: "Experience", href: "#work" },
  { label: "About", href: "#about" },
  { label: "Contact", href: "#contact" },
];

export const hero = {
  intro:
    "Hi, I'm Vishnu. I build scalable web products at the intersection of frontend engineering, technical SEO, design systems, and AI-powered experiences.",
  cta: "Email me",
};

type Discipline = {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  /** Three short proof points, between the description and the badges. */
  highlights: string[];
  tools: string[];
  image: { src: string; width: number; height: number; position: string };
};

export const whatIDo = {
  heading: "What I do",
  disciplines: [
    {
      id: "wd-h1",
      title: "Architecture",
      subtitle: "Scalable product engineering",
      description:
        "I architect multi-tenant React platforms and the shared systems behind them: domain-based tenant resolution, a configuration layer, and theme-aware components that let one codebase serve hundreds of independently branded websites.",
      highlights: [
        "300+ websites from one React 19 codebase",
        "New customers launch by configuration in about 10 days",
        "40+ shared components documented in Storybook",
      ],
      tools: ["React 19", "TypeScript", "Next.js", "Multi-tenant SaaS", "Design Tokens", "Storybook", "Auth0"],
      image: { src: "/images/architecture.webp", width: 1254, height: 1254, position: "50% 50%" },
    },
    {
      id: "wd-h2",
      title: "Performance",
      subtitle: "Performance and discoverability",
      description:
        "I make sites fast and findable, for search engines and AI crawlers alike: code splitting, lazy loading and image delivery on one side; prerendering, structured data, sitemaps and llms.txt on the other, rolled out across every customer site.",
      highlights: [
        "Lighthouse from ~70 to ~95",
        "WooRank SEO from ~55 to ~80",
        "Semrush from ~70 to ~90",
      ],
      tools: ["Lighthouse", "Code Splitting", "Prerender.io", "JSON-LD", "Open Graph", "Sitemaps", "llms.txt", "Next.js"],
      image: { src: "/images/performance.webp", width: 1254, height: 1254, position: "50% 30%" },
    },
    {
      id: "wd-h3",
      title: "UI/UX",
      subtitle: "Interfaces with intent",
      description:
        "I design in Figma and Claude Design, then ship responsive, maintainable UI on a shared design system, from data-heavy dashboards to full redesigns. Outside product work I explore creative development: smooth scrolling, motion and browser-based 3D.",
      highlights: [
        "A design-token theming system for 300+ sites",
        "Data-heavy dashboards with tables, charts and maps",
        "Legacy-to-new design migrations, shipped",
      ],
      tools: ["Figma", "Claude Design", "Design Systems", "Highcharts", "GSAP", "Framer Motion", "Lenis", "Three.js"],
      image: { src: "/images/uiux.webp", width: 1254, height: 1254, position: "50% 52%" },
    },
    {
      id: "wd-h4",
      title: "Intelligence",
      subtitle: "AI in the workflow",
      description:
        "I build practical AI integrations and work with coding agents for implementation, refactoring and tests. I led a proof of concept for a multi-tenant ChatGPT app on the OpenAI Apps SDK, with a Python FastMCP server handling authentication and tenant resolution.",
      highlights: [
        "Multi-tenant ChatGPT app, proof of concept",
        "Vitest, React Testing Library and MSW in CI",
        "Claude Code, Codex and GitHub Copilot in daily work",
      ],
      tools: ["OpenAI Apps SDK", "MCP", "FastMCP", "Python", "Claude Code", "Codex", "GitHub Copilot", "Vitest"],
      image: { src: "/images/intelligence.webp", width: 1254, height: 1254, position: "48% 52%" },
    },
  ] satisfies Discipline[],
};

export type Figure = { value: number; label: string; description: string };

export const impact = {
  heading: "Impact at scale",
  /** In the order the squares regroup into them: 300, 150, 40, 4. */
  figures: [
    {
      value: 300,
      label: "Customer websites",
      description: "One React 19 codebase with domain-based tenant resolution and a configuration layer: every new customer launches in about 10 days, with no new code.",
    },
    {
      value: 150,
      label: "Dashboard APIs",
      description: "Integrated and maintained in the React 19 SaaS dashboard, behind account management, analytics and customer workflows.",
    },
    {
      value: 40,
      label: "Shared components",
      description: "React components built and documented in Storybook, published as packages for the websites and the dashboard.",
    },
    {
      value: 4,
      label: "Years of experience",
      description: "Building production software since 2022, from computer vision and AI applications to SaaS products and frontend platforms.",
    },
  ] satisfies Figure[],
};

export type Role = {
  id: string;
  company: string;
  /** Short years shown in the pinned company list. */
  years: string;
  /** The year a role is marked by on the phone trail. */
  yr: string;
  title: string;
  dates: string;
  duration: string;
  summary: string;
  /** Promotion path inside the role, newest first (DevOn only). */
  promotions?: { heading: string; steps: { title: string; date: string }[] };
  tools: string[];
};

export const experience = {
  heading: "Experience",
  roles: [
    {
      id: "xp-r1",
      company: "DevOn",
      years: "2023 — now",
      yr: "Now",
      title: "Senior Development Specialist",
      dates: "Aug 2023 — Present",
      duration: "3+ years",
      summary:
        "I architected the tenant-resolution layer behind 300+ customer websites, build the React 19 SaaS dashboard (150+ APIs, Auth0 multi-account access), and own technical SEO, prerendering and CI/CD across the fleet. I also mentor engineers and review pull requests on a six-person team.",
      promotions: {
        heading: "Promoted three times",
        steps: [
          { title: "Senior Development Specialist", date: "Sep 2026" },
          { title: "Development Specialist", date: "Sep 2025" },
          { title: "Senior Technical Developer", date: "Sep 2024" },
          { title: "Associate Developer", date: "Aug 2023" },
        ],
      },
      tools: ["React 19", "TypeScript", "Next.js", "Auth0", "Highcharts", "AWS", "Lambda@Edge", "GitHub Actions", "Vitest"],
    },
    {
      id: "xp-r2",
      company: "Wisedrive",
      years: "2023",
      yr: "2023",
      title: "React Developer",
      dates: "Jan 2023 — Aug 2023",
      duration: "8 months",
      summary:
        "I designed and built a lead-conversion module with 30+ APIs in 30 days, made the customer and service modules 20% faster, and built a car-selling portal with 8+ vehicle APIs and Cashfree payments over WebSockets.",
      tools: ["React", "React Hooks", "TypeScript", "REST APIs", "WebSockets", "Chart.js", "Cashfree"],
    },
    {
      id: "xp-r3",
      company: "Datahub Technologies R&D",
      years: "2022",
      yr: "2022",
      title: "AI Developer",
      dates: "Jan 2022 — Jan 2023",
      duration: "1 year",
      summary:
        "I built browser-based face-liveness detection with MediaPipe running under 30 ms, an end-to-end number-plate detection pipeline and its Flask app (~10% better model performance), and analysed industrial steel-defect data for clients.",
      tools: ["Python", "Flask", "Django", "JavaScript", "MediaPipe", "Computer Vision", "Machine Learning"],
    },
  ] satisfies Role[],
};

/** A short list with a note under each item (About: Recognition, Education). */
type Note = { heading: string; items: { title: string; note: string }[] };

export const about = {
  heading: "About",
  lead: "I’m a frontend engineer who enjoys the space where logic meets visual expression.",
  /** Phrases of the lead that get the marker stroke once read: the first plain, the second in the accent face. */
  leadMarks: ["logic", "visual expression."],
  /** Two paragraphs. */
  body: [
    "I trained as a structural engineer at IIT Kharagpur before moving into software in 2022. Since then I have built multi-tenant web products and reusable systems, bringing together UI engineering, performance, search visibility and practical AI integrations.",
    "At DevOn I have been promoted three times since 2023. I mentor engineers, review pull requests and help new teammates find their feet.",
  ],
  /** Phrases of the paragraphs set in bold, in reading order. */
  bodyMarks: [
    "structural engineer at IIT Kharagpur",
    "multi-tenant web products and reusable systems,",
    "promoted three times since 2023.",
    "mentor engineers,",
  ],
  exploringLabel: "Currently exploring",
  exploring: [
    "Accessibility with WCAG and ARIA",
    "Core Web Vitals: LCP, CLS and INP",
    "Scroll-driven animation and 3D with Three.js",
    "Next.js full-stack patterns and API routes",
    "Agentic QA workflows",
  ],
  recognition: {
    heading: "Recognition",
    items: [
      { title: "Breakthrough Achiever of the Year 2024", note: "DevOn, for continuous growth and impact" },
      { title: "Promising Fresher 2024", note: "DevOn, for learning and delivery in the first year" },
      { title: "DevOn Value Awards", note: "About six a year, every year since joining" },
    ],
  } satisfies Note,
  education: {
    heading: "Education",
    items: [
      { title: "M.Tech, Structural Engineering", note: "IIT Kharagpur, 2019–2021" },
      { title: "B.Tech, Civil Engineering", note: "Government Engineering College, Thrissur, 2013–2017" },
    ],
  } satisfies Note,
};

export const contact = {
  heading: "Say hello",
  lead: "Have an interesting product, frontend challenge, or AI integration in mind? Let’s talk.",
  writeLabel: "Or write directly",
  copyLabel: "Copy address",
  copied: "Copied",
  copyFallback: "Press Ctrl+C to copy",
  copiedStatus: "Email address copied",
  credit: "© 2026 Vishnu Nadh. No templates were harmed.",
  backToTop: "Back to top",
  emailLabel: "Email",
};
