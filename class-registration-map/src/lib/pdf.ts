import { jsPDF } from "jspdf";
import type { Day, Plan } from "@/types";
import { DAY_NAMES } from "./schedule";
import type { Shot } from "./snapshot";

export interface PlanShots {
  week: Shot;
  summary: Shot | null; // stats tiles
  cards: Shot[]; // one picture per class
  days: { day: Day; map: Shot; route: Shot }[];
}

const GREEN: [number, number, number] = [0, 103, 71];
const PAGE_BG: [number, number, number] = [243, 246, 244];
const MARGIN = 24;
const BAR = 40;

/**
 * Builds a landscape PDF that looks like the app: each page is a green header bar
 * plus pictures of the week grid, each day's map and route, the plan stats and the class cards.
 */
export function buildPlanPdf(plan: Plan, term: string | null, shots: PlanShots): jsPDF {
  const doc = new jsPDF({ unit: "pt", format: "letter", orientation: "landscape" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const top = BAR + 16;
  const boxW = W - 2 * MARGIN;
  const boxH = H - top - MARGIN;
  const date = new Date().toLocaleDateString();
  let pages = 0;

  const header = (title: string) => {
    doc.setFillColor(...GREEN);
    doc.rect(0, 0, W, BAR, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(14);
    doc.text(`USF Class Map  ·  ${plan.name}`, MARGIN, 25);
    doc.setFontSize(10);
    doc.text(`${title}${term ? `  ·  ${term}` : ""}  ·  ${date}`, W - MARGIN, 25, { align: "right" });
  };

  const newPage = (title: string) => {
    if (pages++ > 0) doc.addPage();
    doc.setFillColor(...PAGE_BG);
    doc.rect(0, 0, W, H, "F");
    header(title);
  };

  /** Draw a shot as large as fits in the box, keeping its shape, centered horizontally. */
  const fit = (s: Shot, x: number, y: number, maxW: number, maxH: number) => {
    const k = Math.min(maxW / s.width, maxH / s.height);
    const w = s.width * k;
    doc.addImage(s.dataUrl, "JPEG", x + (maxW - w) / 2, y, w, s.height * k, undefined, "FAST");
  };

  // 1. Week schedule.
  newPage("Week schedule");
  fit(shots.week, MARGIN, top, boxW, boxH);

  // 2. One page per day with in-person classes: map on the left, route on the right.
  for (const d of shots.days) {
    newPage(DAY_NAMES[d.day]);
    const gap = 12;
    const mapW = boxW * 0.64;
    fit(d.map, MARGIN, top, mapW, boxH);
    fit(d.route, MARGIN + mapW + gap, top, boxW - mapW - gap, boxH);
  }

  // 3. Plan stats, then the class cards two per row; a card never splits across pages.
  const gap = 12;
  const colW = (boxW - gap) / 2;
  const cardScale = Math.min(1, colW / Math.max(...shots.cards.map((c) => c.width), 1));
  let y = top;
  newPage("Classes");
  if (shots.summary) {
    const k = Math.min(colW / shots.summary.width, 1.2);
    doc.addImage(shots.summary.dataUrl, "JPEG", MARGIN, y, shots.summary.width * k, shots.summary.height * k, undefined, "FAST");
    y += shots.summary.height * k + gap;
  }
  for (let i = 0; i < shots.cards.length; i += 2) {
    const row = shots.cards.slice(i, i + 2);
    const rowH = Math.max(...row.map((c) => c.height * cardScale));
    if (y + rowH > H - MARGIN && y > top) {
      newPage("Classes (continued)");
      y = top;
    }
    row.forEach((c, j) =>
      doc.addImage(c.dataUrl, "JPEG", MARGIN + j * (colW + gap), y, c.width * cardScale, c.height * cardScale, undefined, "FAST"),
    );
    y += rowH + gap;
  }

  return doc;
}

export function savePlanPdf(plan: Plan, term: string | null, shots: PlanShots) {
  buildPlanPdf(plan, term, shots).save(`${plan.name.replace(/[^\w -]/g, "") || "plan"}.pdf`);
}
