import { Footprints, TriangleAlert } from "lucide-react";
import type { ClassItem, Day } from "./types";
import { DAY_NAMES, classLabel, formatTime, type Leg, type Stop } from "./lib/schedule";
import { walkFor } from "./lib/useWalks";
import { formatMiles, type Walk } from "./lib/walk";
import { colorOf } from "./lib/colors";

interface DayItineraryProps {
  day: Day;
  stops: Stop[];
  legs: Leg[];
  walks: Record<string, Walk>;
  classes: ClassItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  sectionRef?: React.Ref<HTMLElement>;
}

function LegLine({ leg, walk }: { leg: Leg; walk?: Walk }) {
  const overlap = leg.gapMinutes < 0;
  const tight = overlap || (!!walk && !leg.sameBuilding && leg.gapMinutes < walk.minutes);
  const gap = Math.max(0, leg.gapMinutes);

  let text: React.ReactNode;
  if (leg.sameBuilding) text = overlap ? "Same building · classes overlap" : `Same building · ${gap} min break`;
  else if (!leg.from.building || !leg.to.building) text = `Walk unknown (building not on map) · ${gap} min gap`;
  else if (!walk) text = "Finding walking route…";
  else
    text = (
      <>
        <span>{walk.minutes} min walk</span> · {formatMiles(walk.miles)}
        {walk.approx && " (estimate)"} · {gap} min gap
        {overlap ? " — classes overlap" : tight ? " — not enough time" : ""}
      </>
    );

  return (
    <div
      className={`ml-[13px] flex items-center gap-1.5 border-l-2 border-dashed py-2 pl-5 text-xs ${
        tight ? "border-red-400 text-red-700" : "border-primary/40 text-muted-foreground"
      }`}
    >
      {tight ? <TriangleAlert size={13} /> : <Footprints size={13} />}
      <span>{text}</span>
    </div>
  );
}

function DayItinerary({
  day,
  stops,
  legs,
  walks,
  classes,
  selectedId,
  onSelect,
  sectionRef,
}: DayItineraryProps) {
  const remote = classes.filter((c) =>
    c.meetings.some((m) => m.mode !== "in-person" && m.days.includes(day)),
  );

  return (
    <section ref={sectionRef} className="min-w-0 self-start rounded-2xl border bg-white p-4 shadow-sm">
      <h2 className="mb-3">{DAY_NAMES[day]} route</h2>

      {stops.length === 0 && (
        <p className="text-sm text-muted-foreground">No in-person classes on {DAY_NAMES[day]}.</p>
      )}

      <ol>
        {stops.map((s, i) => {
          const color = colorOf(s.classItem);
          const leg = legs.at(i);
          return (
            <li key={`${s.classItem.id}-${i}`}>
              <button
                onClick={() => onSelect(s.classItem.id)}
                className={`flex w-full items-center gap-3 rounded-xl border p-2 text-left transition-shadow hover:shadow ${
                  selectedId === s.classItem.id ? "ring-2 ring-[var(--usf-gold)]" : ""
                }`}
                style={{ background: color.bg, borderColor: `${color.border}55` }}
              >
                <span className="usf-pin usf-pin--static">{i + 1}</span>
                <span className="min-w-0 text-sm">
                  <span className="block" style={{ color: color.text }}>
                    {formatTime(s.meeting.start)} · {classLabel(s.classItem)}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {s.classItem.title ? `${s.classItem.title} · ` : ""}
                    {s.meeting.buildingCode} {s.meeting.room}
                    {s.building ? ` · ${s.building.name}` : ""}
                  </span>
                </span>
              </button>
              {leg && <LegLine leg={leg} walk={walkFor(walks, leg)} />}
            </li>
          );
        })}
      </ol>

      {remote.length > 0 && (
        <p className="mt-3 text-xs text-muted-foreground">
          Online / TBA today: {remote.map(classLabel).join(", ")}
        </p>
      )}
    </section>
  );
}

export default DayItinerary;
