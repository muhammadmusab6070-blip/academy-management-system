"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { getTeacherId } from "@/lib/teacher";
import { Card, PageHeader, StatCard } from "@/components/ui";

interface Period {
    start: string;
    end: string;
    subject: string;
    room: string;
    section: string;
}
interface Ann {
    id: string;
    title: string;
    body: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const one = (x: any) => (Array.isArray(x) ? x[0] : x);
const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

export default function TeacherDashboard() {
    const [name, setName] = useState("");
    const [weekCount, setWeekCount] = useState(0);
    const [students, setStudents] = useState(0);
    const [today, setToday] = useState<Period[]>([]);
    const [anns, setAnns] = useState<Ann[]>([]);
    const [error, setError] = useState("");

    useEffect(() => {
        (async () => {
            const {
                data: { user },
            } = await supabase.auth.getUser();
            const tid = await getTeacherId();
            if (!user || !tid) return;

            const [prof, ss, ann] = await Promise.all([
                supabase.from("profiles").select("full_name").eq("id", user.id).single(),
                supabase.from("section_subjects").select("id, section_id").eq("teacher_id", tid),
                supabase
                    .from("announcements")
                    .select("id, title, body")
                    .neq("audience", "students")
                    .order("created_at", { ascending: false })
                    .limit(3),
            ]);
            if (prof.error || ss.error || ann.error) setError((prof.error || ss.error || ann.error)!.message);

            setName(prof.data?.full_name ?? "");
            setAnns((ann.data ?? []) as Ann[]);

            const ssRows = (ss.data ?? []) as { id: string; section_id: string }[];
            if (ssRows.length === 0) return;
            const sectionIds = Array.from(new Set(ssRows.map((r) => r.section_id)));

            const [enr, slots] = await Promise.all([
                supabase.from("enrollments").select("*", { count: "exact", head: true }).in("section_id", sectionIds),
                supabase
                    .from("timetable_slots")
                    .select("day, start_time, end_time, room, section_subjects(subjects(name), sections(name, classes(name)))")
                    .in("section_subject_id", ssRows.map((r) => r.id)),
            ]);
            setStudents(enr.count ?? 0);

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const all = ((slots.data ?? []) as any[]).map((r) => {
                const s = one(r.section_subjects);
                const sec = one(s?.sections);
                return {
                    day: r.day as string,
                    start: String(r.start_time).slice(0, 5),
                    end: String(r.end_time).slice(0, 5),
                    subject: one(s?.subjects)?.name ?? "",
                    room: r.room ?? "",
                    section: `${one(sec?.classes)?.name ?? ""}-${sec?.name ?? ""}`,
                };
            });
            setWeekCount(all.length);
            const todayKey = DAYS[new Date().getDay()];
            setToday(all.filter((p) => p.day === todayKey).sort((a, b) => a.start.localeCompare(b.start)));
        })();
    }, []);

    return (
        <>
            <PageHeader title={name ? `Welcome, ${name}` : "Welcome"} subtitle="Your teaching overview" />
            {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
            <div className="grid gap-4 sm:grid-cols-3">
                <StatCard label="Classes this week" value={weekCount} />
                <StatCard label="Students" value={students} />
                <StatCard label="Today's periods" value={today.length} />
            </div>
            <div className="mt-6 grid gap-6 xl:grid-cols-2">
                <Card title="Today's schedule">
                    {today.length === 0 && <p className="text-sm text-slate-400">No classes today.</p>}
                    <ul className="divide-y divide-slate-100">
                        {today.map((t) => (
                            <li key={t.start} className="flex items-center justify-between py-3 text-sm">
                                <span className="font-medium text-slate-900">{t.subject}</span>
                                <span className="text-slate-500">
                  {t.start} - {t.end} · {t.room} · {t.section}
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
                                <p className="text-sm font-medium text-slate-900">{a.title}</p>
                                <p className="text-sm text-slate-500">{a.body}</p>
                            </li>
                        ))}
                    </ul>
                </Card>
            </div>
        </>
    );
}