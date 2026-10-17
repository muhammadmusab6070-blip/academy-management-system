"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { getMyAssignments, type Assignment } from "@/lib/teacher";
import { Button, Card, PageHeader, Table, Td, inputCls } from "@/components/ui";
import type { AttendanceStatus } from "@/lib/mock-data";

const OPTIONS: { v: AttendanceStatus; label: string; active: string }[] = [
  { v: "present", label: "P", active: "bg-emerald-600 text-white" },
  { v: "absent", label: "A", active: "bg-red-600 text-white" },
  { v: "late", label: "L", active: "bg-amber-500 text-white" },
  { v: "leave", label: "Lv", active: "bg-slate-600 text-white" },
];

const one = (x: any) => (Array.isArray(x) ? x[0] : x);

interface Student {
  enrollmentId: string;
  rollNo: string;
  name: string;
}

export default function AttendancePage() {
  const [teacherId, setTeacherId] = useState<string | null>(null);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [selected, setSelected] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [roster, setRoster] = useState<Student[]>([]);
  const [marks, setMarks] = useState<Record<string, AttendanceStatus>>({});
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    getMyAssignments().then(({ teacherId, items }) => {
      setTeacherId(teacherId);
      setAssignments(items);
      if (items[0]) setSelected(items[0].id);
    });
  }, []);

  useEffect(() => {
    const a = assignments.find((x) => x.id === selected);
    if (!a) return;
    (async () => {
      setMsg("");
      setError("");
      const [enr, att] = await Promise.all([
        supabase.from("enrollments").select("id, students(roll_no, profiles(full_name))").eq("section_id", a.sectionId),
        supabase.from("attendance").select("enrollment_id, status").eq("section_subject_id", a.id).eq("date", date),
      ]);
      if (enr.error || att.error) return setError((enr.error || att.error)!.message);

      const list: Student[] = ((enr.data ?? []) as any[])
          .map((e) => {
            const s = one(e.students);
            return { enrollmentId: e.id, rollNo: s?.roll_no ?? "", name: one(s?.profiles)?.full_name ?? "" };
          })
          .sort((x, y) => x.rollNo.localeCompare(y.rollNo));

      const existing: Record<string, AttendanceStatus> = {};
      ((att.data ?? []) as any[]).forEach((r) => (existing[r.enrollment_id] = r.status));
      const m: Record<string, AttendanceStatus> = {};
      list.forEach((s) => (m[s.enrollmentId] = existing[s.enrollmentId] ?? "present"));
      setRoster(list);
      setMarks(m);
    })();
  }, [selected, date, assignments]);

  const set = (id: string, v: AttendanceStatus) => {
    setMarks({ ...marks, [id]: v });
    setMsg("");
  };
  const markAll = (v: AttendanceStatus) => {
    setMarks(Object.fromEntries(roster.map((s) => [s.enrollmentId, v])));
    setMsg("");
  };
  const count = (v: AttendanceStatus) => Object.values(marks).filter((m) => m === v).length;

  const save = async () => {
    const a = assignments.find((x) => x.id === selected);
    if (!a || roster.length === 0) return;
    setMsg("");
    setError("");
    const rows = roster.map((s) => ({
      enrollment_id: s.enrollmentId,
      section_subject_id: a.id,
      date,
      status: marks[s.enrollmentId],
      marked_by: teacherId,
    }));
    const { error } = await supabase.from("attendance").upsert(rows, { onConflict: "enrollment_id,section_subject_id,date" });
    if (error) return setError(error.message);
    setMsg(`Attendance saved for ${date}`);
  };

  return (
      <>
        <PageHeader title="Mark Attendance" subtitle="Choose your class and date" />
        <Card>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <select className={`${inputCls} max-w-xs`} value={selected} onChange={(e) => setSelected(e.target.value)}>
              {assignments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
              ))}
            </select>
            <input type="date" className={`${inputCls} max-w-[11rem]`} value={date} onChange={(e) => setDate(e.target.value)} />
            <Button variant="ghost" onClick={() => markAll("present")}>
              All present
            </Button>
            <span className="ml-auto text-sm text-slate-500">
            P {count("present")} · A {count("absent")} · L {count("late")} · Lv {count("leave")}
          </span>
          </div>
          {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
          <Table head={["Roll no", "Name", "Status"]}>
            {roster.map((s) => (
                <tr key={s.enrollmentId}>
                  <Td>{s.rollNo}</Td>
                  <Td className="font-medium text-slate-900">{s.name}</Td>
                  <Td>
                    <div className="flex gap-1">
                      {OPTIONS.map((o) => (
                          <button
                              key={o.v}
                              onClick={() => set(s.enrollmentId, o.v)}
                              className={`h-8 w-10 rounded-md text-xs font-semibold ${
                                  marks[s.enrollmentId] === o.v ? o.active : "border border-slate-200 text-slate-500 hover:bg-slate-50"
                              }`}
                          >
                            {o.label}
                          </button>
                      ))}
                    </div>
                  </Td>
                </tr>
            ))}
          </Table>
          {roster.length === 0 && <p className="py-6 text-center text-sm text-slate-400">No students in this class.</p>}
          <div className="mt-4 flex items-center gap-3">
            <Button onClick={save}>Save attendance</Button>
            {msg && <span className="text-sm text-emerald-600">{msg}</span>}
          </div>
        </Card>
      </>
  );
}