import { useState } from "react";
import { Button } from "./components/ui/button";
import { Card, CardContent } from "./components/ui/card";
import { Plus, Trash } from "lucide-react";

interface ClassItem {
  className: string;
  building: string;
  startTime: string;
  endTime: string;
}
function App() {
  const [plans, setPlans] = useState<string[]>(["Plan 1", "Plan 2", "Plan 3"]); 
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

      <div className="flex-1 p-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ClassForm onAdd={addClass} />
        <ClassList classes={classes} onDelete={deleteClass} />
      </div>
    </div>
  );
}
interface SidebarProps {
  plans: string[];
  activePlan: number;
  onSelect: (index: number) => void;
  addPlan: () => void;
}
function Sidebar({ plans, activePlan, onSelect, addPlan }: SidebarProps) {
  return (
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
  );
}
interface ClassFormProps {
  onAdd: (item: ClassItem) => void;
}
function ClassForm({ onAdd }: ClassFormProps) {
  const [form, setForm] = useState({
    className: "",
    building: "",
    startTime: "",
    endTime: "",
  });

  const update = (field: keyof ClassItem, value: string) => {
    setForm({ ...form, [field]: value });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    onAdd(form);
    setForm({ className: "", building: "", startTime: "", endTime: "" });
  };

  return (
    <Card className="border rounded-2xl shadow-sm">
      <CardContent className="p-4">
        <h3 className="text-lg font-semibold mb-4">Add a Class</h3>
        <form onSubmit={submit} className="flex flex-col gap-3">
          <input
            type="text"
            placeholder="Class Name"
            className="border p-2 rounded"
            value={form.className}
            onChange={(e) => update("className", e.target.value)}
            required
          />

          <input
            type="text"
            placeholder="Building Name"
            className="border p-2 rounded"
            value={form.building}
            onChange={(e) => update("building", e.target.value)}
            required
          />

          <div className="grid grid-cols-2 gap-2">
            <input
              type="time"
              className="border p-2 rounded"
              value={form.startTime}
              onChange={(e) => update("startTime", e.target.value)}
              required
            />
            <input
              type="time"
              className="border p-2 rounded"
              value={form.endTime}
              onChange={(e) => update("endTime", e.target.value)}
              required
            />
          </div>

          <Button type="submit" className="mt-2">
            Add Class
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

interface ClassListProps {
  classes: ClassItem[];
  onDelete: (index: number) => void;
}
function ClassList({ classes, onDelete }: ClassListProps) {
  return (
    <Card className="border rounded-2xl shadow-sm">
      <CardContent className="p-4">
        <h3 className="text-lg font-semibold mb-4">Classes in This Plan</h3>

        <div className="flex flex-col gap-3">
          {classes.map((c, i) => (
            <div
              key={i}
              className="border p-3 rounded-xl flex justify-between items-center"
            >
              <div>
                <p className="font-semibold">{c.className}</p>
                <p className="text-sm text-gray-600">{c.building}</p>
                <p className="text-sm">
                  {c.startTime} - {c.endTime}
                </p>
              </div>
              <Button
                variant="destructive"
                size="icon"
                onClick={() => onDelete(i)}
              >
                <Trash size={16} />
              </Button>
            </div>
          ))}

          {classes.length === 0 && (
            <p className="text-muted-foreground text-sm text-center">
              No classes yet.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
//function Map(){return()}
}

export default App;
