import type { Meeting } from "./types";
import { findBuilding } from "./lib/buildings";
import { formatRange } from "./lib/schedule";

/** Where + when for one meeting: "CWY 107 / M W 9:30 AM – 10:45 AM", "Online", "Room TBA". */
function MeetingLine({ meeting: m }: { meeting: Meeting }) {
  return (
    <div>
      {m.mode === "online" ? (
        <span className="inline-block text-xs px-2 py-0.5 rounded bg-primary/10 text-primary">
          Online
        </span>
      ) : m.mode === "tba" ? (
        <span className="inline-block text-xs px-2 py-0.5 rounded bg-amber-100 text-amber-800">
          Room TBA
        </span>
      ) : (
        <p className="text-sm text-gray-600">
          {m.buildingCode} {m.room}
          {!findBuilding(m.buildingCode) && (
            <span className="text-amber-700"> · not on map</span>
          )}
        </p>
      )}
      <p className="text-sm">
        {m.days.length > 0 && (
          <span className="text-gray-600 whitespace-nowrap mr-2">{m.days.join(" ")}</span>
        )}
        <span className="whitespace-nowrap">{formatRange(m.start, m.end) || "No set time"}</span>
      </p>
    </div>
  );
}

export default MeetingLine;
