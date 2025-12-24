import { Card, CardContent } from "./components/ui/card";
import { Trash } from "lucide-react";
import { Button } from "./components/ui/button";

import type { ClassItem } from "./App";

interface ClassListProps {
  classes: ClassItem[];
  planName: string;
  onDelete: (index: number) => void;
}

function ClassList({ classes, planName, onDelete }: ClassListProps) {


  return (
    <Card className="border rounded-2xl shadow-sm max-w-80 h-fit mb-4">
      <CardContent>
        <h3 className="text-lg font-semibold mb-4">Classes in {planName}</h3>

        <div className="flex flex-col gap-3">
          {classes.map((c, i) => (
            <div
              key={i}
              className="border p-3 rounded-xl flex justify-between items-center"
            >
              <div>
                <p className="font-semibold">{c.className}</p>
                <p className="text-sm text-gray-600">{c.building}</p>
                <div className="flex flex-inline gap-1">
                  <p className="text-sm text-gray-600">{c.days}</p>
                  <p className="text-sm">
                    {c.startTime} - {c.endTime}
                  </p>
                </div>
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
}
export default ClassList;
