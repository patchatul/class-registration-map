import { useEffect, useReducer } from "react";
import type { Leg } from "./schedule";
import { cachedWalk, getWalk, type Walk } from "./walk";

const legKey = (l: Leg) => `${l.from.meeting.buildingCode}>${l.to.meeting.buildingCode}`;

/** Walking route for every leg that changes building, keyed "FROM>TO". Fetches missing ones. */
export function useWalks(legs: Leg[]): Record<string, Walk> {
  const [, rerender] = useReducer((n: number) => n + 1, 0);

  const pairs = [
    ...new Set(
      legs
        .filter((l) => !l.sameBuilding && l.from.building && l.to.building)
        .map(legKey),
    ),
  ];
  const signature = pairs.join(",");

  useEffect(() => {
    let alive = true;
    for (const k of signature ? signature.split(",") : []) {
      const [a, b] = k.split(">");
      if (cachedWalk(a, b)) continue;
      getWalk(a, b).then(() => alive && rerender());
    }
    return () => {
      alive = false;
    };
  }, [signature]);

  const walks: Record<string, Walk> = {};
  for (const k of pairs) {
    const [a, b] = k.split(">");
    const w = cachedWalk(a, b);
    if (w) walks[k] = w;
  }
  return walks;
}

export const walkFor = (walks: Record<string, Walk>, l: Leg) => walks[legKey(l)];
