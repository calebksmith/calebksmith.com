import type { Resume } from ".";

/** The résumé in English. Shape and rules: see ./index.ts. */
export const en: Resume = {
  name: "Caleb Smith",
  title: "Senior Product Designer",
  location: "Seattle, WA",

  contact: [
    { label: "calebksmith.com", href: "https://calebksmith.com" },
    {
      label: "linkedin.com/in/calebksmith",
      href: "https://www.linkedin.com/in/calebksmith",
    },
    {
      label: "github.com/calebksmith/calebksmith.com",
      href: "https://github.com/calebksmith/calebksmith.com",
    },
  ],

  summary:
    "I lead product design at Vimocity, a workplace health and safety platform for utility companies, working cross-functionally to build features our customers love. My background spans video production, motion graphics, and UX/UI design, and I build what I design, from first prototype to the shipped product.",

  skills: [
    {
      label: "Design",
      items: [
        "Product design",
        "UX/UI",
        "Design systems",
        "Prototyping",
        "User research",
        "Accessibility",
      ],
    },
    {
      label: "Product",
      items: ["0→1 features", "Product briefs", "Roadmapping"],
    },
    {
      label: "Frontend",
      items: [
        "TypeScript",
        "React",
        "Next.js",
        "Tailwind",
        "React Native",
        "Storybook",
      ],
    },
    {
      label: "Tools and AI",
      items: ["Figma", "Claude Code", "AI coding guardrails", "Design to code"],
    },
    {
      label: "Video and motion",
      items: ["Video production", "Motion graphics", "Photography"],
    },
    {
      label: "Platforms",
      items: ["Web", "iOS", "Android", "Windows"],
    },
  ],

  experience: [
    {
      org: "Vimocity",
      location: "Seattle, WA",
      period: "May 2021 – Present",
      note: "Workplace health and safety platform for utility companies · ~50,000 users across 75+ organizations",
      roles: [
        {
          title: "Senior Product Designer | Product Manager",
          period: "Sep 2024 – Present",
        },
        { title: "Product Designer", period: "May 2022 – Aug 2024" },
        { title: "Multimedia Designer", period: "May 2021 – Apr 2022" },
      ],
      sections: [
        {
          heading: "Movement challenges",
          slug: "daily-movement",
          bullets: [
            "Leaderboard and individual target challenges across mobile, web, and desktop.",
            "Daily 5 completions increased 65% among participants.",
          ],
        },
        {
          heading: "Challenge admin",
          slug: "daily-movement",
          bullets: [
            "A self-serve tool for running challenges: setup, the raffle draw, and every email in the admin’s hands.",
            "Monthly admin users increased 143%, January to September 2026.",
          ],
        },
        {
          heading: "Login and account creation",
          slug: "design-system",
          bullets: [
            "One sign-in for web, mobile, and desktop, with multi-factor authentication.",
            "Login and account-access support tickets fell 80%.",
          ],
        },
        {
          heading: "Design guardrails",
          slug: "design-system",
          bullets: [
            "One design standard for people and AI agents, checked by the coding agent, on demand, and before every merge.",
            "The team ships a release every sprint, with the same output from a leaner team.",
          ],
        },
      ],
    },
  ],

  earlier: [
    {
      org: "Modern Trailhead",
      href: "https://www.moderntrailhead.com",
      location: "Seattle, WA",
      period: "Dec 2016 – Present",
      note: "Owner · design and digital consulting (concurrent)",
      bullets: [
        "Design and build client websites end to end, from strategy to launch.",
        "Produce video and photo for brands including Brooks Running, Shake Shack, Seabourn Cruise Lines, Chateau Ste. Michelle, and Car Toys.",
      ],
    },
    {
      org: "Clean Energy Transition Institute",
      location: "Seattle, WA",
      period: "Dec 2017 – Aug 2021",
      note: "Digital Communications Manager (contract)",
      bullets: [
        "Led digital communications, web presence, and data storytelling for a clean energy research nonprofit.",
      ],
    },
  ],

  /** The rest of the Vimocity work, right after Experience. */
  selectedWork: [
    {
      heading: "Design system",
      slug: "design-system",
      bullets: [
        "Built VimUI and lead its growth: 50+ web components on shared tokens, documented in Storybook, with color and type tokens shared across iOS, Android, and Windows.",
        "Raised reusable component use from about 10% to 80–90% of frontend code, and design token use from 0% to 99%.",
        "Wrote and maintain the system’s standards, from tokens to accessibility, and ship it as versioned releases, with a beta before anything breaking.",
      ],
    },
    {
      heading: "Product",
      bullets: [
        "Define what gets built with the leadership team, reporting to the President/COO, from customer feedback to product briefs.",
        "Interview customers and non-customers to check that features hold up beyond our existing base.",
        "Prototype in real components with production-quality code, so we test near-final work. Over 95% of the frontend code I prototype reaches production.",
      ],
    },
    {
      heading: "Design and delivery",
      bullets: [
        "Design and build features in the product codebase, and review frontend pull requests across the team.",
        "Set the approach per platform: mobile-first web, React Native for iOS and Android, and V-minder, a Windows app built around notifications.",
      ],
    },
    {
      heading: "Web portal rebuild",
      slug: "design-system",
      bullets: [
        "Rebuilt every page of the live web portal from a legacy codebase onto Next.js, TypeScript, and Tailwind, on VimUI, with Claude Code reading the legacy logic page by page.",
        "Week-1 return went from 74% to 75%, and weekly web users held steady.",
      ],
    },
    {
      heading: "V-minder",
      slug: "daily-movement",
      bullets: [
        "A Windows app with movement breaks on a schedule people set themselves.",
        "Its users are 1.3x as likely to complete the Daily 5.",
      ],
    },
    {
      heading: "Playlists",
      slug: "content-sharing",
      bullets: [
        "Shareable, embeddable video collections, also used by sales to pitch prospects.",
        "Saves grew more than 4x from launch to peak.",
      ],
    },
    {
      heading: "Content discovery",
      bullets: [
        "New browse, video, and playlist pages. Content relevance improved 35%.",
      ],
    },
    {
      heading: "Safety campaigns",
      bullets: [
        "Targeted content that safety leaders send across their organization. Content access improved 5x.",
      ],
    },
    {
      heading: "Video and motion",
      bullets: [
        "Started as the multimedia designer, producing, editing, and adding motion graphics to Vimocity’s videos.",
      ],
    },
  ],

  education: [
    {
      school: "University of Washington",
      detail: "BA, International Studies; Minor, Spanish",
    },
  ],
};
