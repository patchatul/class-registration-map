import { findBuilding, type Building } from "./buildings";

export interface Walk {
  from: string;
  to: string;
  meters: number;
  miles: number;
  minutes: number;
  path: [number, number][]; // [lat, lng]
  approx: boolean; // true = straight-line estimate, not a real walking route
}

export const WALK_MPH = 3;
const ROUTE_URL = "https://routing.openstreetmap.de/routed-foot/route/v1/foot";
const CACHE_KEY = "usf-class-map:walks:v1";

const cache: Record<string, Walk> = (() => {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) ?? "{}");
  } catch {
    return {};
  }
})();
const inflight = new Map<string, Promise<Walk | null>>();
// Straight-line fallbacks for this session only (not saved, so the real route is retried on reload).
const estimates: Record<string, Walk> = {};

const keyOf = (from: string, to: string) => `${from}>${to}`;

function makeWalk(
  a: Building,
  b: Building,
  meters: number,
  path: [number, number][],
  approx: boolean,
): Walk {
  const miles = meters / 1609.344;
  return {
    from: a.code,
    to: b.code,
    meters,
    miles,
    minutes: Math.max(1, Math.ceil((miles / WALK_MPH) * 60)),
    path,
    approx,
  };
}

function straightLine(a: Building, b: Building): Walk {
  const R = 6371000;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  const meters = 2 * R * Math.asin(Math.sqrt(h)) * 1.3;
  return makeWalk(a, b, meters, [[a.lat, a.lng], [b.lat, b.lng]], true);
}

/** Walk we already have (real route or this session's estimate), without fetching. */
export function cachedWalk(from: string, to: string): Walk | undefined {
  const key = keyOf(from, to);
  return cache[key] ?? estimates[key];
}

/**
 * Shortest walking route between two building centers, like a GPS.
 * Uses the free OSRM foot router on OpenStreetMap paths; falls back to a
 * straight-line estimate (x1.3) if the router can't be reached.
 */
export function getWalk(fromCode: string, toCode: string): Promise<Walk | null> {
  const a = findBuilding(fromCode);
  const b = findBuilding(toCode);
  if (!a || !b) return Promise.resolve(null);

  const key = keyOf(a.code, b.code);
  const known = cache[key] ?? estimates[key];
  if (known) return Promise.resolve(known);
  const pending = inflight.get(key);
  if (pending) return pending;

  const url = `${ROUTE_URL}/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson`;
  const p = fetch(url)
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.statusText))))
    .then((d) => {
      const route = d.routes?.[0];
      if (!route) throw new Error("no route");
      const coords = (route.geometry.coordinates as [number, number][]).map(
        ([lng, lat]) => [lat, lng] as [number, number],
      );
      const walk = makeWalk(
        a,
        b,
        route.distance,
        [[a.lat, a.lng], ...coords, [b.lat, b.lng]],
        false,
      );
      cache[key] = walk;
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
      } catch {
        // storage full: keep the in-memory cache only
      }
      return walk;
    })
    .catch(() => (estimates[key] = straightLine(a, b)))
    .finally(() => inflight.delete(key));

  inflight.set(key, p);
  return p;
}

export const formatMiles = (miles: number) =>
  miles < 0.1 ? `${Math.round(miles * 5280)} ft` : `${miles.toFixed(2)} mi`;
