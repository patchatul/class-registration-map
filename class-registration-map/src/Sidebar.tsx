import { Button } from "./components/ui/button"; 
import { Plus } from "lucide-react";

interface SidebarProps {
  plans: string[];
  activePlan: number;
  onSelect: (index: number) => void;
  addPlan: () => void;
}
function Sidebar({ plans, activePlan, onSelect, addPlan }: SidebarProps) {
  return (
    <div className="max-w-40 border-r p-4 bg-white shadow-sm flex flex-col gap-4 min-h-screen"> 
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
  );
}

export default Sidebar;
