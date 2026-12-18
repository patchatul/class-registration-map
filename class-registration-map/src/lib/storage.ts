import type { Plan } from "@/types";

const KEY = "usf-class-map:plans:v1";
export const DEFAULT_TERM = "202701"; // Spring 2027; replaced by Banner's upcoming term later

export const newPlan = (name: string): Plan => ({
  id: crypto.randomUUID(),
  name,
  term: DEFAULT_TERM,
  classes: [],
});

export interface SavedState {
  plans: Plan[];
  activePlan: number;
}

export function loadState(): SavedState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as SavedState;
      if (Array.isArray(s.plans) && s.plans.length > 0) {
        return {
          plans: s.plans,
          activePlan: Math.min(Math.max(0, s.activePlan ?? 0), s.plans.length - 1),
        };
      }
    }
  } catch {
    // corrupted storage: start fresh
  }
  return { plans: [newPlan("Plan 1"), newPlan("Plan 2")], activePlan: 0 };
}

/** False when the browser blocks storage (e.g. some private modes): plans then last only this visit. */
export const storageAvailable = (() => {
  try {
    localStorage.setItem("usf-class-map:test", "1");
    localStorage.removeItem("usf-class-map:test");
    return true;
  } catch {
    return false;
  }
})();

export function saveState(state: SavedState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // storage unavailable (private mode / full): app still works for this session
  }
}
