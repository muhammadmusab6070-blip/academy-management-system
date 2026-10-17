"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { PageHeader, Card } from "@/components/ui";

const one = (x: any) => (Array.isArray(x) ? x[0] : x);
const DAYS = [
    { v: "mon", l: "Monday" },
    { v: "tue", l: "Tuesday" },
    { v: "wed", l: "Wednesday" },
    { v: "thu", l: "Thursday" },
    { v: "fri", l: "Friday" },
    { v: "sat", l: "Saturday" },
];
const hhmm = (t: string) => (t ? t.slice(0, 5) : "");

async function fetchSections() {
    const { data } = await supabase.from("sections").select("id, name, classes(name)").order("name");
    return (data ?? []).map((s: any) => ({ id: s.id as string, label: `${one(s.classes)?.name ?? ""}-${s.name}` }));
}

async function fetchSectionData(sectionId: string) {
    const [ss, sl] = await Promise.all([
        supabase
            .from("section_subjects")
            .select("id, subjects(name), teachers(profiles(full_name))")
            .eq("section_id", sectionId),
        supabase
            .from("timetable_slots")
            .select("id, day, start_time, end_time, room, section_subject_id, section_subjects!inner(section_id, subjects(name), teachers(profiles(full_name)))")
            .eq("section_subjects.section_id", sectionId)
            .order("start_time"),
    ]);
    const subjects = (ss.data ?? []).map((r: any) => ({
        id: r.id as string,
        label: `${one(r.subjects)?.name ?? "?"} — ${one(one(r.teachers)?.profiles)?.full_name ?? "no teacher"}`,
    }));
    const slots = (sl.data ?? []).map((r: any) => {
        const x = one(r.section_subjects);
        return {
            id: r.id as string,
            day: r.day as string,
            start: hhmm(r.start_time),
            end: hhmm(r.end_time),
            room: (r.room ?? "") as string,
            subject: one(x?.subjects)?.name ?? "?",
            teacher: one(one(x?.teachers)?.profiles)?.full_name ?? "—",
        };
    });
    return { subjects, slots };
}

export default function AdminTimetable() {
    const [sections, setSections] = useState<{ id: string; label: string }[]>([]);
    const [sectionId, setSectionId] = useState("");
    const [subjects, setSubjects] = useState<{ id: string; label: string }[]>([]);
    const [slots, setSlots] = useState<any[]>([]);
    const [ssId, setSsId] = useState("");
    const [day, setDay] = useState("mon");
    const [start, setStart] = useState("08:00");
    const [end, setEnd] = useState("08:45");
    const [room, setRoom] = useState("");
    const [msg, setMsg] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        fetchSections().then(setSections);
    }, []);

    function reload(id: string) {
        fetchSectionData(id).then((d) => {
            setSubjects(d.subjects);
            setSlots(d.slots);
        });
    }

    function pickSection(id: string) {
        setSectionId(id);
        setSsId("");
        setMsg("");
        if (id) reload(id);
        else {
            setSubjects([]);
            setSlots([]);
        }
    }

    const add = async (e: { preventDefault: () => void }) => {
        e.preventDefault();
        setMsg("");
        if (!ssId) return setMsg("Choose a subject.");
        if (end <= start) return setMsg("End time must be after start time.");
        const clash = slots.find((s) => s.day === day && start < s.end && end > s.start);
        if (clash) return setMsg(`Clashes with ${clash.subject} (${clash.start}-${clash.end}).`);
        setBusy(true);
        const { error } = await supabase
            .from("timetable_slots")
            .insert({ section_subject_id: ssId, day, start_time: start, end_time: end, room: room || null });
        setBusy(false);
        if (error) return setMsg(error.message);
        setRoom("");
        reload(sectionId);
    };

    const remove = async (id: string) => {
        if (!confirm("Remove this period?")) return;
        const { error } = await supabase.from("timetable_slots").delete().eq("id", id);
        if (error) return setMsg(error.message);
        reload(sectionId);
    };

    const input = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-200";

    return (
        <>
            <PageHeader title="Timetable" subtitle="Set weekly periods for each section" />

            <Card className="mb-6">
                <label className="mb-1 block text-sm font-medium text-slate-700">Section</label>
                <select className={input} value={sectionId} onChange={(e) => pickSection(e.target.value)}>
                    <option value="">Select section…</option>
                    {sections.map((s) => (
                        <option key={s.id} value={s.id}>
                            {s.label}
                        </option>
                    ))}
                </select>
            </Card>

            {sectionId && (
                <>
                    <Card title="Add period" className="mb-6">
                        {subjects.length === 0 ? (
                            <p className="text-sm text-slate-500">No subjects assigned to this section yet. Use Subjects &amp; Teachers first.</p>
                        ) : (
                            <form onSubmit={add} className="grid gap-3 md:grid-cols-6">
                                <select className={`${input} md:col-span-2`} value={ssId} onChange={(e) => setSsId(e.target.value)}>
                                    <option value="">Subject — teacher…</option>
                                    {subjects.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.label}
                                        </option>
                                    ))}
                                </select>
                                <select className={input} value={day} onChange={(e) => setDay(e.target.value)}>
                                    {DAYS.map((d) => (
                                        <option key={d.v} value={d.v}>
                                            {d.l}
                                        </option>
                                    ))}
                                </select>
                                <input type="time" className={input} value={start} onChange={(e) => setStart(e.target.value)} />
                                <input type="time" className={input} value={end} onChange={(e) => setEnd(e.target.value)} />
                                <input className={input} placeholder="Room" value={room} onChange={(e) => setRoom(e.target.value)} />
                                <button
                                    disabled={busy}
                                    className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50 md:col-span-6 md:w-fit"
                                >
                                    {busy ? "Adding…" : "Add period"}
                                </button>
                            </form>
                        )}
                        {msg && <p className="mt-3 text-sm text-red-600">{msg}</p>}
                    </Card>

                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {DAYS.map((d) => {
                            const items = slots.filter((s) => s.day === d.v).sort((a, b) => a.start.localeCompare(b.start));
                            return (
                                <Card key={d.v} title={d.l}>
                                    {items.length === 0 ? (
                                        <p className="text-sm text-slate-400">No periods</p>
                                    ) : (
                                        <ul className="space-y-3">
                                            {items.map((s) => (
                                                <li key={s.id} className="flex items-start justify-between gap-2 rounded-lg bg-indigo-50 p-3">
                                                    <div>
                                                        <p className="text-sm font-semibold text-indigo-900">{s.subject}</p>
                                                        <p className="text-xs text-indigo-700">
                                                            {s.start} - {s.end}
                                                        </p>
                                                        <p className="text-xs text-slate-500">
                                                            {s.teacher}
                                                            {s.room ? ` · ${s.room}` : ""}
                                                        </p>
                                                    </div>
                                                    <button onClick={() => remove(s.id)} className="text-xs text-red-600 hover:underline">
                                                        Remove
                                                    </button>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </Card>
                            );
                        })}
                    </div>
                </>
            )}
        </>
    );
}