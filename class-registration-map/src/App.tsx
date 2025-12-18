import { useState } from "react";
import Sidebar from "./Sidebar";
import ClassForm from "./ClassForm";
import ClassList from "./ClassList";

export interface ClassItem {
  className: string;
  building: string;
  startTime: string;
  endTime: string;
} 

function App() {
  const [plans, setPlans] = useState<string[]>(["Plan 1", "Plan 2"]); 
  const [activePlan, setActivePlan] = useState<number>(0);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  

  const addPlan = () => {
    setPlans([...plans, `Plan ${plans.length + 1}`]);
  };

  const addClass = (newClass: ClassItem) => {
    setClasses([...classes, newClass]); //
  };

  const deleteClass = (index: number) => {
    setClasses(classes.filter((_, i) => i !== index));
  };

  return (
    <div className="flex h-screen">
      <Sidebar 
        plans={plans}
        activePlan={activePlan}
        onSelect={setActivePlan}
        addPlan={addPlan} //add toggle show button+func later
      />

      <div className="p-4 flex-1 flex-col gap-5">
        <ClassList classes={classes} onDelete={deleteClass} />
        <ClassForm onAdd={addClass} />
      </div>
    </div>
  );
}

export default App;
