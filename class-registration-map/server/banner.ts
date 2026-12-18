/**
 * Read-only client for USF's public Banner 9 class search
 * (the data behind https://studentssb9.it.usf.edu/StudentRegistrationSsb).
 * Runs on the server because Banner sends no CORS headers and keeps the
 * selected term in a session cookie.
 */
import type { IncomingMessage, ServerResponse } from "node:http";
import type {
  CourseSuggestion,
  Day,
  Meeting,
  SectionInfo,
  TermInfo,
} from "../src/types";

const BASE = "https://studentssb9.it.usf.edu/StudentRegistrationSsb/ssb";
const USER_AGENT = "usf-class-map/0.1 (personal schedule planner)";
const MIN = 60_000;

// ---------- small TTL cache ----------
const cache = new Map<string, { at: number; value: unknown }>();
async function cached<T>(key: string, ttl: number, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttl) return hit.value as T;
  const value = await load();
  cache.set(key, { at: Date.now(), value });
  return value;
}

// ---------- Banner session (cookie jar), one request at a time ----------
const cookies = new Map<string, string>();
let sessionTerm: string | null = null;
let queue: Promise<unknown> = Promise.resolve();

function serial<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

async function banner(path: string, init: RequestInit = {}): Promise<Response> {
  const res = await fetch(BASE + path, {
    ...init,
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "application/json",
      Cookie: [...cookies].map(([k, v]) => `${k}=${v}`).join("; "),
      ...(init.headers ?? {}),
    },
  });
  for (const c of res.headers.getSetCookie()) {
    const [pair] = c.split(";");
    const i = pair.indexOf("=");
    if (i > 0) cookies.set(pair.slice(0, i).trim(), pair.slice(i + 1).trim());
  }
  if (!res.ok) throw new Error(`Banner ${path.split("?")[0]} -> HTTP ${res.status}`);
  return res;
}

async function startSession(term: string) {
  cookies.clear();
  await banner("/term/search?mode=search", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ term }).toString(),
  });
  sessionTerm = term;
}

// ---------- API ----------

/** Newest term that is open for registration (not "View Only"). */
export function getUpcomingTerm(): Promise<TermInfo> {
  return cached("term", 6 * 60 * MIN, async () => {
    const res = await banner("/classSearch/getTerms?searchTerm=&offset=1&max=20");
    const terms = (await res.json()) as { code: string; description: string }[];
    const open = terms.filter((t) => !/view only/i.test(t.description));
    const pick = (open.length ? open : terms).sort((a, b) => b.code.localeCompare(a.code))[0];
    if (!pick) throw new Error("No terms returned by Banner");
    return { code: pick.code, description: pick.description.replace(/\s*\(.*\)$/, "") };
  });
}

/** Course codes that start with what the student typed: "cda 42" -> CDA 4203, CDA 4205, ... */
export async function searchCourses(query: string): Promise<CourseSuggestion[]> {
  const q = query.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (q.length < 3) return [];
  const term = await getUpcomingTerm();
  return cached(`courses:${term.code}:${q}`, 60 * MIN, async () => {
    const res = await banner(
      `/classSearch/get_subjectcoursecombo?searchTerm=${encodeURIComponent(q)}&term=${term.code}&offset=1&max=15`,
    );
    const list = (await res.json()) as { code: string }[];
    // Titles ("Computer Organization") come from a per-subject lookup; skip them if it fails.
    const titles = await getSubjectTitles(q.slice(0, 3)).catch(() => new Map<string, string>());
    return list.map((c) => {
      const m = c.code.match(/^([A-Z]{3})(.+)$/);
      return {
        code: c.code,
        label: m ? `${m[1]} ${m[2]}` : c.code,
        title: titles.get(c.code),
      };
    });
  });
}

/** Run a class search in the term's Banner session (resets the form first; retries once on an expired session). */
function sectionSearch(term: string, params: string) {
  return serial(async () => {
    const search = async () => {
      if (sessionTerm !== term) await startSession(term);
      await banner("/classSearch/resetDataForm", { method: "POST" });
      const res = await banner(`/searchResults/searchResults?txt_term=${term}&${params}`);
      return (await res.json()) as { success?: boolean; totalCount?: number; data: RawSection[] | null };
    };
    let body = await search();
    if (!body.success || body.data === null) {
      sessionTerm = null;
      body = await search();
    }
    return body;
  });
}

/** Course code -> title for every course of a subject offered in the upcoming term. */
export async function getSubjectTitles(subject: string): Promise<Map<string, string>> {
  const subj = subject.toUpperCase();
  if (!/^[A-Z]{3}$/.test(subj)) return new Map();
  const term = await getUpcomingTerm();
  return cached(`titles:${term.code}:${subj}`, 6 * 60 * MIN, async () => {
    const titles = new Map<string, string>();
    for (let offset = 0; offset < 2000; offset += 500) {
      const body = await sectionSearch(term.code, `txt_subject=${subj}&pageOffset=${offset}&pageMaxSize=500`);
      for (const s of body.data ?? []) {
        if (!titles.has(s.subjectCourse)) titles.set(s.subjectCourse, decode(s.courseTitle));
      }
      if ((body.data?.length ?? 0) < 500) break;
    }
    return titles;
  });
}

/** Sections of one course in the upcoming term, Tampa campus + online only. */
export async function getSections(courseCode: string): Promise<SectionInfo[]> {
  const code = courseCode.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const m = code.match(/^([A-Z]{3})(\d{4}[A-Z]?)$/);
  if (!m) throw new Error(`Not a course code: ${courseCode}`);
  const [, subject, number] = m;
  const term = await getUpcomingTerm();

  return cached(`sections:${term.code}:${code}`, 15 * MIN, async () => {
    const body = await sectionSearch(
      term.code,
      `txt_subject=${subject}&txt_courseNumber=${number}&pageOffset=0&pageMaxSize=100&sortColumn=sequenceNumber&sortDirection=asc`,
    );
    return (body.data ?? [])
      .filter((s) => s.subjectCourse === code) // exact course, e.g. not 4205L for 4205
      .map(toSection)
      .filter((s): s is SectionInfo => s !== null);
  });
}

// ---------- mapping Banner -> app ----------

interface RawMeetingTime {
  beginTime: string | null;
  endTime: string | null;
  building: string | null;
  room: string | null;
  campus: string | null;
  monday: boolean;
  tuesday: boolean;
  wednesday: boolean;
  thursday: boolean;
  friday: boolean;
}
interface RawSection {
  courseReferenceNumber: string;
  subjectCourse: string;
  subject: string;
  courseNumber: string;
  sequenceNumber: string;
  courseTitle: string;
  campusDescription: string;
  instructionalMethodDescription: string | null;
  creditHours: number | null;
  creditHourLow: number | null;
  seatsAvailable: number;
  maximumEnrollment: number;
  faculty: { displayName: string; primaryIndicator: boolean }[];
  meetingsFaculty: { meetingTime: RawMeetingTime }[];
}

const decode = (s: string) =>
  s.replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"');

const hhmm = (t: string | null) => (t && /^\d{4}$/.test(t) ? `${t.slice(0, 2)}:${t.slice(2)}` : undefined);

const NOT_A_ROOM = new Set(["OFFT", "TBAT", "TBA", "ONLINE", "WEB"]);

function toSection(s: RawSection): SectionInfo | null {
  const method = s.instructionalMethodDescription ?? "";
  const online = /online|\bDL\b/i.test(method);
  const campus = s.campusDescription ?? "";
  // Tampa campus, or online sections run by Tampa ("Off-campus - Tampa").
  const tampa = campus === "Tampa" || (online && /tampa/i.test(campus));
  if (!tampa) return null;

  const meetings: Meeting[] = [];
  const seen = new Set<string>();
  for (const { meetingTime: t } of s.meetingsFaculty) {
    const days = (
      [
        [t.monday, "M"],
        [t.tuesday, "T"],
        [t.wednesday, "W"],
        [t.thursday, "TH"],
        [t.friday, "F"],
      ] as [boolean, Day][]
    )
      .filter(([on]) => on)
      .map(([, d]) => d);
    const start = hhmm(t.beginTime);
    const end = hhmm(t.endTime);
    const building = t.building?.trim().toUpperCase() ?? "";

    let meeting: Meeting;
    if (building && !NOT_A_ROOM.has(building) && start && end && days.length) {
      meeting = { mode: "in-person", days, start, end, buildingCode: building, room: t.room?.trim() ?? "" };
    } else if (online || building === "OFFT") {
      meeting = start && end && days.length ? { mode: "online", days, start, end } : { mode: "online", days: [] };
    } else {
      meeting = { mode: "tba", days, start, end };
    }
    const key = JSON.stringify(meeting);
    if (!seen.has(key)) {
      seen.add(key);
      meetings.push(meeting);
    }
  }
  if (meetings.length === 0) meetings.push(online ? { mode: "online", days: [] } : { mode: "tba", days: [] });

  const instructor =
    s.faculty.find((f) => f.primaryIndicator)?.displayName ?? s.faculty[0]?.displayName;

  return {
    crn: s.courseReferenceNumber,
    course: `${s.subject} ${s.courseNumber}`,
    section: s.sequenceNumber,
    title: decode(s.courseTitle),
    instructor,
    credits: s.creditHours ?? s.creditHourLow ?? undefined,
    seatsAvailable: s.seatsAvailable,
    maxEnrollment: s.maximumEnrollment,
    online,
    method,
    meetings,
  };
}

// ---------- HTTP handler: /api/term, /api/courses?q=, /api/sections?course= ----------

export async function handleApi(req: IncomingMessage, res: ServerResponse, next: () => void) {
  const url = new URL(req.url ?? "/", "http://localhost");
  const send = (status: number, body: unknown, cacheSeconds = 0) => {
    res.statusCode = status;
    res.setHeader("Content-Type", "application/json");
    // Lets a CDN (e.g. Vercel) answer repeat searches without asking USF again.
    res.setHeader(
      "Cache-Control",
      cacheSeconds ? `public, s-maxage=${cacheSeconds}, stale-while-revalidate=${cacheSeconds * 4}` : "no-store",
    );
    res.end(JSON.stringify(body));
  };
  try {
    switch (url.pathname) {
      case "/api/term":
        return send(200, await getUpcomingTerm(), 6 * 3600);
      case "/api/courses":
        return send(200, await searchCourses(url.searchParams.get("q") ?? ""), 3600);
      case "/api/sections":
        return send(200, await getSections(url.searchParams.get("course") ?? ""), 900);
      default:
        return next();
    }
  } catch (e) {
    return send(502, { error: e instanceof Error ? e.message : String(e) });
  }
}
