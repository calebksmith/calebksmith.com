/**
 * Every UI string on the public site, in English.
 *
 * This file is the source of truth for interface copy: labels, headings, page
 * intros, the map and everything on it, what's inside a case study's scenes.
 * The case studies themselves are MDX under `src/content/`, one file per
 * locale.
 *
 * Its shape is the contract for every other locale. A translation is typed as
 * `Messages`, so a missing or misnamed key is a build error rather than a blank
 * on the page.
 *
 * Strings marked "rich" may contain `<code>`, `<strong>`, and `<em>`, rendered
 * by `components/rich-text.tsx`. Nothing else is interpreted.
 */

export const en = {
  site: {
    role: "Product designer",
    /** The role with the city, for the homepage's title and search snippet. */
    headline: "Product designer in Seattle",
    lede: "I design products and write the frontend code they’re built from.",
    /** Rendered in order, as written. */
    spec: [
      { label: "Focus", value: "Design systems, product design, frontend" },
      { label: "Stack", value: "TypeScript, React, Next.js, Tailwind" },
      { label: "Platforms", value: "Web, iOS, Android, Desktop" },
      { label: "Based", value: "Seattle, Washington" },
    ],
    linkLabels: {
      linkedin: "LinkedIn",
      vimui: "VimUI — design system",
    },
  },

  chrome: {
    skipLink: "Skip to content",
    footer: "Designed and built by me",
    /**
     * The one contact method, on every page. LinkedIn only: no email address
     * on the site, and no contact form to maintain. See issue #1.
     */
    contact: "LinkedIn",
    /** The public repository this site is built from. */
    source: "Source",
    opensInNewTab: "(opens in a new tab)",
  },

  header: {
    /** The way back: the map's picture and one word. */
    map: "Map",
    home: "Map: back to the homepage",
    about: "About",
    workMenu: "Case studies",
    menu: "Menu",
    appearance: "Appearance",
    styleGuideLink: "See the style guide",
  },

  themeSwitcher: {
    legend: "Appearance",
    choices: { light: "Light", dark: "Dark", contrast: "High contrast" },
  },

  motionSwitch: {
    label: "Reduce motion",
    device: "On, because your device asks for reduced motion.",
  },

  inspector: {
    title: "Inspector",
    description: "What each element is, and which tokens it resolves to.",
    component: "Component",
    element: "Element",
    inside: "inside",
    tokens: "Tokens",
    noToken: "no token",
    type: "Type",
    family: "Family",
    size: "Size",
    weight: "Weight",
    leading: "Leading",
    rule: "Rule",
    empty: "Hover or tab to any element to inspect it.",
    exit: "Esc to exit",
    faces: {
      display: "Archivo — display",
      body: "Inter Tight — body",
      mono: "IBM Plex Mono — interface",
    },
    properties: {
      "background-color": "Surface",
      color: "Text",
      "border-top-color": "Border",
      "outline-color": "Ring",
    } as Record<string, string>,
    /**
     * What governs each component. Only slots with a rule worth stating are
     * listed; the rest report their tokens and nothing invented.
     */
    rules: {
      button:
        "Every variant pairs a surface with its foreground. Minimum target 44px, enforced in the component.",
      "inspect-toggle":
        "aria-pressed, because it changes how the page behaves rather than submitting a value.",
      badge:
        "Pairs only: a badge never sets a foreground its surface doesn’t own.",
      "person-tag":
        "One face and one shade of blue per person, the same wherever they appear.",
      "site-header":
        "The map on the left, the case studies in the middle, everything else on the right. The same on every page.",
      "theme-switcher":
        "Radio inputs, so arrow-key navigation and correct announcements come from the platform.",
      table:
        "A grid of facts as a real table: header cells name their column, and the first cell of each row names its row.",
      icon: "Decorative: aria-hidden, in currentColor. The control or link around it carries the name.",
      "page-title":
        "The page’s one <h1>, in the display face at a size that scales with the window.",
    } as Record<string, string>,
  },

  /** The homepage: a small 3D map of the work, and the panels it opens. */
  map: {
    title: "Product designer",
    /** Two short paragraphs, above or beside the map. */
    intro: [
      "I lead design at Vimocity, building tools that keep utility crews safe. I’m also a huge fan of using AI (safely) to improve how we build them.",
      "Since I’m a visual person, I built a small world to show you how it works. Unlike The Sims, you don’t have to feed the people.",
    ],
    /** What the picture shows, for someone who can’t see it. */
    alt: "A small model world on a green plate. A factory with a conveyor belt turns requests into features, a yard in front shows crews using them, and a cabin stands in the woods behind.",
    hint: {
      turns: "Pick an area, or drag to turn it.",
      still: "Pick an area.",
    },
    areasLabel: "Areas",
    areas: {
      pipeline: "Product pipeline",
      features: "Features",
      studio: "Content Studio",
    },
    reset: "Reset",
    era: { label: "Factory version", before: "Before AI", now: "Now" },
    backlog: "Backlog",
    pipeline: {
      lead: {
        now: "Linear brings in every request. The steps that glow use AI.",
        before: "The same belt, run by hand. Every step waited on a person.",
      },
      cta: "Build a feature with AI",
      usesAi: "uses AI",
      incoming: "What comes in",
      kinds: {
        request: "Request",
        idea: "Idea",
        bug: "Bug",
        refinement: "Refinement",
      },
      sourcesLabel: { now: "Powered by", before: "Working from" },
      steps: {
        now: {
          sorter: {
            name: "Sorter",
            line: "Everything starts with its root problem. What doesn’t hold up goes to the backlog.",
          },
          prototype: {
            name: "Prototype",
            line: "An AI agent mocks up the first prototype in real VimUI components.",
          },
          tests: {
            name: "User tests",
            line: "Codex runs the first round with AI personas, so customers only try versions that already hold up.",
          },
          code: {
            name: "Code",
            line: "The tested prototype becomes production code in a pull request.",
          },
          gate: {
            name: "Design gate",
            line: "The guardrails check every pull request and block any that misuse the design system.",
          },
          review: {
            name: "Developer review",
            line: "Codex can go first and fix the clear issues. Developers spend their time on what needs judgment.",
          },
          release: {
            name: "Release pipeline",
            line: "Approved features run through automated tests, then ship.",
          },
        },
        before: {
          sorter: {
            name: "Sorter",
            line: "Everything starts with its root problem. What doesn’t hold up goes to the backlog.",
          },
          prototype: {
            name: "Figma mockup",
            line: "I drew every prototype by hand in Figma.",
          },
          tests: {
            name: "Customer tests",
            line: "We ran every test by hand. There were far fewer, so it took longer and showed less of the picture.",
          },
          handoff: {
            name: "Design handoff",
            line: "Developers worked out how each Figma design should translate into code.",
          },
          code: {
            name: "Code",
            line: "Developers built each screen by hand.",
          },
          gate: {
            name: "Design review",
            line: "I compared every page with the design by hand.",
          },
          review: {
            name: "Developer review",
            line: "Developers reviewed every change with no first pass from AI.",
          },
          qa: {
            name: "QA",
            line: "QA tested each feature by hand after developer review.",
          },
          release: {
            name: "Release",
            line: "Each feature waited for QA to finish testing it by hand.",
          },
        },
      } as Record<
        "now" | "before",
        Partial<Record<string, { name: string; line: string }>>
      >,
      sources: {
        now: {
          vimui: {
            name: "VimUI design system",
            line: "A package of components and tokens, in its own repo.",
          },
          guardrails: {
            name: "AI guardrails",
            line: "Rules inside each codebase. The agents write from them, and the design gate checks against them.",
          },
          agents: {
            name: "Claude Code + Codex",
            line: "Claude Code builds prototypes and code. Codex runs the persona tests and the first review.",
          },
        },
        before: {
          vimui: {
            name: "Figma library",
            line: "VimUI started as a Figma library that people applied by hand.",
          },
        },
      } as Record<
        "now" | "before",
        Partial<Record<string, { name: string; line: string }>>
      >,
    },
    /** The two feature cards: how each study opens, and its reel of stops. */
    features: {
      openAt: "Open {name} at one stop",
      cards: {
        "daily-movement": {
          cta: "Walk through a day",
          stops: [
            { slide: "reminder", name: "Reminder", time: "6:30" },
            { slide: "crew-meeting", name: "Crew meeting", time: "6:45" },
            { slide: "desk", name: "At a desk", time: "10:28" },
            { slide: "leaderboard", name: "Leaderboard", time: "2:00" },
            { slide: "prize", name: "Prize", time: "4:00" },
          ],
        },
        "content-sharing": {
          cta: "Follow a video",
          stops: [
            { slide: "problem", name: "Problem" },
            { slide: "find-and-share", name: "Find and share" },
            { slide: "edit-once", name: "Edit once" },
            { slide: "iterations", name: "Iterations" },
          ],
        },
      } as Record<
        string,
        {
          cta: string;
          stops: { slide: string; name: string; time?: string }[];
        }
      >,
      soon: "Internal tools · Coming soon",
    },
  },

  /** The controls around a case study's slides. `{name}` is filled in. */
  deck: {
    back: "Back",
    backTo: "Back to {name}",
    next: "Next",
    nextTo: "Next: {name}",
    nextStudy: "Next case study",
    nextStudyNamed: "Next case study: {name}",
    timeline: "Timeline",
    follow: "Follow one person",
    stopFollowing: "Stop following {name}",
    asPage: "One page",
    asPageLong: "Show as one page",
    asSlides: "Slides",
    asSlidesLong: "Show as slides",
    realScreen: "See the real screen",
    close: "Close",
    people: {
      field: "Field crews",
      lead: "Crew leaders",
      desk: "Desk workers",
      admin: "Admins",
      safety: "Safety leaders",
    },
    facts: {
      role: "Role",
      platform: "Platform",
      timeline: "Timeline",
      outcome: "Key outcome",
    },
  },

  /**
   * The words inside the case studies' moving pictures. Each `label` says what
   * a scene shows, for someone who can't see it. Names, teams and points are
   * sample data.
   */
  scenes: {
    crewMeeting: {
      label:
        "Five crew members in hard hats do the Daily 5 together, following the video on the tailboard tablet. Everyone gets credit, and the 6:45 crew meeting is checked off.",
      board: "Today’s tailboard",
      jobs: [
        { name: "6:45 Crew meeting", note: "Daily 5, all hands" },
        { name: "7:30 Pole replacement", note: "Traffic control needed" },
        { name: "12:15 Line inspection", note: "Miles 4 to 11" },
      ],
      title: "Group Daily 5",
      people: "Line crew 4, {of} people",
      credit: "Line crew 4, {n} of {of} get credit",
      moves: [
        "Side stretch",
        "Other side",
        "Overhead reach",
        "Arm circles",
        "Lunge",
      ],
      done: "Daily 5 completed",
    },
    desk: {
      label:
        "A monitor on an office desk. A V-minder reminder slides in, Watch plays the move, and V-minder shows four of four moves, which completes the Daily 5.",
      app: "V-minder",
      time: "10:28 AM",
      reminder: "Time for a shoulder warm-up",
      watch: "Watch",
      snooze: "Snooze",
      count: "{n} of 4 moves",
      move: "Shoulder warm-up",
      moves: ["Neck rolls", "Wrist circles", "Hip opener", "Shoulder warm-up"],
      done: "Daily 5 completed",
    },
    race: {
      label:
        "A team leaderboard. The fifth person on Yard crew completes the Daily 5, and the team passes Operations into first place.",
      title: "Team leaderboard",
      when: "Last day",
      today: "today",
      teams: [
        { name: "Operations", done: "45 of 50", all: "45 of 50" },
        { name: "Yard crew", done: "4 of 5", all: "5 of 5" },
        { name: "Substation", done: "9 of 10", all: "9 of 10" },
        { name: "Line crew 4", done: "5 of 5", all: "5 of 5" },
        { name: "Office", done: "14 of 20", all: "14 of 20" },
      ],
      news: { title: "Daily 5 completed", who: "Dev K., Yard crew" },
    },
    prize: {
      label:
        "Challenge admin. Yard crew finished first, and the last admin task is awarding the prize.",
      title: "Spring team challenge",
      when: "Ended today",
      team: "Yard crew",
      place: "1st place: team lunch",
      tasksTitle: "Admin tasks",
      count: "{n} of 3 done",
      tasks: [
        "Add participants",
        "Publish the challenge",
        "Award the team prize",
      ],
      award: "Award prize",
      awarded: "Prize awarded",
    },
    challengeTypes: {
      kept: "Kept",
      retired: "Retired",
      leaderboard: {
        label:
          "Team leaderboard. Yard crew finished first with 1,145 points, five ahead of Operations.",
        kind: "Team leaderboard",
        title: "Spring team challenge",
        when: "Ended April 14",
        teams: [
          { name: "Yard crew", points: "1,145" },
          { name: "Operations", points: "1,140" },
          { name: "Substation", points: "1,010" },
          { name: "Line crew 4", points: "925" },
          { name: "Office", points: "860" },
        ],
      },
      individual: {
        label: "Individual target. Three of seven raffle tickets earned.",
        kind: "Individual target",
        title: "April individual challenge",
        when: "Ends April 30",
        count: "3",
        of: "of 7 raffle tickets",
        rule: "A ticket every 3 Daily 5s",
      },
      team: {
        label: "Team target. Three of five people have done today’s Daily 5.",
        kind: "Team target",
        title: "Morning shift Daily 5",
        when: "3 of 5 done today",
        people: [
          { name: "Jordan R.", done: true },
          { name: "Marcus T.", done: true },
          { name: "Dev K.", done: true },
          { name: "Ana L.", done: false },
          { name: "Sam P.", done: false },
        ],
      },
    },
    playlist: {
      name: "Working in the heat",
      count: { one: "1 video", other: "{n} videos" },
      videos: {
        brief: "Pre-job briefing basics",
        field: "Shoulder warm-up",
        heat: "Heat stress basics",
        lift: "Electrical panel checks",
        shoulder: "Working at height",
        stretch: "Seated stretch",
        water: "Heat and hydration",
        sun: "Heat on the job",
        trench: "Trench ladder safety",
      },
    },
    /** Where a shared playlist plays, and who sees it there. */
    places: {
      tailboard: { name: "Tailboard", how: "Embedded on the tablet" },
      breakRoom: { name: "Break room", how: "Looping on the TV" },
      page: { name: "Shared page", how: "Opens from a link" },
      people: {
        field: "Field crews",
        lead: "Crew leaders",
        safety: "Safety leaders",
      },
    },
    signInWall: {
      label:
        "The video library app. The videos load, then a sign-in screen covers them. Every tap on a video ends at the sign-in screen.",
      title: "Sign in to watch",
      people: "Field crews",
    },
    findAndShare: {
      label: "Where the playlist goes",
      search: "Search videos",
      none: "No videos match",
      share: "Share",
      shared: "Shared",
      again: "Share again",
    },
    editOnce: {
      label: "Edit the playlist and watch three places update",
      first: "Plays first",
      toTop: "Play {name} first",
      remove: "Remove {name}",
      add: "Add a video",
      addOne: "Add {name}",
      empty: {
        title: "Nothing to play yet",
        line: "Add a video to the playlist",
      },
      changed: "{count}. All three places now play {name} first.",
      emptied: "The playlist is empty",
    },
    searchRetest: {
      label: "Version",
      versions: ["What we tested", "The next day"],
      search: "Search",
      kind: "Type",
      kinds: { all: "All", videos: "Videos", documents: "Documents" },
      documents: ["Work permit", "Permit checklist"],
      clear: "Clear {name}",
      quoted: "“{query}”",
      nothing: "No results for “{query}”",
      stillOn: "“{kind}” is still on",
      learned: {
        tested: "All four testers got stuck here",
        fixed: "Clearing the search clears the type",
      },
    },
    quickFix: { from: "Tested", to: "Fixed" },
    mismatched: {
      label:
        "Four cards for the same video. One uses raw colors, one uses a font we don’t have, one cuts off its title, and one is a copy of a VimUI card.",
      video: "Electrical panel checks",
      raw: { problem: "Raw colors", length: "4 min", action: "Save" },
      font: {
        problem: "A font we don’t have",
        length: "Duration: 4:00",
        action: "Watch now",
      },
      cut: {
        problem: "Title runs off",
        title: "Electrical panel checks for crews",
        action: "Play",
      },
      copied: {
        problem: "A copy of a VimUI card",
        length: "4 min",
        action: "+ Save",
      },
    },
    /** One feature, from the brief to the UX review. */
    build: {
      pick: "Pick for me",
      shipped: "Shipped",
      blocked: "Merge blocked",
      gate: {
        title: "Design gate",
        passed: "Rules passed",
        fix: "Fix",
        break: "Break",
        /** Read out in place of "Fix": which rule the button is for. */
        named: "{action}: {rule}",
        fixAll: "Fix all with AI",
        fixOne: "Fix with AI",
        fixing: "Fixing",
        /** Each rule, and what the gate says when it's broken. */
        rules: {
          color: {
            name: "Colors come from tokens",
            broken: "Raw color #1fd6a6",
          },
          type: {
            name: "Type is on the scale",
            broken: "A font and size we don’t have",
          },
          fit: {
            name: "Fits every breakpoint",
            broken: "Runs off the screen on a phone",
          },
          states: {
            name: "Shows when it’s loading",
            broken: "Blank until it loads",
          },
          components: {
            name: "Components come from VimUI",
            broken: "Warning: same custom button in 3 places",
          },
        },
      },
      review: {
        wait: {
          title: "Rules first, then the UX",
          body: "Nothing reaches my review until it passes the design gate.",
          back: "Back to the design gate",
        },
        ask: {
          title: "Does the UX fit the job?",
          call: "Both passed every rule. You make the call.",
        },
        advice: "AI recommendation",
        comparing: "Comparing both versions",
        pick: "AI pick",
        versions: "Version",
        version: "Version {letter}",
        rules: "Rules",
        ship: "Ship this one",
        shipNamed: "Ship: {name}",
        fits: {
          status: "Approved and merged",
          title: "It fits the job",
          mark: "Shipped",
          again: "Build another",
        },
        misses: {
          status: "Sent back",
          title: "It doesn’t fit the job",
          mark: "Sent back",
          again: "Try the other version",
        },
        /** How the visitor's call compares with the AI's. */
        verdicts: {
          agreed: "You agreed with the AI.",
          misled:
            "The AI picked this one too. It compared the screens and missed the job.",
          overruled:
            "You overruled the AI. It missed how much team size matters.",
          declined: "The AI had picked the other version.",
        },
      },
      /** What each one asks for, then its two versions. */
      features: {
        signIn: {
          name: "Sign a crew in on a shared terminal",
          job: "The crew signs in on a shared terminal, and their email is on their phones.",
          versions: [
            {
              name: "Email a link",
              advice:
                "Fewest steps, but the link signs in the phone, not the terminal.",
              result:
                "The link signs in the phone that opened it. The terminal is still locked.",
              history: "We designed this one first.",
            },
            {
              name: "Email a six-digit code",
              advice:
                "One more step, and it signs in the screen they’re standing at.",
              result:
                "They read the code on the phone and type it on the terminal.",
              history: "This is what we shipped.",
            },
          ],
        },
        teams: {
          name: "Rank teams of different sizes",
          job: "A crew of 5 competes with a department of 50, and both need a reason to keep playing.",
          versions: [
            {
              name: "Rank by total completed",
              advice: "Rewards the most activity, with one number to compare.",
              result:
                "All five people on the yard crew did it, and they’re still last. They can’t ever win.",
              history: "",
            },
            {
              name: "Rank by share of the team",
              advice: "A percentage hides how much each team did.",
              result:
                "Five of five beats forty-five of fifty, so a small crew can win.",
              history: "This is what we shipped.",
            },
          ],
        },
        streak: {
          name: "Show someone their streak",
          job: "Someone glances at their phone and wants to know if the streak is still going.",
          versions: [
            {
              name: "A color for every number",
              advice: "Four colors compete, so nothing stands out first.",
              result:
                "Every color is a real token, but none of them mean anything. A best streak in red reads as an error.",
              history: "This was our first draft.",
            },
            {
              name: "Two colors, two meanings",
              advice:
                "Color marks the streak and leaves the other numbers plain.",
              result:
                "Days in a row join into one shape, so the streak reads at a glance, even without color.",
              history: "This is what we shipped.",
            },
          ],
        },
      },
      /** The words on the features themselves. */
      art: {
        signIn: {
          title: "Sign in",
          fields: [
            { label: "Company", value: "Acme Utility" },
            { label: "Work email", value: "sam@acme.example" },
          ],
          action: "Continue",
          terminal: "Shared terminal",
          phone: "Their phone",
          link: {
            ask: {
              title: "Check your email",
              line: "Open the link to sign in",
            },
            late: { title: "Still signed out", line: "Waiting for the link" },
            message: {
              title: "New email",
              action: "Sign in",
              done: "Signed in",
              where: "on the phone",
            },
          },
          code: {
            ask: "Enter your code",
            yours: "Your code",
            done: "Signed in",
          },
        },
        teams: {
          title: "Team leaderboard",
          draft: ["Yard crew", "Operations", "Office"],
          action: "Join challenge",
          sizes: {
            large: "Operations, 50",
            middle: "Office, 20",
            small: "Yard crew, 5",
          },
        },
        streak: {
          title: "Your Daily 5",
          current: "Current streak",
          best: "Best streak",
          month: "This month",
          year: "This year",
          days: ["M", "T", "W", "T", "F", "S", "S"],
          mistake: "Error?",
          action: "Mark complete",
        },
      },
    },
  },

  about: {
    title: "About me",
    metaTitle: "About",
    /** The path in brief, then one line of who he is outside work. */
    bio: [
      "My first work was designing and building websites for clients. At Vimocity, I began in design, video, and motion graphics, then moved into designing and building the platform itself.",
      "Outside work, I’m a dog and human dad in Seattle, and I love coffee, breweries, and travel. Our last trip was Greece and Turkey; Scotland is next.",
    ],
    cta: "Message me on LinkedIn",
    resume: {
      title: "Resume",
      sections: {
        summary: "Summary",
        skills: "Skills",
        experience: "Experience",
        earlier: "Earlier and concurrent",
        selectedWork: "Selected work at Vimocity",
        education: "Education",
      },
    },
    site: {
      title: "How this site is built",
      body: "The map on the homepage is a 3D scene drawn in your browser with Three.js. A still picture of it loads first, so every page works before the 3D code arrives, and works without it on an older phone. Everything else is Next.js and a small component library I wrote for this site, held to its own rules by the same kind of checks I run at work.",
      styleGuide: "Style guide",
      source: "Source code",
      vimui: "VimUI, Vimocity’s public design system",
    },
  },

  notFound: {
    eyebrow: "404",
    title: "That page doesn’t exist",
    body: "The link may be out of date, or I may have moved something. Neither is your fault.",
    home: "Go to the homepage",
    work: "Or see my work",
  },

  styleGuide: {
    title: "Style guide",
    metaDescription:
      "The tokens, type, and components this site is built from, measured live in whichever theme you’re viewing.",
    intro:
      "The parts this site is built from, and the rules that hold them together. Nothing here is a screenshot: the values are read from this page, and the components are the ones the site uses.",
    nav: "Style guide sections",
    sections: {
      color: "Color",
      contrast: "Contrast",
      typography: "Typography",
      motion: "Motion",
      components: "Components",
      rules: "Rules",
    },
    /** rich */
    color:
      "Every surface has a text color of its own, so anything written as <code>bg-card text-card-foreground</code> is readable in every theme. A theme is the same names with different values. Switch it here and watch the values change.",
    /** rich */
    contrast:
      "Measured between a surface and what’s drawn on it. WCAG AA asks for 4.5:1 for body text, and AAA for 7:1, which the high-contrast theme clears on every pair. <code>npm run check:contrast</code> does the same math before anything merges.",
    /** rich */
    typography:
      "Archivo for headings, Inter Tight for reading, and IBM Plex Mono for labels, tables, and code.",
    typeSamples: {
      display: {
        label: "Display · Archivo 600",
        sample: "Design systems and the standards behind them",
      },
      heading: {
        label: "Heading · Archivo 600",
        sample: "VimUI: Vimocity’s design system, built in code",
      },
      body: {
        label: "Body · Inter Tight 400",
        sample:
          "I design products and write the frontend code they’re built from.",
      },
      label: {
        label: "Label · IBM Plex Mono 400, uppercase, 0.14em",
        sample: "Selected work",
      },
    },
    /** rich */
    motion:
      "Five durations and two curves, for everything a click or a tap sets off. The scenes in the case studies keep their own time, on the same curves.",
    /** rich */
    components:
      "cksUI is this site’s component library: shadcn/ui patterns, copied in as source and rewritten onto the tokens above. The code beside each one is printed from the same tree it’s rendered from, so the two can’t disagree.",
    inspector:
      "Turn on the inspector, then point at anything on this page or tab to it. It names the component, its tokens, and the rule behind them.",
    inspect: "Inspect this page",

    /** rich */
    rulesIntro:
      "Each rule is written down in <code>CLAUDE.md</code>, loaded into the coding agent from the same file, and checked by a machine before anything merges. It holds whether a person or an agent wrote the change.",
    /**
     * One row per rule: what it says, why it exists, and what enforces it.
     * `check` is a command or rule name, shown as code.
     */
    rules: [
      {
        title: "Colors come from tokens",
        why: "No hex, rgb, or palette colors in markup. A raw value is the one place a theme cannot reach.",
        check: "ck/no-raw-color",
      },
      {
        title: "Sizes come from the scale",
        why: "No pixel values written into a class. A one-off number is how two components end up a pixel apart.",
        check: "ck/no-arbitrary-px",
      },
      {
        title: "Every surface is drawn with a measured text color",
        why: "Any foreground will do, as long as the pair is one the contrast check measures. New tokens are not invented just to make a pair.",
        check: "ck/paired-surface",
      },
      {
        title: "Every pair clears WCAG AA",
        why: "AAA in the high-contrast theme. Measured in all three themes and both modes, from the same file the site is styled with.",
        check: "npm run check:contrast",
      },
      {
        title: "Components say what they are",
        why: "Every library component sets data-slot, so the inspector can name it and a reviewer can find it.",
        check: "ck/require-data-slot",
      },
      {
        title: "Words live in the dictionary, not the markup",
        why: "Pages read copy from the locale file; library components take it as props. That is what makes a translation a new file rather than a rewrite.",
        check: "ck/no-literal-copy",
      },
      {
        title: "Movement eases, and names what moves",
        why: "Every transition uses a duration token and one of the two curves, and nothing moves under reduced motion. A transition list names translate, scale, or rotate, the properties Tailwind moves things with, so movement can never snap while the color fades.",
        check: "ck/transition-names-movement",
      },
      {
        title: "Markup is accessible",
        why: "Semantic elements, keyboard-operable controls, real labels. The strict rule set, with no rules switched off to pass.",
        check: "jsx-a11y/strict",
      },
      {
        title: "It works in every browser",
        why: "The main paths run in Chrome, Firefox, and Safari’s engine, on a desktop and a phone. Every slide is scanned for accessibility problems in all three themes.",
        check: "npm run e2e",
      },
      {
        title: "The map has a budget",
        why: "Limits on what the page downloads and how much it draws each frame. The 3D part never downloads for someone saving data.",
        check: "e2e/budget.spec.ts",
      },
      {
        title: "One spelling, one number, nothing internal",
        why: "House spellings and repeated figures stay consistent, stock phrasing is flagged, and nothing private reaches this public repository: no ticket keys, workspace links, or email addresses.",
        check: "npm run check:copy",
      },
      {
        title: "Every page scores 100",
        why: "Accessibility, best practices, and SEO on Lighthouse’s mobile profile, on every pull request.",
        check: "npm run lighthouse",
      },
    ],
    rulesReview:
      "What a machine cannot judge is a checklist the design-review skill walks through before a change ships: whether a token is the right one, whether a layout holds at a breakpoint, and whether the empty and error states exist. The ux-writing skill does the same for copy: voice, length, and one name per thing.",
    rulesSource: "Read the rules and the lint plugin on GitHub",

    tokenTable: {
      pairs: "Surface and foreground pairs",
      structure: "Structure",
      labels: {
        background: "Page",
        card: "Card",
        muted: "Muted",
        primary: "Primary",
        accent: "Accent",
        border: "Border",
        input: "Input",
        ring: "Ring",
      } as Record<string, string>,
      notes: {
        border: "Decorative hairline",
        input: "Control boundary · 3:1",
        ring: "Focus indicator · 3:1",
      } as Record<string, string>,
    },

    contrastTable: {
      measuring: "Measuring the current theme…",
      caption:
        "Contrast ratio of each token pair in the current theme, with WCAG AA and AAA results",
      /** Keyed `surface/foreground`, matching lib/contrast.ts. */
      pairs: {
        "background/foreground": "Background / text",
        "card/card-foreground": "Card / text",
        "muted/muted-foreground": "Muted / text",
        "primary/primary-foreground": "Primary / text",
        "accent/accent-foreground": "Accent / text",
        "background/muted-foreground": "Background / secondary text",
        "background/input": "Background / control edge",
        "background/ring": "Background / focus ring",
      } as Record<string, string>,
      pair: "Pair",
      ratio: "Ratio",
      pass: "Pass",
      /** `{floor}` is replaced with the required ratio. */
      fail: "Fail · needs {floor}:1",
    },

    motionPanel: {
      durations: {
        instant: {
          name: "Instant",
          use: "A press. It lands before the finger lifts.",
        },
        fast: {
          name: "Fast",
          use: "Hover and focus, and anything leaving. Exits are quicker than entrances.",
        },
        base: {
          name: "Base",
          use: "Responses you look at: a card lifting, a panel or menu opening.",
        },
        moderate: {
          name: "Moderate",
          use: "A page or a slide arriving, the inspector sliding in.",
        },
        slow: {
          name: "Slow",
          use: "The furthest travel, like the map turning to a new area.",
        },
      },
      curves: {
        ease: {
          name: "Ease",
          use: "Arriving, or answering the pointer. Off at once, then settling gently.",
        },
        move: {
          name: "Ease move",
          use: "Travelling between two places already on screen.",
        },
      },
      /** `{ease}` is replaced with the curve. */
      easingLabel: "The easing curve, {ease}, plotted against a straight line",
      reduced: "Reduced motion",
      reducedOn: "On: this browser is asking for less motion.",
      reducedOff: "Off: this browser accepts motion.",
      reducedBody:
        "When it’s on, nothing travels. The belt, the truck, and the scenes hold still in their finished state, and pages keep a short fade. The switch in the menu does the same for anyone whose device doesn’t ask.",
    },

    playground: {
      component: "Component",
      rendered: "Rendered",
      renderedLabel: "Rendered component",
      source: "Source",
    },

    /**
     * The playground's specimens, keyed by recipe id in
     * app/[lang]/(site)/style-guide/_recipes.tsx. Option keys are the recipe's
     * own; only the labels here are shown.
     */
    recipes: {
      button: {
        name: "Button",
        description:
          "Each variant pairs a surface with its text color. The 44px minimum height is set here, so no page has to remember it.",
        controls: { variant: "Variant", size: "Size", state: "State" },
        sample: "See the case study",
      },
      badge: {
        name: "Badge",
        description: "A small label for a tool, a platform, or a result.",
        controls: { variant: "Variant", label: "Label" },
        samples: ["Next.js", "Web portal", "AA pass"],
      },
      "person-tag": {
        name: "Person tag",
        description:
          "Who a part of the product is for. Each person has one face and one shade of blue, in every case study.",
        controls: { person: "Person" },
        people: {
          field: "Field crews",
          lead: "Crew leaders",
          desk: "Desk workers",
          admin: "Admins",
          safety: "Safety leaders",
        },
      },
      eyebrow: {
        name: "Eyebrow",
        description:
          "The small uppercase label over a section. Before it existed, the same style was written by hand 33 times in 10 spellings.",
        controls: { tone: "Tone", size: "Size" },
        sample: "Case study",
      },
      icon: {
        name: "Icon",
        description:
          "Heroicons’ outline set, copied in one path at a time. They take the color of the text beside them and are hidden from screen readers.",
        controls: { name: "Name" },
      },
      table: {
        name: "Table",
        description:
          "Real table markup, so rows and columns are announced as rows and columns. It scrolls sideways on a narrow screen rather than breaking its words.",
        sample: {
          label: "Platforms and what they share",
          platform: "Platform",
          tokens: "Tokens",
          components: "Components",
          rows: [
            ["Web portal", "Source of truth", "VimUI"],
            ["iOS", "Copied by hand", "Its own"],
            ["Windows", "Copied by hand", "Its own"],
          ],
        },
      },
    },
  },
};

export type Messages = typeof en;
