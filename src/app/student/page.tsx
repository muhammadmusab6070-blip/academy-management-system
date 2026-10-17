"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { getMe, type Me } from "@/lib/student";
import { Badge, Card, PageHeader, StatCard } from "@/components/ui";
import { gradeFor, rs } from "@/lib/mock-data";

const one = (x: any) => (Array.isArray(x) ? x[0] : x);
const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

interface Period {
  start: string;
  end: string;
  subject: string;
  room: string;
}
interface Ann {
  id: string;
  title: string;
  body: string;
  date: string;
}

export default function StudentDashboard() {
  const [me, setMe] = useState<Me | null>(null);
  const [attPct, setAttPct] = useState<number | null>(null);
  const [overall, setOverall] = useState<number | null>(null);
  const [due, setDue] = useState(0);
  const [today, setToday] = useState<Period[]>([]);
  const [anns, setAnns] = useState<Ann[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      const m = await getMe();
      if (!m) return;
      setMe(m);

      const [att, marks, fees, ann, slots] = await Promise.all([
        m.enrollmentId
            ? supabase.from("attendance").select("status").eq("enrollment_id", m.enrollmentId)
            : Promise.resolve({ data: [], error: null }),
        m.enrollmentId
            ? supabase.from("marks").select("obtained, assessments(total_marks)").eq("enrollment_id", m.enrollmentId)
            : Promise.resolve({ data: [], error: null }),
        supabase.from("fee_vouchers").select("total_amount, discount, status").eq("student_id", m.studentId),
        supabase
            .from("announcements")
            .select("id, title, body, created_at")
            .neq("audience", "teachers")
            .order("created_at", { ascending: false })
            .limit(3),
        m.sectionId
            ? supabase
                .from("timetable_slots")
                .select("day, start_time, end_time, room, section_subjects!inner(section_id, subjects(name))")
                .eq("section_subjects.section_id", m.sectionId)
            : Promise.resolve({ data: [], error: null }),
      ]);
      const failed = [att, marks, fees, ann, slots].find((r) => r.error);
      if (failed?.error) setError(failed.error.message);

      const a = (att.data ?? []) as any[];
      setAttPct(a.length ? Math.round((a.filter((x) => x.status === "present" || x.status === "late").length / a.length) * 100) : null);

      const mk = ((marks.data ?? []) as any[]).filter((x) => x.obtained !== null);
      const obt = mk.reduce((s, x) => s + Number(x.obtained), 0);
      const max = mk.reduce((s, x) => s + Number(one(x.assessments)?.total_marks ?? 0), 0);
      setOverall(max ? (obt / max) * 100 : null);

      setDue(
          ((fees.data ?? []) as any[])
              .filter((v) => v.status === "unpaid" || v.status === "partial")
              .reduce((s, v) => s + Number(v.total_amount) - Number(v.discount ?? 0), 0),
      );

      setAnns(
          ((ann.data ?? []) as any[]).map((x) => ({ id: x.id, title: x.title, body: x.body, date: String(x.created_at).slice(0, 10) })),
      );

      const key = DAYS[new Date().getDay()];
      setToday(
          ((slots.data ?? []) as any[])
              .filter((r) => r.day === key)
              .map((r) => ({
                start: String(r.start_time).slice(0, 5),
                end: String(r.end_time).slice(0, 5),
                subject: one(one(r.section_subjects)?.subjects)?.name ?? "",
                room: r.room ?? "",
              }))
              .sort((x, y) => x.start.localeCompare(y.start)),
      );
    })();
  }, []);

  return (
      <>
        <PageHeader
            title={me ? `Welcome, ${me.name}` : "Welcome"}
            subtitle={me ? `${me.className} · Section ${me.section} · Roll ${me.rollNo}` : ""}
        />
        {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Attendance" value={attPct === null ? "-" : `${attPct}%`} />
          <StatCard
              label="Overall marks"
              value={overall === null ? "-" : `${overall.toFixed(0)}%`}
              hint={overall === null ? undefined : `Grade ${gradeFor(overall)}`}
          />
          <StatCard label="Fee due" value={rs(due)} />
          <StatCard label="Classes today" value={today.length} />
        </div>
        <div className="mt-6 grid gap-6 xl:grid-cols-2">
          <Card title="Today's classes">
            {today.length === 0 && <p className="text-sm text-slate-400">No classes today.</p>}
            <ul className="divide-y divide-slate-100">
              {today.map((t) => (
                  <li key={t.start} className="flex items-center justify-between py-3 text-sm">
                    <span className="font-medium text-slate-900">{t.subject}</span>
                    <span className="text-slate-500">
                  {t.start} - {t.end} · {t.room}
                </span>
                  </li>
              ))}
            </ul>
          </Card>
          <Card title="Announcements">
            {anns.length === 0 && <p className="text-sm text-slate-400">No announcements.</p>}
            <ul className="space-y-4">
              {anns.map((a) => (
                  <li key={a.id}>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-slate-900">{a.title}</p>
                      <Badge tone="blue">{a.date}</Badge>
                    </div>
                    <p className="text-sm text-slate-500">{a.body}</p>
                  </li>
              ))}
            </ul>
          </Card>
        </div>
      </>
  );
}