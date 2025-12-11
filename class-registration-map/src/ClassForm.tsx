import { Card, CardContent, Button} from "@/components/ui/card";
import { useState } from "react";

function ClassForm() {
  const [form, setForm] = useState({
    class: "",
    building: "",
    startTime: "",
    endTime: "",
  });

  const update = (field, value) => {//
    setForm({ ...form, [field]: value });
  };

  const submit = (e) => {
    e.preventDefault();
    onAdd(form);//
    setForm({ class: "", building: "", startTime: "", endTime: "" });
  };

  return (
    <div>
      <Card className="border rounded-2xl shadow-sm">
        <CardContent className="">
          <h3>Add a class</h3>
          <form onSubmit={submit} className="">
            <input
              type="text"
              placeholder="Calc 1"
              className="border p-2 rounded"
              value={form.class}
              onChange={(e) => update("class", e.target.value)}
              required
            />
            <input
              type="text"
              placeholder="CMC 114"
              className="border p-2 rounded"
              value={form.building}
              onChange={(e) => update("building", e.target.value)}
              required
            />
            <div className="grid gird-cols-2 gap-2">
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
            <Button type="submit">Add Class</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default ClassForm;
