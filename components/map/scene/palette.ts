/**
 * The paint for the 3D map.
 *
 * These are the colors of things — grass, a hard hat, a cardboard box — not of
 * the interface, so they aren't `--ck-*` tokens and don't change with the
 * theme. The page around the map, and every label on it, does use the tokens.
 * This file is the only place the scene names a color.
 */
export const paint = {
  // Neutrals, dark to light
  ink: "#1f2024",
  coal: "#2a2b30",
  belt: "#3a3b40",
  asphalt: "#4a4b51",
  steel: "#55565c",
  chevron: "#8d9099",
  silver: "#a1a1aa",
  ash: "#d4d4d8",
  mist: "#e4e4e7",
  paper: "#f4f4f5",
  plaster: "#f2f0ec",
  white: "#ffffff",

  // Vimocity's blues, and glass
  blue: "#2550d0",
  blueLift: "#5b7fe8",
  blueSoft: "#93aaff",
  denim: "#4f6bd8",
  sky: "#d7e0fa",
  note: "#bfdbfe",
  glass: "#7f9cc4",
  window: "#7fb0e6",
  scan: "#7fdcff",
  curtain: "#c4e8ff",
  curtainGlow: "#38b6ff",

  // What powers the line: the design system, the coding agents
  vimui: "#149bf0",
  vimuiPale: "#d3e8fb",
  vimuiSpark: "#d9f3ff",
  logo: "#0874e7",
  logoLight: "#2accff",
  agents: "#e2764f",
  agentsPale: "#f6d9cb",
  agentsSpark: "#ffe0cf",
  dull: "#a9b3b1",
  dullLogo: "#7c939e",
  dullMark: "#e8ecee",
  dullSeam: "#8b9694",

  // Signals and gear
  hat: "#f5b54a",
  gold: "#f2b01e",
  goldGlow: "#b97a08",
  amber: "#f59e0b",
  lamp: "#fde68a",
  orange: "#f97316",
  lime: "#c4d92e",
  red: "#d4493b",
  blush: "#ffb4a8",
  green: "#22c55e",
  teal: "#0f9488",
  pinned: "#fecaca",

  // Ground and buildings
  grass: "#7d8f62",
  meadow: "#8a9b70",
  soil: "#5a4636",
  bedrock: "#4a3a2d",
  concrete: "#c9c4ba",
  curb: "#b9b4aa",
  stone: "#a8a39a",
  floor: "#e7e3dc",
  tunnel: "#d6d1c8",
  carpet: "#8f96a5",
  partition: "#b9bec9",
  wood: "#8a6a4b",
  woodDark: "#6b5139",
  plank: "#d9c7a7",
  roof: "#3f3a36",
  pine: "#47613f",
  pineLight: "#55734a",

  skin: "#e8c8a8",
  hair: "#3b2a20",
} as const;

export const SKIN = [
  "#e8c8a8",
  "#8d5a3b",
  "#c68e63",
  "#5e3b28",
  "#f0d3b8",
] as const;

export const HATS = [
  paint.hat,
  paint.white,
  paint.blue,
  paint.hat,
  paint.white,
] as const;
