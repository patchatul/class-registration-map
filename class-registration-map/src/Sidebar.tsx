import { Button } from "./components/ui/button";
import { Plus, ChevronRight, ChevronLeft } from "lucide-react";
import { useState } from "react";

interface SidebarProps {
  plans: string[];
  activePlan: number;
  onSelect: (index: number) => void;
  addPlan: () => void;
}
function Sidebar({ plans, activePlan, onSelect, addPlan }: SidebarProps) {
  const [collapseSidebar, setCollapseSidebar] = useState(false);

  return (
    <div
      className={`h-screen border-r bg-white shadow-sm flex flex-col gap-4 p-3
        ${collapseSidebar ? "w-14" : "w-36"}`}
    >
      <div className="flex items-center justify-around">
        {!collapseSidebar && <h2 className="font-bold">Your Plans</h2>}
        <button
          onClick={() => setCollapseSidebar(!collapseSidebar)}
          className="rounded p-1 hover:bg-gray-200"
        >
          {collapseSidebar ? (
            <ChevronRight size={18} />
          ) : (
            <ChevronLeft size={18} />
          )}
        </button>
      </div>

      <div className="flex flex-col gap-2">
        {plans.map((p, i) => (
          <Button
            key={i}
            variant={activePlan === i ? "default" : "outline"}
            onClick={() => onSelect(i)}
            className="w-full"
          >
            {collapseSidebar ? i + 1 : p}
          </Button>
        ))}
      </div>

      <Button onClick={addPlan} className="flex items-center gap-2 mt-auto">
        <Plus size={16} /> {collapseSidebar ? "" : "Add Plan"}
      </Button>
    </div>
  );
}

export default Sidebar;
