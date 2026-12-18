import { useEffect, useMemo, useState } from "react";
import Header from "./Header";
import ClassForm from "./ClassForm";
import ClassList from "./ClassList";
import PlanSummary from "./PlanSummary";
import MapView from "./MapView";
import DayItinerary from "./DayItinerary";
import WeekGrid from "./WeekGrid";
import type { ClassItem, Day } from "./types";
import { loadState, newPlan, saveState, storageAvailable } from "./lib/storage";
import { DAYS, findConflicts, legsForDay, stopsForDay, todayAsDay } from "./lib/schedule";
import { useWalks, walkFor } from "./lib/useWalks";
import { exportPlanPdf } from "./lib/pdf";
import { fetchTerm } from "./lib/api";
import { nextColor } from "./lib/colors";

function App() {
  const [{ plans, activePlan }, setState] = useState(loadState);
  const [day, setDay] = useState<Day>(todayAsDay);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [term, setTerm] = useState<string | null>(null);

  useEffect(() => saveState({ plans, activePlan }), [plans, activePlan]);
  useEffect(() => {
    fetchTerm()
      .then((t) => setTerm(t.description))
      .catch(() => setTerm(null));
  }, []);

  const plan = plans[activePlan];
  const classes = plan.classes;
  const conflicts = useMemo(() => findConflicts(classes), [classes]);

  // Walks for the whole week (for totals) and the chosen day (for the map).
  const byDay = useMemo(
    () =>
      DAYS.map((d) => {
        const stops = stopsForDay(classes, d);
        return { day: d, stops, legs: legsForDay(stops) };
      }),
    [classes],
  );
  const allLegs = useMemo(() => byDay.flatMap((d) => d.legs), [byDay]);
  const walks = useWalks(allLegs);
  const today = byDay.find((d) => d.day === day)!;
  const classDays = new Set(byDay.filter((d) => d.stops.length > 0).map((d) => d.day));

  let walkMinutes = 0;
  let tightWalks = 0;
  for (const l of allLegs) {
    const w = walkFor(walks, l);
    if (l.sameBuilding || !w) continue;
    walkMinutes += w.minutes;
    if (l.gapMinutes >= 0 && l.gapMinutes < w.minutes) tightWalks++;
  }
  const credits = classes.reduce((sum, c) => sum + (c.credits ?? 0), 0);

  const setActivePlan = (index: number) => {
    setSelectedId(null);
    setState((s) => ({ ...s, activePlan: index }));
  };

  const addPlan = () =>
    setState((s) => ({
      plans: [...s.plans, newPlan(`Plan ${s.plans.length + 1}`)],
      activePlan: s.plans.length,
    }));

  const renamePlan = (index: number, name: string) =>
    setState((s) => ({
      ...s,
      plans: s.plans.map((p, i) => (i === index ? { ...p, name } : p)),
    }));

  const deletePlan = (index: number) =>
    setState((s) => {
      if (s.plans.length <= 1) return s;
      const plans = s.plans.filter((_, i) => i !== index);
      return { plans, activePlan: Math.min(s.activePlan, plans.length - 1) };
    });

  const updateClasses = (fn: (classes: ClassItem[]) => ClassItem[]) =>
    setState((s) => ({
      ...s,
      plans: s.plans.map((p, i) => (i === s.activePlan ? { ...p, classes: fn(p.classes) } : p)),
    }));

  const addClass = (item: ClassItem) =>
    updateClasses((cs) => [...cs, { ...item, color: item.color ?? nextColor(cs) }]);
  const deleteClass = (id: string) => {
    if (selectedId === id) setSelectedId(null);
    updateClasses((cs) => cs.filter((c) => c.id !== id));
  };

  const toggleSelect = (id: string) => setSelectedId((cur) => (cur === id ? null : id));

  const summary = (
    <PlanSummary
      classCount={classes.length}
      credits={credits}
      walkMinutes={walkMinutes}
      issues={conflicts.size + tightWalks}
    />
  );
  const list = (
    <ClassList
      classes={classes}
      conflicts={conflicts}
      selectedId={selectedId}
      onSelect={toggleSelect}
      onDelete={deleteClass}
    />
  );

  return (
    <div className="flex min-h-screen flex-col lg:h-screen">
      <Header
        plans={plans.map((p) => p.name)}
        activePlan={activePlan}
        term={term}
        onSelect={setActivePlan}
        onAdd={addPlan}
        onRename={renamePlan}
        onDelete={deletePlan}
        onSavePdf={() => exportPlanPdf(plan)}
        saveKey={JSON.stringify(plans)}
        canSave={storageAvailable}
      />

      <div className="flex flex-1 flex-col lg:min-h-0 lg:flex-row">
        {/* Left panel: search + plan */}
        <aside className="flex flex-col gap-4 p-4 lg:w-[400px] lg:shrink-0 lg:overflow-y-auto lg:border-r lg:bg-white/60">
          <ClassForm onAdd={addClass} planClasses={classes} term={term} />
          <div className="hidden lg:flex lg:flex-col lg:gap-4">
            {summary}
            {list}
          </div>
        </aside>

        {/* Main: map + schedule */}
        <main className="flex min-w-0 flex-1 flex-col gap-4 p-4 lg:overflow-y-auto">
          <MapView
            day={day}
            onDayChange={setDay}
            stops={today.stops}
            legs={today.legs}
            walks={walks}
            classDays={classDays}
            selectedId={selectedId}
            onSelect={toggleSelect}
          />
          <div className="grid shrink-0 gap-4 xl:grid-cols-[minmax(300px,380px)_1fr]">
            <DayItinerary
              day={day}
              stops={today.stops}
              legs={today.legs}
              walks={walks}
              classes={classes}
              selectedId={selectedId}
              onSelect={toggleSelect}
            />
            <WeekGrid
              classes={classes}
              conflicts={conflicts}
              selectedId={selectedId}
              onSelect={toggleSelect}
              day={day}
              onDayChange={setDay}
            />
          </div>
          {/* On phones the plan summary and list come after the schedule */}
          <div className="flex flex-col gap-4 lg:hidden">
            {summary}
            {list}
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;
