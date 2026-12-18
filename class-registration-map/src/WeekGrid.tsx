import type { ClassItem, Day } from "./types";
import { DAYS, DAY_NAMES, classLabel, formatTime, toMinutes } from "./lib/schedule";
import { colorOf } from "./lib/colors";

interface WeekGridProps {
  classes: ClassItem[];
  conflicts: Set<string>;
  selectedId: string | null;
  onSelect: (id: string) => void;
  day: Day;
  onDayChange: (day: Day) => void;
  sectionRef?: React.Ref<HTMLElement>;
}

const HOUR_PX = 52;

function WeekGrid({
  classes,
  conflicts,
  selectedId,
  onSelect,
  day,
  onDayChange,
  sectionRef,
}: WeekGridProps) {
  const blocks = classes.flatMap((c) =>
    c.meetings.flatMap((m) =>
      m.start && m.end
        ? m.days.map((d) => ({
            c,
            day: d,
            start: toMinutes(m.start!),
            end: toMinutes(m.end!),
            remote: m.mode !== "in-person",
            where:
              m.mode === "in-person"
                ? `${m.buildingCode} ${m.room}`
                : m.mode === "online"
                  ? "Online"
                  : "Room TBA",
          }))
        : [],
    ),
  );
  const noSetTime = classes.filter((c) =>
    c.meetings.some((m) => m.mode !== "in-person" && !(m.start && m.end)),
  );

  const firstHour = Math.min(8, ...blocks.map((b) => Math.floor(b.start / 60)));
  const lastHour = Math.max(17, ...blocks.map((b) => Math.ceil(b.end / 60)));
  const hours = Array.from({ length: lastHour - firstHour }, (_, i) => firstHour + i);
  const height = hours.length * HOUR_PX;

  return (
    <section ref={sectionRef} className="min-w-0 rounded-2xl border bg-white p-4 shadow-sm">
      <h2 className="mb-3">Week schedule</h2>
      <div className="overflow-x-auto">
        <div className="grid grid-cols-[3.25rem_repeat(5,minmax(5.5rem,1fr))] min-w-[32rem]">
          <div />
          {DAYS.map((d) => (
            <button
              key={d}
              onClick={() => onDayChange(d)}
              title={`Show ${DAY_NAMES[d]} on the map`}
              className={`mx-0.5 mb-1 rounded-lg py-1 text-center text-sm transition-colors ${
                d === day ? "bg-primary text-primary-foreground" : "hover:bg-accent"
              }`}
            >
              {DAY_NAMES[d].slice(0, 3)}
            </button>
          ))}

          <div className="relative" style={{ height }}>
            {hours.map((h, i) => (
              <div
                key={h}
                className="absolute right-2 -translate-y-1/2 text-[11px] text-muted-foreground"
                style={{ top: i * HOUR_PX }}
              >
                {formatTime(`${h}:00`).replace(":00", "")}
              </div>
            ))}
          </div>

          {DAYS.map((d) => (
            <div
              key={d}
              className={`relative border-l ${d === day ? "bg-accent/60" : ""}`}
              style={{ height }}
            >
              {hours.map((h, i) => (
                <div key={h} className="absolute inset-x-0 border-t border-border" style={{ top: i * HOUR_PX }} />
              ))}
              {blocks
                .filter((b) => b.day === d)
                .map((b, i) => {
                  const color = colorOf(b.c);
                  const conflict = conflicts.has(b.c.id);
                  const selected = selectedId === b.c.id;
                  return (
                    <button
                      key={i}
                      onClick={() => onSelect(b.c.id)}
                      className={`absolute inset-x-1 overflow-hidden rounded-md border-l-4 px-1.5 py-0.5 text-left text-[11px] leading-tight shadow-sm transition-shadow hover:shadow-md
                        ${b.remote ? "border-dashed" : ""}
                        ${conflict ? "outline-2 outline-red-500 outline-offset-0" : ""}
                        ${selected ? "ring-2 ring-[var(--usf-gold)] z-10" : ""}`}
                      style={{
                        top: ((b.start - firstHour * 60) / 60) * HOUR_PX + 1,
                        height: Math.max(20, ((b.end - b.start) / 60) * HOUR_PX - 2),
                        background: color.bg,
                        borderLeftColor: color.border,
                        color: color.text,
                      }}
                      title={`${classLabel(b.c)}${b.c.title ? ` ${b.c.title}` : ""} · ${b.where}${conflict ? " · time conflict" : ""}`}
                    >
                      <span className="block truncate">{classLabel(b.c)}</span>
                      {b.c.title && <span className="block truncate opacity-90">{b.c.title}</span>}
                      <span className="block truncate opacity-75">{b.where}</span>
                    </button>
                  );
                })}
            </div>
          ))}
        </div>
      </div>

      {noSetTime.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span>No set time:</span>
          {noSetTime.map((c) => {
            const color = colorOf(c);
            return (
              <button
                key={c.id}
                onClick={() => onSelect(c.id)}
                className={`rounded-full border border-dashed px-2.5 py-0.5 text-xs ${
                  selectedId === c.id ? "ring-2 ring-[var(--usf-gold)]" : ""
                }`}
                style={{ background: color.bg, borderColor: color.border, color: color.text }}
              >
                {classLabel(c)}
                {c.title ? ` · ${c.title}` : ""}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default WeekGrid;
