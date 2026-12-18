import { Button } from "./components/ui/button";
import { Loader2, MapPin, Plus, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ClassItem, CourseSuggestion, Day, SectionInfo } from "./types";
import { BUILDINGS, findBuilding, parseLocation } from "./lib/buildings";
import { DAYS, toMinutes } from "./lib/schedule";
import { fetchCourses, fetchSections, sectionToClass } from "./lib/api";
import SectionPicker from "./SectionPicker";

interface ClassFormProps {
  onAdd: (item: ClassItem) => void;
  planClasses: ClassItem[];
  term: string | null;
}

const emptyForm = {
  className: "",
  location: "",
  online: false,
  days: [] as Day[],
  startTime: "",
  endTime: "",
};

/** "cot 3100 001" -> { course: "COT 3100", section: "001" } */
function parseCourse(input: string) {
  const text = input.trim().toUpperCase();
  const m = text.match(/^([A-Z]{3})\s*(\d{4}[A-Z]?)\s*(\d{3})?$/);
  if (!m) return { course: text };
  return { course: `${m[1]} ${m[2]}`, section: m[3] };
}

/** The course part to search for while typing: "cda 42" -> "CDA42", "COT 3100 001" -> "COT3100". */
function courseQuery(input: string) {
  const text = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const m = text.match(/^([A-Z]{3}\d{0,4}[A-Z]?)/);
  return m && m[1].length >= 3 ? m[1] : "";
}

/** Same look as the course search box, used by every manual-entry field. */
const FIELD =
  "h-11 w-full rounded-xl border-2 border-primary/30 bg-white px-3 text-base outline-none transition-colors focus:border-primary";

type Lookup =
  | { status: "idle" }
  | { status: "loading"; course: CourseSuggestion }
  | { status: "error"; course: CourseSuggestion; message: string }
  | { status: "done"; course: CourseSuggestion; sections: SectionInfo[] };

function ClassForm({ onAdd, planClasses, term }: ClassFormProps) {
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  const [suggestions, setSuggestions] = useState<CourseSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [lookup, setLookup] = useState<Lookup>({ status: "idle" });
  const [selectedCrn, setSelectedCrn] = useState<string | null>(null);
  const [manual, setManual] = useState(false);

  const timer = useRef<number | undefined>(undefined);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      window.clearTimeout(timer.current);
      abort.current?.abort();
    };
  }, []);

  const update = <K extends keyof typeof form>(field: K, value: (typeof form)[K]) =>
    setForm({ ...form, [field]: value });

  const resetLookup = () => {
    abort.current?.abort();
    setLookup({ status: "idle" });
    setSelectedCrn(null);
  };

  const pickCourse = (course: CourseSuggestion, wantedSection?: string) => {
    window.clearTimeout(timer.current);
    abort.current?.abort();
    const ctrl = new AbortController();
    abort.current = ctrl;
    setSuggestions([]);
    setSearching(false);
    setForm((f) => ({ ...f, className: wantedSection ? `${course.label} ${wantedSection}` : course.label }));
    setSelectedCrn(null);
    setManual(false);
    setLookup({ status: "loading", course });

    fetchSections(course.code, ctrl.signal)
      .then((sections) => {
        setLookup({ status: "done", course, sections });
        const wanted = sections.find((s) => s.section === wantedSection);
        // One section: pull it in automatically. Several: the student chooses.
        if (sections.length === 1) setSelectedCrn(sections[0].crn);
        else if (wanted) setSelectedCrn(wanted.crn);
      })
      .catch((e: Error) => {
        if (e.name === "AbortError") return;
        setLookup({ status: "error", course, message: e.message });
      });
  };

  const onClassNameChange = (value: string) => {
    setForm({ ...form, className: value });
    if (lookup.status !== "idle") resetLookup();

    window.clearTimeout(timer.current);
    const q = courseQuery(value);
    if (!q) {
      setSuggestions([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    timer.current = window.setTimeout(() => {
      abort.current?.abort();
      const ctrl = new AbortController();
      abort.current = ctrl;
      fetchCourses(q, ctrl.signal)
        .then((list) => {
          setSearching(false);
          setActiveIdx(0);
          // Typed a full course code (optionally with a section): pull it automatically.
          const { course, section } = parseCourse(value);
          const exact = list.find((c) => c.label === course);
          if (exact) pickCourse(exact, section);
          else setSuggestions(list);
        })
        .catch((e: Error) => {
          if (e.name !== "AbortError") {
            setSearching(false);
            setSuggestions([]);
          }
        });
    }, 300);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => (i - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const pick = suggestions.at(activeIdx);
      if (pick) pickCourse(pick, parseCourse(form.className).section);
    } else if (e.key === "Escape") {
      setSuggestions([]);
    }
  };

  const sections = lookup.status === "done" ? lookup.sections : [];
  const usingSections = lookup.status === "done" && sections.length > 0 && !manual;
  const chosen = sections.find((s) => s.crn === selectedCrn);
  const showManual =
    !usingSections &&
    (manual || lookup.status === "error" || (lookup.status === "done" && sections.length === 0));

  const { buildingCode } = parseLocation(form.location);
  const unknownBuilding =
    !form.online && form.location.trim() !== "" && !findBuilding(buildingCode);

  const finish = () => {
    setError("");
    setForm(emptyForm);
    setSuggestions([]);
    setManual(false);
    resetLookup();
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();

    if (usingSections) {
      if (!chosen) {
        setError("Choose a section.");
        return;
      }
      onAdd(sectionToClass(chosen));
      finish();
      return;
    }
    if (!showManual) {
      setManual(true);
      return;
    }

    const hasTimes = form.startTime !== "" && form.endTime !== "";
    if (!form.online && form.days.length === 0) {
      setError("Pick at least one day.");
      return;
    }
    if (form.online && form.days.length > 0 && !hasTimes) {
      setError("Add start and end times, or clear the days for no set time.");
      return;
    }
    if (hasTimes && toMinutes(form.endTime) <= toMinutes(form.startTime)) {
      setError("End time must be after start time.");
      return;
    }

    const { course, section } = parseCourse(form.className);
    const loc = parseLocation(form.location);
    const known = lookup.status !== "idle" && lookup.course.label === course ? lookup.course : undefined;
    onAdd({
      id: crypto.randomUUID(),
      course,
      section,
      title: known?.title,
      source: "manual",
      meetings: [
        form.online
          ? {
              mode: "online",
              days: hasTimes ? form.days : [],
              start: hasTimes ? form.startTime : undefined,
              end: hasTimes ? form.endTime : undefined,
            }
          : {
              mode: "in-person",
              days: form.days,
              start: form.startTime,
              end: form.endTime,
              buildingCode: loc.buildingCode,
              room: loc.room,
            },
      ],
    });
    finish();
  };

  const toggleDay = (day: Day) =>
    setForm({
      ...form,
      days: form.days.includes(day)
        ? form.days.filter((d) => d !== day)
        : [...form.days, day],
    });

  return (
    <section className="rounded-2xl border-2  border-(--usf-green) bg-white p-4 shadow-md">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h2>Add a class</h2>
            <p className="text-xs text-muted-foreground">{term ? `${term} · ` : ""}Tampa + online</p>
          </div>
          <form onSubmit={submit} className="flex flex-col gap-3">
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-primary">
                {searching || lookup.status === "loading" ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Search size={18} />
                )}
              </span>
              <input
                type="text"
                placeholder="Search a course, e.g. CDA 3103"
                aria-label="Course"
                className={`${FIELD} pl-10`}
                value={form.className}
                onChange={(e) => onClassNameChange(e.target.value)}
                onKeyDown={onKeyDown}
                onBlur={() => window.setTimeout(() => setSuggestions([]), 150)}
                role="combobox"
                aria-expanded={suggestions.length > 0}
                aria-controls="course-suggestions"
                autoComplete="off"
                required
              />
              {suggestions.length > 0 && (
                <ul
                  id="course-suggestions"
                  role="listbox"
                  className="absolute z-1100 mt-1 w-full max-h-72 overflow-y-auto rounded-xl border bg-white py-1 shadow-xl"
                >
                  {suggestions.map((c, i) => (
                    <li
                      key={c.code}
                      role="option"
                      aria-selected={i === activeIdx}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        pickCourse(c, parseCourse(form.className).section);
                      }}
                      onMouseEnter={() => setActiveIdx(i)}
                      className={`px-3 py-2 text-sm cursor-pointer ${
                        i === activeIdx ? "bg-accent text-accent-foreground" : ""
                      }`}
                    >
                      <span>{c.label}</span>
                      {c.title && (
                        <span className="block text-xs text-muted-foreground">{c.title}</span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {lookup.status === "loading" && (
              <p className="text-sm text-muted-foreground">
                Loading sections of {lookup.course.label}
                {lookup.course.title ? ` (${lookup.course.title})` : ""}…
              </p>
            )}
            {lookup.status === "error" && (
              <p className="text-sm text-amber-700">
                Couldn't reach USF class search. Enter the details below.
              </p>
            )}
            {lookup.status === "done" && sections.length === 0 && (
              <p className="text-sm text-amber-700">
                No Tampa or online sections of {lookup.course.label}
                {term ? ` in ${term}` : ""}. Enter the details below.
              </p>
            )}

            {usingSections && (
              <>
                <div>
                  <p className="text-sm">
                    {chosen && sections.length === 1
                      ? "1 section found, filled in automatically"
                      : `${sections.length} sections, choose one`}
                  </p>
                  <p className="text-xs text-muted-foreground">{sections[0].title}</p>
                </div>
                <SectionPicker
                  sections={sections}
                  selectedCrn={selectedCrn}
                  onChoose={setSelectedCrn}
                  planClasses={planClasses}
                />
                <button
                  type="button"
                  className="text-xs text-primary underline self-start"
                  onClick={() => setManual(true)}
                >
                  Enter details manually instead
                </button>
              </>
            )}

            {!usingSections && !showManual && (
              <button
                type="button"
                className="self-start text-xs text-primary underline"
                onClick={() => setManual(true)}
              >
                Can't find it? Enter details manually
              </button>
            )}

            {showManual && (
              <>
                {!form.online && (
                  <div>
                    <div className="relative">
                    <MapPin
                      size={18}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-primary"
                    />
                    <input
                      type="text"
                      placeholder="Building and room, e.g. CMC 141"
                      aria-label="Building and room"
                      className={`${FIELD} pl-10`}
                      list="usf-buildings"
                      value={form.location}
                      onChange={(e) => update("location", e.target.value)}
                      required
                    />
                    </div>
                    <datalist id="usf-buildings">
                      {BUILDINGS.map((b) => (
                        <option key={b.code} value={`${b.code} `}>
                          {b.name}
                        </option>
                      ))}
                    </datalist>
                    {form.location.trim() !== "" && (
                      <p
                        className={`text-xs mt-1 ${unknownBuilding ? "text-amber-700" : "text-muted-foreground"}`}
                      >
                        {unknownBuilding
                          ? `"${buildingCode}" isn't a known Tampa building — it won't show on the map.`
                          : findBuilding(buildingCode)?.name}
                      </p>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-1.5">
                  {DAYS.map((day) => (
                    <button
                      key={day}
                      type="button"
                      aria-pressed={form.days.includes(day)}
                      onClick={() => toggleDay(day)}
                      className={`h-11 min-w-11 flex-1 rounded-xl border-2 text-sm transition-colors ${
                        form.days.includes(day)
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-white border-primary/30 hover:border-primary"
                      }`}
                    >
                      {day}
                    </button>
                  ))}
                  <label className="ml-1 flex h-11 items-center gap-1.5 whitespace-nowrap text-sm">
                    <input
                      type="checkbox"
                      className="accent-primary size-4"
                      checked={form.online}
                      onChange={(e) => update("online", e.target.checked)}
                    />
                    Online
                  </label>
                </div>
                {form.online && (
                  <p className="text-xs text-muted-foreground -mt-1">
                    Leave days and times empty if the class has no set meeting time.
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                    Start time
                    <input
                      type="time"
                      className={`${FIELD} text-foreground`}
                      value={form.startTime}
                      onChange={(e) => update("startTime", e.target.value)}
                      required={!form.online}
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                    End time
                    <input
                      type="time"
                      className={`${FIELD} text-foreground`}
                      value={form.endTime}
                      onChange={(e) => update("endTime", e.target.value)}
                      required={!form.online}
                    />
                  </label>
                </div>
              </>
            )}

            {error && <p className="text-sm text-destructive">{error}</p>}

            {(usingSections || showManual) && (
              <Button type="submit" size="lg" className="w-full" disabled={usingSections && !chosen}>
                <Plus size={16} />{" "}
                {usingSections && chosen ? `Add section ${chosen.section}` : "Add class"}
              </Button>
            )}
          </form>
    </section>
  );
}

export default ClassForm;
