import data from "@/data/buildings.json";

export interface Building {
  code: string;
  name: string;
  lat: number;
  lng: number;
}

// USF Tampa buildings with their Banner codes, built from OpenStreetMap (short_name tag).
export const BUILDINGS: Building[] = data;

export const USF_TAMPA_CENTER: [number, number] = [28.0617, -82.4135];

const byCode = new Map(BUILDINGS.map((b) => [b.code, b]));

export function findBuilding(code: string): Building | undefined {
  return byCode.get(code.trim().toUpperCase());
}

/** "CMC 141", "cmc141", "ENB-118" -> { buildingCode: "CMC", room: "141" } */
export function parseLocation(input: string): {
  buildingCode: string;
  room: string;
} {
  const text = input.trim().toUpperCase();
  const m = text.match(/^([A-Z]{2,4})\s*-?\s*(.*)$/);
  if (!m) return { buildingCode: text, room: "" };
  return { buildingCode: m[1], room: m[2].trim() };
}
