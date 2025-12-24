import { Card, CardContent } from "./components/ui/card";
import { Button } from "./components/ui/button";
import { ChevronUp, Plus } from "lucide-react";
import { useState } from "react";
import type { ClassItem } from "./App";

interface ClassFormProps {
  onAdd: (item: ClassItem) => void;
}

function ClassForm({ onAdd }: ClassFormProps) {
  const [form, setForm] = useState({
    className: "",
    building: "",
    days: [] as string[],
    startTime: "",
    endTime: "",
  });

  const [openClassForm, setOpenClassForm] = useState(false);

  const update = (field: keyof ClassItem, value: string) => {
    setForm({ ...form, [field]: value });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    onAdd(form);
    setForm({
      className: "",
      building: "",
      days: [],
      startTime: "",
      endTime: "",
    });
  };

  const daysOfWeek = ["M", "T", "W", "TH", "F"];

  const toggleDay = (day: string) =>
    setForm({
      ...form,
      days: form.days.includes(day)
        ? form.days.filter((d) => d !== day)
        : [...form.days, day],
    });

  return (
    <Card className="border rounded-2xl shadow-sm max-w-70 h-fit">
      <CardContent>
        <div className="flex justify-between">
          <h3 className="text-lg font-semibold ">Add a Class</h3>
          <button
            onClick={() => setOpenClassForm(!openClassForm)}
            className="rounded p-1 hover:bg-gray-200"
          >
            {openClassForm ? <ChevronUp size={16} /> : <Plus size={16} />}
          </button>
        </div>
        {openClassForm && (
          <form onSubmit={submit} className="flex flex-col gap-3">
            <input
              type="text"
              placeholder="Class Name: COT 3100 001"
              className="border p-1 rounded mt-2"
              value={form.className}
              onChange={(e) => update("className", e.target.value)}
              required
            />

            <input
              type="text"
              placeholder="Building Name: CMC 141"
              className="border p-1 rounded"
              value={form.building}
              onChange={(e) => update("building", e.target.value)}
              required
            />

            <div className="flex gap-2">
              {daysOfWeek.map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleDay(day)}
                  className={`px-3 py-1 border rounded text-sm
                  ${
                    form.days.includes(day) ? "bg-black text-white" : "bg-white"
                  }
                `}
                >
                  {day}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-1">
              <div>
                <label>Start Time:</label>
                <input
                  type="time"
                  className="border p-1 rounded"
                  value={form.startTime}
                  onChange={(e) => update("startTime", e.target.value)}
                  required
                />
              </div>
              <div>
                <label>End Time:</label>
                <input
                  type="time"
                  className="border p-1 rounded"
                  value={form.endTime}
                  onChange={(e) => update("endTime", e.target.value)}
                  required
                />
              </div>
            </div>

            <Button type="submit" className="mt-2">
              <Plus size={16} /> Add Class
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

export default ClassForm;
