import type { ClassItem, CourseSuggestion, SectionInfo, TermInfo } from "@/types";

async function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(path, { signal });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `Request failed (${res.status})`);
  return body as T;
}

export const fetchTerm = () => get<TermInfo>("/api/term");

export const fetchCourses = (q: string, signal?: AbortSignal) =>
  get<CourseSuggestion[]>(`/api/courses?q=${encodeURIComponent(q)}`, signal);

export const fetchSections = (course: string, signal?: AbortSignal) =>
  get<SectionInfo[]>(`/api/sections?course=${encodeURIComponent(course)}`, signal);

export const sectionToClass = (s: SectionInfo): ClassItem => ({
  id: crypto.randomUUID(),
  course: s.course,
  section: s.section,
  crn: s.crn,
  title: s.title,
  credits: s.credits,
  meetings: s.meetings,
  source: "banner",
});
