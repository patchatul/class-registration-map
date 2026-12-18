import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { Plan } from "@/types";
import { findBuilding } from "./buildings";
import {
  DAYS,
  DAY_NAMES,
  classLabel,
  findConflicts,
  formatRange,
  formatTime,
  legsForDay,
  stopsForDay,
} from "./schedule";
import { formatMiles, getWalk } from "./walk";

const USF_GREEN: [number, number, number] = [0, 103, 71];

/** Builds the PDF for a plan (week table, daily walks, online classes). */
export async function buildPlanPdf(plan: Plan): Promise<jsPDF> {
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const left = 40;
  const pageBottom = doc.internal.pageSize.getHeight() - 40;

  doc.setFillColor(...USF_GREEN);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 56, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text(`USF Class Map - ${plan.name}`, left, 36);
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(10);
  doc.text(`Saved ${new Date().toLocaleDateString()}`, left, 74);

  const conflicts = findConflicts(plan.classes);
  const rows = plan.classes.flatMap((c) =>
    c.meetings.map((m) => [
      classLabel(c) +
        (c.title ? `\n${c.title}` : "") +
        (conflicts.has(c.id) ? "\n(time conflict)" : ""),
      c.crn ?? "",
      m.days.join(" ") || "-",
      formatRange(m.start, m.end) || "No set time",
      m.mode === "online"
        ? "Online"
        : m.mode === "tba"
          ? "Room TBA"
          : `${m.buildingCode} ${m.room}`.trim() +
          (findBuilding(m.buildingCode) ? `, ${findBuilding(m.buildingCode)!.name}` : ""),
    ]),
  );

  autoTable(doc, {
    startY: 86,
    head: [["Class", "CRN", "Days", "Time", "Where"]],
    body: rows.length ? rows : [["No classes in this plan", "", "", "", ""]],
    headStyles: { fillColor: USF_GREEN },
    styles: { fontSize: 9 },
    margin: { left, right: left },
  });

  let y =
    (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 28;
  const line = (text: string, size = 10, bold = false) => {
    if (y > pageBottom) {
      doc.addPage();
      y = 48;
    }
    doc.setFontSize(size);
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.text(text, left, y);
    y += size + 6;
  };

  line("Daily walks", 13, true);
  for (const day of DAYS) {
    const stops = stopsForDay(plan.classes, day);
    if (stops.length === 0) continue;
    y += 4;
    line(DAY_NAMES[day], 11, true);
    const legs = legsForDay(stops);
    for (let i = 0; i < stops.length; i++) {
      const s = stops[i];
      line(
        `${i + 1}. ${formatTime(s.meeting.start)}  ${classLabel(s.classItem)}${s.classItem.title ? ` ${s.classItem.title}` : ""}  -  ${s.meeting.buildingCode} ${s.meeting.room}`,
      );
      const leg = legs[i];
      if (!leg) continue;
      if (leg.sameBuilding) {
        line(`      same building, ${leg.gapMinutes} min until next class`, 9);
        continue;
      }
      const walk = await getWalk(leg.from.meeting.buildingCode, leg.to.meeting.buildingCode);
      if (!walk) {
        line(`      walk unknown (building not on map), ${leg.gapMinutes} min gap`, 9);
        continue;
      }
      const tight =
        leg.gapMinutes < 0
          ? "  - CLASSES OVERLAP"
          : leg.gapMinutes < walk.minutes
            ? "  - NOT ENOUGH TIME"
            : "";
      line(
        `      walk ${walk.from} -> ${walk.to}: ${walk.minutes} min, ${formatMiles(walk.miles)}${walk.approx ? " (estimate)" : ""}, ${Math.max(0, leg.gapMinutes)} min gap${tight}`,
        9,
      );
    }
  }

  const online = plan.classes.filter((c) => c.meetings.some((m) => m.mode === "online"));
  if (online.length) {
    y += 4;
    line("Online", 11, true);
    for (const c of online) line(`- ${classLabel(c)}${c.title ? ` ${c.title}` : ""}`);
  }

  return doc;
}

export async function exportPlanPdf(plan: Plan) {
  const doc = await buildPlanPdf(plan);
  doc.save(`${plan.name.replace(/[^\w -]/g, "") || "plan"}.pdf`);
}
