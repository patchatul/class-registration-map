import { Trash2, TriangleAlert } from "lucide-react";
import type { ClassItem } from "./types";
import MeetingLine from "./MeetingLine";
import { classLabel } from "./lib/schedule";
import { colorOf } from "./lib/colors";

interface ClassListProps {
  classes: ClassItem[];
  conflicts: Set<string>;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}

function ClassList({ classes, conflicts, selectedId, onSelect, onDelete }: ClassListProps) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm text-muted-foreground uppercase tracking-wide">
        Classes in this plan
      </h2>

      {classes.length === 0 && (
        <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground text-center bg-white">
          No classes yet. Search for a course above to start your plan.
        </p>
      )}

      {classes.map((c) => {
        const color = colorOf(c);
        const selected = selectedId === c.id;
        const conflict = conflicts.has(c.id);
        return (
          <div
            key={c.id}
            data-pdf-card
            onClick={() => onSelect(c.id)}
            className={`group relative flex cursor-pointer overflow-hidden rounded-xl border transition-shadow hover:shadow-md
              ${selected ? "ring-2 ring-(--usf-gold) shadow-md" : ""}`}
            style={{
              background: color.bg,
              borderColor: conflict ? "#fca5a5" : `${color.border}55`,
            }}
          >
            <span className="w-1.5 shrink-0" style={{ background: color.border }} />
            <div className="flex-1 p-3 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="leading-tight" style={{ color: color.text }}>
                    {classLabel(c)}
                    {c.credits ? (
                      <span className="ml-1.5 text-xs font-normal text-muted-foreground">{c.credits} cr</span>
                    ) : null}
                  </p>
                  {c.title && <p className="text-xs text-muted-foreground truncate">{c.title}</p>}
                </div>
                <button
                  data-pdf-hide
                  aria-label={`Delete ${classLabel(c)}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(c.id);
                  }}
                  className="grid place-items-center size-7 shrink-0 rounded-md text-muted-foreground hover:bg-white/70 hover:text-red-600"
                >
                  <Trash2 size={15} />
                </button>
              </div>
              <div className="mt-1.5 flex flex-col gap-1">
                {c.meetings.map((m, i) => (
                  <MeetingLine key={i} meeting={m} />
                ))}
              </div>
              {(c.crn || conflict) && (
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                  {c.crn && <span className="text-muted-foreground">CRN {c.crn}</span>}
                  {conflict && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-red-700">
                      <TriangleAlert size={11} /> Time conflict
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}

export default ClassList;
