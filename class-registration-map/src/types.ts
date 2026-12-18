export type Day = "M" | "T" | "W" | "TH" | "F";

export interface InPersonMeeting {
  mode: "in-person";
  days: Day[];
  start: string; // "09:30"
  end: string; // "10:45"
  buildingCode: string; // "CWY"
  room: string; // "107"
}

export interface OnlineMeeting {
  mode: "online";
  days: Day[]; // empty when the class has no set meeting time
  start?: string;
  end?: string;
}

/** Room and time not set yet in Banner ("TBA"); never on the map. */
export interface TbaMeeting {
  mode: "tba";
  days: Day[];
  start?: string;
  end?: string;
}

export type Meeting = InPersonMeeting | OnlineMeeting | TbaMeeting;

export interface ClassItem {
  id: string;
  course: string; // "CDA 4205"
  section?: string; // "001"
  crn?: string;
  title?: string;
  credits?: number;
  meetings: Meeting[]; // a lecture and a lab can meet in different buildings
  source: "manual" | "banner";
  color?: number; // index into PALETTE (src/lib/colors.ts)
}

export interface Plan {
  id: string;
  name: string;
  term: string; // Banner term code, e.g. "202701" = Spring 2027
  classes: ClassItem[];
}

/** Upcoming registration term from Banner. */
export interface TermInfo {
  code: string; // "202701"
  description: string; // "Spring 2027"
}

/** A course code suggestion while typing, e.g. "CDA 4205". */
export interface CourseSuggestion {
  code: string; // "CDA4205"
  label: string; // "CDA 4205"
  title?: string; // "Computer Architecture"
}

/** One Banner section of a course, already filtered to Tampa + online. */
export interface SectionInfo {
  crn: string;
  course: string; // "CDA 4205"
  section: string; // "001"
  title: string;
  instructor?: string;
  credits?: number;
  seatsAvailable: number;
  maxEnrollment: number;
  online: boolean;
  method: string; // "Classroom", "All Online", ...
  meetings: Meeting[];
}
