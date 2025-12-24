import { useState } from "react";
import Sidebar from "./Sidebar";
import ClassForm from "./ClassForm";
import ClassList from "./ClassList";
import MapArea from "./MapArea";

export interface ClassItem {
  className: string;
  building: string;
  days: string[];
  startTime: string;
  endTime: string;
}

function App() {
  const [plans, setPlans] = useState<string[]>(["Plan 1", "Plan 2"]);
  const [classesByPlan, setClassesByPlan] = useState<
    Record<number, ClassItem[]>
  >({
    0: [],
    1: [],
  });
  const [activePlan, setActivePlan] = useState<number>(0);

  const activePlanName = plans[activePlan];
  const activeClasses = classesByPlan[activePlan] ?? [];

  const addPlan = () => {
    const newIndex = plans.length;
    setPlans([...plans, `Plan ${plans.length + 1}`]);
    setClassesByPlan({ ...classesByPlan, [newIndex]: [] });
  };
  const addClass = (item: ClassItem) => {
    setClassesByPlan({
      ...classesByPlan,
      [activePlan]: [...activeClasses, item],
    });
  };

  const deleteClass = (index: number) => {
    setClassesByPlan({
      ...classesByPlan,
      [activePlan]: activeClasses.filter((_, i) => i !== index),
    });
  };

  return (
    <div className="flex h-screen">
      <Sidebar
        plans={plans}
        activePlan={activePlan}
        onSelect={setActivePlan}
        addPlan={addPlan} //add toggle show button+func later
      />

      <div className="p-4 flex-1">
        <ClassList
          classes={activeClasses}
          planName={activePlanName}
          onDelete={deleteClass}
        />
        <ClassForm onAdd={addClass} />
      </div>
      <div className="p-4 flex-4">
        <MapArea />
      </div>
    </div>
  );
}

export default App;
