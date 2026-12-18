import { useState } from "react";
import { CircleAlert, CircleCheck, FileDown, Plus, X } from "lucide-react";

interface HeaderProps {
  plans: string[];
  activePlan: number;
  term: string | null;
  onSelect: (index: number) => void;
  onAdd: () => void;
  onRename: (index: number, name: string) => void;
  onDelete: (index: number) => void;
  onSavePdf: () => Promise<void>;
  saveKey: string; // changes whenever the plans change, to flash "Saved"
  canSave: boolean;
}

function Header({
  plans,
  activePlan,
  term,
  onSelect,
  onAdd,
  onRename,
  onDelete,
  onSavePdf,
  saveKey,
  canSave,
}: HeaderProps) {
  const [editing, setEditing] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);

  const commit = () => {
    if (editing !== null && draft.trim()) onRename(editing, draft.trim());
    setEditing(null);
  };

  const savePdf = async () => {
    setSaving(true);
    try {
      await onSavePdf();
    } finally {
      setSaving(false);
    }
  };

  return (
    <header className="bg-primary text-primary-foreground shadow-md">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5">
        <div className="shrink-0 leading-tight">
          <h1 className="text-base">USF Class Map</h1>
          <p className="text-xs text-white/75">
            {term ? `${term} · ` : ""}Tampa campus planner
          </p>
        </div>

        <nav
          aria-label="Plans"
          className="order-3 md:order-none w-full md:w-auto md:flex-1 flex items-center gap-1.5 overflow-x-auto"
        >
          {plans.map((name, i) => {
            const active = i === activePlan;
            return editing === i ? (
              <input
                key={i}
                autoFocus
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={commit}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commit();
                  if (e.key === "Escape") setEditing(null);
                }}
                className="h-8 w-32 rounded-full px-3 text-sm text-foreground bg-white outline-none ring-2 ring-white/60"
                aria-label="Plan name"
              />
            ) : (
              <div
                key={i}
                className={`group flex items-center h-8 rounded-full text-sm whitespace-nowrap transition-colors ${
                  active ? "bg-white text-primary shadow" : "bg-white/10 hover:bg-white/20"
                }`}
              >
                <button
                  className="px-3.5 h-full"
                  onClick={() => onSelect(i)}
                  onDoubleClick={() => {
                    setDraft(name);
                    setEditing(i);
                  }}
                  title="Double-click to rename"
                  aria-current={active ? "page" : undefined}
                >
                  {name}
                </button>
                {active && plans.length > 1 && (
                  <button
                    className="mr-1.5 grid place-items-center size-5 rounded-full hover:bg-red-100 hover:text-red-700"
                    aria-label={`Delete ${name}`}
                    onClick={() => {
                      if (window.confirm(`Delete "${name}"? Its classes will be removed.`)) onDelete(i);
                    }}
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            );
          })}
          <button
            onClick={onAdd}
            className="flex items-center gap-1 h-8 rounded-full border border-dashed border-white/50 px-3 text-sm hover:bg-white/10 whitespace-nowrap"
          >
            <Plus size={14} /> New plan
          </button>
        </nav>

        <div className="ml-auto md:ml-0 flex items-center gap-3">
          {canSave ? (
            <span
              key={saveKey}
              className="save-flash flex items-center gap-1 text-xs text-white/85"
              title="Your plans are saved in this browser automatically"
            >
              <CircleCheck size={14} /> Saved automatically
            </span>
          ) : (
            <span
              className="flex items-center gap-1 text-xs text-white"
              title="This browser blocks storage, so plans are lost when you close the tab. Save a PDF to keep them."
            >
              <CircleAlert size={14} /> Not saved (storage off)
            </span>
          )}
        <button
          onClick={savePdf}
          disabled={saving}
          className="flex items-center gap-1.5 h-8 rounded-md bg-white/15 px-3 text-sm hover:bg-white/25 disabled:opacity-60"
        >
          <FileDown size={15} /> {saving ? "Saving…" : "Save PDF"}
        </button>
        </div>
      </div>
    </header>
  );
}

export default Header;
