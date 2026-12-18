import type { ClassItem } from "@/types";

export interface ClassColor {
  bg: string; // light tint for blocks
  border: string; // strong color for bars and borders
  text: string; // readable text on the tint
}

// Distinct hues, each readable as dark text on its tint.
export const PALETTE: ClassColor[] = [
  { bg: "#e1f0e8", border: "#006747", text: "#00452f" }, // USF green
  { bg: "#e2ecfb", border: "#1d5fbf", text: "#123f80" }, // blue
  { bg: "#fdecdb", border: "#d9730d", text: "#7f3f00" }, // orange
  { bg: "#eee6fb", border: "#7a4bc9", text: "#4a2884" }, // purple
  { bg: "#dcf2f2", border: "#0f8a8a", text: "#075656" }, // teal
  { bg: "#fbe4ee", border: "#c2367a", text: "#7a1c4a" }, // pink
  { bg: "#f6f0d6", border: "#a8890c", text: "#5c4a00" }, // gold
  { bg: "#e7eaee", border: "#52606d", text: "#2d3741" }, // slate
];

const hash = (s: string) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);

/** First palette slot no class in the plan uses yet. */
export function nextColor(classes: ClassItem[]): number {
  const used = new Set(classes.map((c) => c.color));
  const free = PALETTE.findIndex((_, i) => !used.has(i));
  return free === -1 ? classes.length % PALETTE.length : free;
}

export function colorOf(c: ClassItem): ClassColor {
  const i = c.color ?? hash(c.course) % PALETTE.length;
  return PALETTE.at(i % PALETTE.length) ?? PALETTE[0];
}
