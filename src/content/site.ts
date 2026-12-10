// All copy, roles, disciplines, figures and links, as written on the reference canvas (reference/Hero-v2.dc.html).
// Components read from here, so copy edits never touch layout.

export type Link = { label: string; href: string; external?: boolean };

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
} satisfies Record<string, Link>;

export const site = {
  title: "Vishnu Nadh · Frontend engineer & creative developer",
  description:
    "Vishnu Nadh, frontend engineer in Bengaluru building scalable web products across frontend engineering, technical SEO, design systems and AI-powered experiences.",
  themeColor: "#0A4A50",
  locale: "en_IN",
  /**
   * The production origin (e.g. "https://example.com"), from SITE_URL at build time. Canonical, Open Graph url,
   * sitemap.xml and robots.txt's Sitemap line need it; until it is set they are left out rather than guessed.
   */
  url: (process.env.SITE_URL || "").replace(/\/+$/, "") || null,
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

export type Discipline = {
  id: string;
  title: string;
  subtitle: string;
  description: string;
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
        "Engineering React applications, multi-tenant SaaS platforms, and reusable component systems that scale across products. Shared, theme-aware components create a consistent foundation across customer dashboards and hundreds of independently configured websites.",
      tools: ["React 19", "TypeScript", "Multi-tenant SaaS", "Component Architecture", "Design Systems", "Auth0"],
      image: { src: "/images/what-architecture.webp", width: 1800, height: 1200, position: "50% 50%" },
    },
    {
      id: "wd-h2",
      title: "Performance",
      subtitle: "Performance and discoverability",
      description:
        "Improving rendering, bundle size, lazy loading, image delivery, caching, and technical SEO across customer websites. Structured data, Open Graph, sitemaps, robots.txt, llms.txt, and crawler-friendly rendering support search and AI discoverability.",
      tools: ["Web Performance", "Technical SEO", "JSON-LD", "Open Graph", "Sitemaps", "Prerender.io", "Caching", "Next.js"],
      image: { src: "/images/what-performance.webp", width: 1200, height: 1800, position: "50% 44%" },
    },
    {
      id: "wd-h3",
      title: "UI/UX",
      subtitle: "Interfaces with intent",
      description:
        "Turning Figma designs into responsive, maintainable interfaces with consistent design systems, reusable components, and theme-aware UI. Outside core product work, I explore creative development, smooth scrolling, motion, and browser-based 3D.",
      tools: ["UI/UX", "Figma-to-Code", "Design Systems", "GSAP", "Framer Motion", "Lenis", "Three.js"],
      image: { src: "/images/what-uiux.webp", width: 1800, height: 1071, position: "34% 55%" },
    },
    {
      id: "wd-h4",
      title: "Intelligence",
      subtitle: "AI in the workflow",
      description:
        "Building AI-integrated applications and development workflows using the OpenAI Apps SDK, MCP servers, coding agents, and automated tests. I focus on practical integrations, tenant-aware access, and keeping quality and maintainability central.",
      tools: ["OpenAI Apps SDK", "MCP", "Python", "Codex", "Claude Code", "Claude Design", "Vitest", "QA Automation"],
      image: { src: "/images/what-intelligence.webp", width: 1800, height: 1200, position: "30% 50%" },
    },
  ] satisfies Discipline[],
};

export type Figure = { value: number; label: string; description: string };

export const impact = {
  heading: "Impact at scale",
  /** The first figure is the lead (large, left); the other two stack on the right. */
  figures: [
    {
      value: 300,
      label: "Customer websites",
      description: "A shared React platform with domain-based configuration, customer-specific themes, layouts, and SEO content.",
    },
    {
      value: 4,
      label: "Years of experience",
      description: "Building production software since 2022 across AI applications, SaaS products, and frontend platforms.",
    },
    {
      value: 150,
      label: "Dashboard APIs",
      description: "Integrations supporting SaaS dashboards, account management, analytics, and customer workflows.",
    },
  ] satisfies Figure[],
};

export type Role = {
  id: string;
  company: string;
  /** Short years shown in the pinned company list. */
  years: string;
  title: string;
  dates: string;
  duration: string;
  summary: string;
  tools: string[];
};

export const experience = {
  heading: "Experience",
  roles: [
    {
      id: "xp-r1",
      company: "DevOn",
      years: "2023 — now",
      title: "Senior Development Specialist",
      dates: "Aug 2023 — Present",
      duration: "3+ years",
      summary:
        "I build a React 19 SaaS dashboard and power 300+ customer websites from one shared codebase, plus shared UI packages, AWS deployments and a multi-tenant OpenAI app.",
      tools: ["React 19", "TypeScript", "Next.js", "Highcharts", "Auth0", "AWS", "CloudFront", "GitHub Actions", "MCP"],
    },
    {
      id: "xp-r2",
      company: "Wisedrive",
      years: "2023",
      title: "React Developer",
      dates: "Jan 2023 — Aug 2023",
      duration: "8 months",
      summary:
        "I built a lead-conversion module with 30+ API integrations, improved service module performance by 20%, and shipped a car-selling portal with Cashfree payments.",
      tools: ["React", "JavaScript", "REST APIs", "Data Visualization", "Cashfree"],
    },
    {
      id: "xp-r3",
      company: "Datahub Technologies R&D",
      years: "2022",
      title: "AI Developer",
      dates: "Jan 2022 — Jan 2023",
      duration: "1 year",
      summary:
        "I built a number-plate detection pipeline that improved model performance by 10%, browser face-liveness detection under 30 ms, and steel-defect data analysis.",
      tools: ["Python", "Flask", "Django", "JavaScript", "Computer Vision"],
    },
  ] satisfies Role[],
};

export const about = {
  heading: "About",
  lead: "I’m a frontend engineer who enjoys the space where logic meets visual expression.",
  body: "I build scalable web products and reusable systems, bringing together thoughtful UI engineering, performance, search visibility, and practical AI integrations.",
  exploringLabel: "Currently exploring",
  exploring: [
    "Creative motion with GSAP, Lenis, and Framer Motion",
    "Browser-based 3D and interactive experiences with Three.js",
    "Next.js rendering strategies and full-stack API routing",
    "AI agents, MCP integrations, and QA automation",
  ],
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
