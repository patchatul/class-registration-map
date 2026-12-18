import { useMemo } from "react";
import type { ClassItem, SectionInfo } from "./types";
import MeetingLine from "./MeetingLine";
import { findConflicts } from "./lib/schedule";
import { sectionToClass } from "./lib/api";

interface SectionPickerProps {
  sections: SectionInfo[];
  selectedCrn: string | null;
  onChoose: (crn: string) => void;
  planClasses: ClassItem[];
}

/** Lists the sections of one course; each shows whether it clashes with the plan. */
function SectionPicker({ sections, selectedCrn, onChoose, planClasses }: SectionPickerProps) {
  const clashes = useMemo(() => {
    const out = new Map<string, string[]>();
    for (const s of sections) {
      const candidate = { ...sectionToClass(s), id: `candidate-${s.crn}` };
      const clashing = planClasses.filter((c) =>
        findConflicts([c, candidate]).has(candidate.id),
      );
      if (clashing.length) out.set(s.crn, clashing.map((c) => c.course));
    }
    return out;
  }, [sections, planClasses]);

  return (
    <div role="radiogroup" aria-label="Sections" className="flex flex-col gap-2 max-h-80 overflow-y-auto pr-1">
      {sections.map((s) => {
        const inPlan = planClasses.some((c) => c.crn === s.crn);
        const clash = clashes.get(s.crn);
        const selected = selectedCrn === s.crn;
        return (
          <button
            key={s.crn}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={inPlan}
            onClick={() => onChoose(s.crn)}
            className={`text-left border rounded-lg p-2 text-sm disabled:opacity-50
              ${selected ? "border-primary bg-accent ring-1 ring-primary" : "hover:bg-accent/50"}`}
          >
            <span>Section {s.section}</span>
            <p className="text-xs text-muted-foreground">
              CRN {s.crn}
              {s.instructor && ` · ${s.instructor}`}
            </p>
            <div className="mt-1 flex flex-col gap-1">
              {s.meetings.map((m, i) => (
                <MeetingLine key={i} meeting={m} />
              ))}
            </div>
            {inPlan && <p className="text-xs mt-1">Already in this plan</p>}
            {!inPlan && clash && (
              <p className="text-xs mt-1 text-destructive">
                Conflicts with {clash.join(", ")}
              </p>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default SectionPicker;
