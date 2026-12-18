import type { ClassItem, Day, InPersonMeeting, Meeting } from "@/types";
import { findBuilding, type Building } from "./buildings";

export const DAYS: Day[] = ["M", "T", "W", "TH", "F"];

export const DAY_NAMES: Record<Day, string> = {
  M: "Monday",
  T: "Tuesday",
  W: "Wednesday",
  TH: "Thursday",
  F: "Friday",
};

export const toMinutes = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

/** "13:05" -> "1:05 PM" */
export const formatTime = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};

export const formatRange = (start?: string, end?: string) =>
  start && end ? `${formatTime(start)} – ${formatTime(end)}` : "";

export const todayAsDay = (): Day => {
  const map: (Day | null)[] = [null, "M", "T", "W", "TH", "F", null];
  return map[new Date().getDay()] ?? "M";
};

export const hasTime = (m: Meeting) => Boolean(m.start && m.end);

export const classLabel = (c: ClassItem) =>
  c.section ? `${c.course} ${c.section}` : c.course;

/** One in-person class meeting on a given day, placed on the map. */
export interface Stop {
  classItem: ClassItem;
  meeting: InPersonMeeting;
  building?: Building;
}

export function stopsForDay(classes: ClassItem[], day: Day): Stop[] {
  const stops: Stop[] = [];
  for (const c of classes) {
    for (const m of c.meetings) {
      if (m.mode === "in-person" && m.days.includes(day)) {
        stops.push({
          classItem: c,
          meeting: m,
          building: findBuilding(m.buildingCode),
        });
      }
    }
  }
  return stops.sort(
    (a, b) => toMinutes(a.meeting.start) - toMinutes(b.meeting.start),
  );
}

/** Walk between two back-to-back in-person classes. */
export interface Leg {
  from: Stop;
  to: Stop;
  gapMinutes: number;
  sameBuilding: boolean;
}

export function legsForDay(stops: Stop[]): Leg[] {
  const legs: Leg[] = [];
  for (let i = 0; i + 1 < stops.length; i++) {
    const from = stops[i];
    const to = stops[i + 1];
    legs.push({
      from,
      to,
      gapMinutes: toMinutes(to.meeting.start) - toMinutes(from.meeting.end),
      sameBuilding: from.meeting.buildingCode === to.meeting.buildingCode,
    });
  }
  return legs;
}

/** Ids of classes that overlap another class on the same day. */
export function findConflicts(classes: ClassItem[]): Set<string> {
  const timed: { id: string; day: Day; start: number; end: number }[] = [];
  for (const c of classes) {
    for (const m of c.meetings) {
      if (!m.start || !m.end) continue;
      for (const d of m.days) {
        timed.push({
          id: c.id,
          day: d,
          start: toMinutes(m.start),
          end: toMinutes(m.end),
        });
      }
    }
  }
  const out = new Set<string>();
  for (let i = 0; i < timed.length; i++) {
    for (let j = i + 1; j < timed.length; j++) {
      const a = timed[i];
      const b = timed[j];
      if (a.id !== b.id && a.day === b.day && a.start < b.end && b.start < a.end) {
        out.add(a.id);
        out.add(b.id);
      }
    }
  }
  return out;
}
