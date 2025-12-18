import { Button } from "@/components/ui/button"; //
import { useState } from "react";

function Sidebar() {
  const [plans, setPlans] = useState(["Plan 1", "Plan 2", "Plan 3"]); //
  const [activePlan, setActivePlan] = useState(0);

  const addPlan = () => {
    setPlans([...plans, `Plan ${plans.length + 1}`]);
  };
  return (
    <div>
      <div className="w-60 border-r p-4 bg-white shadow-sm flex flex-col gap-4">
        <h2 className="text-xl font-bold">Your Plans</h2>

        <div className="flex flex-col gap-2">
          {plans.map((p, i) => (
            <Button
              key={i}
              variant={activePlan === i ? "default" : "outline"}
              onClick={() => onSelect(i)}
              className="w-full"
            >
              {p}
            </Button>
          ))}
        </div>

        <Button onClick={addPlan} className="flex items-center gap-2 mt-auto">
          <Plus size={16} /> Add Plan
        </Button>
      </div>
    </div>
  );
}

export default Sidebar;
