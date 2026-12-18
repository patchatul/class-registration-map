import { BookOpen, Footprints, GraduationCap, TriangleAlert, CircleCheck } from "lucide-react";

interface PlanSummaryProps {
  classCount: number;
  credits: number;
  walkMinutes: number;
  issues: number; // time conflicts + walks that don't fit in the gap
}

function Stat({
  icon,
  label,
  value,
  tone = "default",
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone?: "default" | "good" | "bad";
}) {
  const tones = {
    default: "bg-white border-border",
    good: "bg-[#e1f0e8] border-[#b6dcc8] text-[#00452f]",
    bad: "bg-red-50 border-red-200 text-red-800",
  };
  return (
    <div className={`rounded-xl border px-3 py-2 ${tones[tone]}`}>
      <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wide opacity-75">
        {icon}
        {label}
      </div>
      <p className="text-base leading-tight">{value}</p>
    </div>
  );
}

function PlanSummary({ classCount, credits, walkMinutes, issues }: PlanSummaryProps) {
  return (
    <div data-pdf-summary className="grid grid-cols-2 gap-2">
      <Stat icon={<BookOpen size={12} />} label="Classes" value={String(classCount)} />
      <Stat icon={<GraduationCap size={12} />} label="Credits" value={credits ? String(credits) : "–"} />
      <Stat icon={<Footprints size={12} />} label="Walking / week" value={`${walkMinutes} min`} />
      <Stat
        icon={issues ? <TriangleAlert size={12} /> : <CircleCheck size={12} />}
        label="Issues"
        value={issues ? `${issues} to fix` : "None"}
        tone={classCount === 0 ? "default" : issues ? "bad" : "good"}
      />
    </div>
  );
}

export default PlanSummary;
