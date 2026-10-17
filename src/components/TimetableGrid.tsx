import { Card } from "@/components/ui";
import type { TimetableSlot } from "@/lib/mock-data";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];

export default function TimetableGrid({ slots, showTeacher = false }: { slots: TimetableSlot[]; showTeacher?: boolean }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
      {DAYS.map((d) => {
        const items = slots.filter((s) => s.day === d).sort((a, b) => a.start.localeCompare(b.start));
        return (
          <Card key={d} title={d}>
            {items.length === 0 ? (
              <p className="text-sm text-slate-400">No classes</p>
            ) : (
              <ul className="space-y-3">
                {items.map((s) => (
                  <li key={`${s.day}${s.start}`} className="rounded-lg bg-indigo-50 p-3">
                    <p className="text-sm font-semibold text-indigo-900">{s.subject}</p>
                    <p className="text-xs text-indigo-700">
                      {s.start} - {s.end}
                    </p>
                    <p className="text-xs text-slate-500">
                      {showTeacher ? `${s.teacher} · ` : `${s.section} · `}
                      {s.room}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        );
      })}
    </div>
  );
}
