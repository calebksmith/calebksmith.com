/**
 * The four kinds of work that come down the line, each with its own icon on a
 * 24-unit grid. One drawing serves both the 3D item on the belt and the key in
 * the panel, so they can't drift apart.
 */
export const WORK_KINDS = ["request", "idea", "bug", "refinement"] as const;
export type WorkKind = (typeof WORK_KINDS)[number];

export type IconPart = {
  /** One or more outlines that share a color. */
  d: string[];
  color: string;
  /** How far the part stands out from the one behind it, on the 3D item. */
  raised?: number;
};

const BLUE = "#2550d0";
const WHITE = "#ffffff";
const YELLOW = "#f2b01e";
const STEEL = "#6b6d75";
const RED = "#d4493b";
const TEAL = "#0f9488";

/** The bug is a pixel invader, eleven cells by eight. */
const INVADER = [
  "..#.....#..",
  "...#...#...",
  "..#######..",
  ".##.###.##.",
  "###########",
  "#.#######.#",
  "#.#.....#.#",
  "...##.##...",
];

const invader = INVADER.flatMap((row, y) =>
  [...row.matchAll(/#+/g)].map(({ index, 0: run }) => {
    const left = 1 + index * 2;
    const top = 5 + y * 2;
    return `M${left} ${top}H${left + run.length * 2}V${top + 2}H${left}Z`;
  }),
);

const dots = [7.4, 12, 16.6].map(
  (x) => `M${x - 1.5} 8.5H${x + 1.5}V11.5H${x - 1.5}Z`,
);

export const WORK_ICONS: Record<WorkKind, IconPart[]> = {
  request: [
    {
      d: [
        "M5 3H19C20.7 3 22 4.3 22 6V14C22 15.7 20.7 17 19 17H12L7 22V17H5C3.3 17 2 15.7 2 14V6C2 4.3 3.3 3 5 3Z",
      ],
      color: BLUE,
    },
    { d: dots, color: WHITE, raised: 1 },
  ],
  idea: [
    {
      d: [
        "M12 2C7.6 2 4 5.4 4 9.6C4 12.6 5.7 14.6 7.2 16C7.9 16.7 8.3 17.3 8.4 18H15.6C15.7 17.3 16.1 16.7 16.8 16C18.3 14.6 20 12.6 20 9.6C20 5.4 16.4 2 12 2Z",
      ],
      color: YELLOW,
    },
    { d: ["M8.6 18.6H15.4V22H8.6Z"], color: STEEL },
  ],
  bug: [{ d: invader, color: RED }],
  refinement: [
    { d: ["M14.6 4.8L19.2 9.4L9.4 19.2L4.8 14.6Z"], color: TEAL },
    { d: ["M16 3.4L17.4 2H19L22 5V6.6L20.6 8Z"], color: "#f08a7a" },
    { d: ["M4.8 14.6L9.4 19.2L5.4 20.6L3.4 18.6Z"], color: "#f3d3ae" },
    { d: ["M3.4 18.6L5.4 20.6L2 22Z"], color: "#2a2b30" },
  ],
};
