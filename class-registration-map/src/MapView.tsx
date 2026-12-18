import { useEffect, useMemo, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from "react-leaflet";
import { Footprints } from "lucide-react";
import type { Day } from "./types";
import { USF_TAMPA_CENTER, type Building } from "./lib/buildings";
import { DAYS, DAY_NAMES, type Leg, type Stop } from "./lib/schedule";
import { walkFor } from "./lib/useWalks";
import { formatMiles, type Walk } from "./lib/walk";

const GREEN = "#006747";
const RED = "#d32f2f";

interface MapViewProps {
  day: Day;
  onDayChange: (day: Day) => void;
  stops: Stop[];
  legs: Leg[];
  walks: Record<string, Walk>;
  classDays: Set<Day>;
  selectedId: string | null;
  onSelect: (id: string) => void;
  sectionRef?: React.Ref<HTMLElement>;
}

const pinIcon = (label: string, selected: boolean) =>
  L.divIcon({
    className: "",
    html: `<div class="usf-pin${selected ? " usf-pin--selected" : ""}">${label}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });

function FitBounds({ points }: { points: [number, number][] }) {
  const map = useMap();
  const key = JSON.stringify(points);
  useEffect(() => {
    const pts: [number, number][] = JSON.parse(key);
    if (pts.length === 0) map.setView(USF_TAMPA_CENTER, 16, { animate: false });
    else if (pts.length === 1) map.setView(pts[0], 17, { animate: false });
    else map.fitBounds(pts, { padding: [60, 60], maxZoom: 18, animate: false });
  }, [key, map]);
  return null;
}

function MapView({
  day,
  onDayChange,
  stops,
  legs,
  walks,
  classDays,
  selectedId,
  onSelect,
  sectionRef,
}: MapViewProps) {
  // One red dot per building; several classes in the same building share it ("1,3").
  const pins = useMemo(() => {
    const byCode = new Map<string, { building: Building; numbers: number[]; ids: string[] }>();
    stops.forEach((s, i) => {
      if (!s.building) return;
      const pin = byCode.get(s.building.code) ?? { building: s.building, numbers: [], ids: [] };
      pin.numbers.push(i + 1);
      pin.ids.push(s.classItem.id);
      byCode.set(s.building.code, pin);
    });
    return [...byCode.values()];
  }, [stops]);

  // Routes load in any order; restack so later legs sit on top and "not enough time" legs on top of all.
  const lineRefs = useRef<(L.Polyline | null)[]>([]);
  const walkSignature = legs
    .map((l) => {
      const w = walkFor(walks, l);
      return w ? `${w.from}>${w.to}:${l.gapMinutes < w.minutes}` : "";
    })
    .join(",");
  useEffect(() => {
    const lines = lineRefs.current.slice(0, legs.length);
    const tight = walkSignature.split(",").map((s) => s.endsWith(":true"));
    lines.forEach((line, i) => !tight.at(i) && line?.bringToFront());
    lines.forEach((line, i) => tight.at(i) && line?.bringToFront());
  }, [walkSignature, legs.length]);

  let totalMin = 0;
  let totalMiles = 0;
  for (const l of legs) {
    const w = walkFor(walks, l);
    if (w && !l.sameBuilding) {
      totalMin += w.minutes;
      totalMiles += w.miles;
    }
  }

  return (
    <section ref={sectionRef} className="relative h-[55vh] min-h-80 shrink-0 lg:h-[62vh] rounded-2xl overflow-hidden border shadow-sm bg-white z-0">
      <MapContainer center={USF_TAMPA_CENTER} zoom={16} className="h-full w-full" zoomControl={false}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          crossOrigin="anonymous" // lets Save PDF capture the map
        />
        <FitBounds points={pins.map((p) => [p.building.lat, p.building.lng])} />

        {legs.map((l, i) => {
          const w = walkFor(walks, l);
          if (!w || l.sameBuilding) return null;
          const tight = l.gapMinutes < w.minutes;
          return (
            <Polyline
              key={i}
              ref={(el) => {
                lineRefs.current[i] = el;
              }}
              positions={w.path}
              pathOptions={{
                color: tight ? RED : GREEN,
                weight: 6,
                opacity: 0.85,
                dashArray: w.approx ? "8 8" : undefined,
              }}
            >
              <Tooltip sticky>
                {w.from} → {w.to} · {w.minutes} min · {formatMiles(w.miles)}
              </Tooltip>
            </Polyline>
          );
        })}

        {pins.map((p) => (
          <Marker
            key={p.building.code}
            position={[p.building.lat, p.building.lng]}
            icon={pinIcon(p.numbers.join(","), p.ids.includes(selectedId ?? ""))}
            eventHandlers={{ click: () => onSelect(p.ids[0]) }}
          >
            <Tooltip direction="top" offset={[0, -14]}>
              {p.building.code} · {p.building.name}
            </Tooltip>
          </Marker>
        ))}
      </MapContainer>

      {/* Day tabs + day summary over the map */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-1000 flex flex-wrap items-start justify-between gap-2">
        <div
          role="tablist"
          aria-label="Day"
          className="pointer-events-auto flex rounded-xl bg-white/95 p-1 shadow-md backdrop-blur"
        >
          {DAYS.map((d) => (
            <button
              key={d}
              role="tab"
              aria-selected={d === day}
              onClick={() => onDayChange(d)}
              className={`relative min-w-11 rounded-lg px-2.5 py-1.5 text-sm transition-colors ${
                d === day ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-accent"
              }`}
            >
              {d}
              {classDays.has(d) && (
                <span
                  className={`absolute bottom-0.5 left-1/2 size-1 -translate-x-1/2 rounded-full ${
                    d === day ? "bg-white" : "bg-primary"
                  }`}
                />
              )}
            </button>
          ))}
        </div>
        <div className="pointer-events-auto rounded-xl bg-white/95 px-3 py-1.5 shadow-md backdrop-blur">
          <p className="text-sm">{DAY_NAMES[day]}</p>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <Footprints size={12} />
            {stops.length === 0
              ? "No in-person classes"
              : `${stops.length} class${stops.length > 1 ? "es" : ""} · ${totalMin} min walk · ${formatMiles(totalMiles)}`}
          </p>
        </div>
      </div>

      {/* Legend */}
      <div className="absolute bottom-6 left-3 z-1000 flex flex-wrap gap-x-3 gap-y-1 rounded-lg bg-white/95 px-2.5 py-1.5 text-[11px] shadow-md">
        <span className="flex items-center gap-1">
          <span className="size-3 rounded-full bg-[#d32f2f] ring-2 ring-white" /> Class building
        </span>
        <span className="flex items-center gap-1">
          <span className="h-1 w-4 rounded bg-[#006747]" /> Enough time
        </span>
        <span className="flex items-center gap-1">
          <span className="h-1 w-4 rounded bg-[#d32f2f]" /> Not enough time
        </span>
      </div>
    </section>
  );
}

export default MapView;
