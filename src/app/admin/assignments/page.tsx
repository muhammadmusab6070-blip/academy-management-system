"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Button, Card, PageHeader, Table, Td, inputCls } from "@/components/ui";

interface Opt {
    id: string;
    label: string;
}
interface Row {
    id: string;
    section: string;
    subject: string;
    teacherId: string;
}

const one = (x: any) => (Array.isArray(x) ? x[0] : x);

// Plain fetch function: returns data, sets no state.
async function fetchAll() {
    const [sub, sec, tea, ss] = await Promise.all([
        supabase.from("subjects").select("id, code, name").order("name"),
        supabase.from("sections").select("id, name, classes(name)"),
        supabase.from("teachers").select("id, profiles(full_name)"),
        supabase.from("section_subjects").select("id, teacher_id, subjects(name), sections(name, classes(name))"),
    ]);
    const error = sub.error?.message || sec.error?.message || tea.error?.message || ss.error?.message || "";
    const subjects: Opt[] = ((sub.data ?? []) as any[]).map((s) => ({ id: s.id, label: s.code ? `${s.name} (${s.code})` : s.name }));
    const sections: Opt[] = ((sec.data ?? []) as any[]).map((s) => ({ id: s.id, label: `${one(s.classes)?.name ?? ""} - ${s.name}` }));
    const teachers: Opt[] = ((tea.data ?? []) as any[]).map((t) => ({ id: t.id, label: one(t.profiles)?.full_name ?? "" }));
    const rows: Row[] = ((ss.data ?? []) as any[]).map((r) => {
        const sc = one(r.sections);
        return {
            id: r.id,
            section: `${one(sc?.classes)?.name ?? ""} - ${sc?.name ?? ""}`,
            subject: one(r.subjects)?.name ?? "",
            teacherId: r.teacher_id ?? "",
        };
    });
    rows.sort((a, b) => a.section.localeCompare(b.section) || a.subject.localeCompare(b.subject));
    return { subjects, sections, teachers, rows, error };
}

export default function AssignmentsPage() {
    const [subjects, setSubjects] = useState<Opt[]>([]);
    const [sections, setSections] = useState<Opt[]>([]);
    const [teachers, setTeachers] = useState<Opt[]>([]);
    const [rows, setRows] = useState<Row[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [msg, setMsg] = useState("");

    const [subCode, setSubCode] = useState("");
    const [subName, setSubName] = useState("");
    const [secId, setSecId] = useState("");
    const [subId, setSubId] = useState("");
    const [teaId, setTeaId] = useState("");

    const apply = (r: Awaited<ReturnType<typeof fetchAll>>) => {
        setSubjects(r.subjects);
        setSections(r.sections);
        setTeachers(r.teachers);
        setRows(r.rows);
        setError(r.error);
        setLoading(false);
    };

    useEffect(() => {
        fetchAll().then((r) => {
            setSubjects(r.subjects);
            setSections(r.sections);
            setTeachers(r.teachers);
            setRows(r.rows);
            setError(r.error);
            setLoading(false);
        });
    }, []);

    const addSubject = async (e: { preventDefault: () => void }) => {
        e.preventDefault();
        setError("");
        setMsg("");
        if (!subName.trim()) return;
        const { error } = await supabase.from("subjects").insert({ name: subName.trim(), code: subCode.trim() || null });
        if (error) return setError(error.message);
        setSubName("");
        setSubCode("");
        setMsg("Subject added.");
        apply(await fetchAll());
    };

    const assign = async (e: { preventDefault: () => void }) => {
        e.preventDefault();
        setError("");
        setMsg("");
        if (!secId || !subId) return setError("Choose a class and a subject.");
        const { error } = await supabase
            .from("section_subjects")
            .upsert({ section_id: secId, subject_id: subId, teacher_id: teaId || null }, { onConflict: "section_id,subject_id" });
        if (error) return setError(error.message);
        setMsg("Assignment saved.");
        apply(await fetchAll());
    };

    const changeTeacher = async (id: string, teacherId: string) => {
        setError("");
        setMsg("");
        const { error } = await supabase.from("section_subjects").update({ teacher_id: teacherId || null }).eq("id", id);
        if (error) return setError(error.message);
        setMsg("Teacher updated.");
        apply(await fetchAll());
    };

    const remove = async (r: Row) => {
        if (!window.confirm(`Remove ${r.subject} from ${r.section}? This also deletes its timetable, assessments and marks.`)) return;
        setError("");
        setMsg("");
        const { error } = await supabase.from("section_subjects").delete().eq("id", r.id);
        if (error) return setError(error.message);
        apply(await fetchAll());
    };

    return (
        <>
            <PageHeader title="Subjects & Teachers" subtitle="Create subjects and assign teachers to classes" />
            {msg && <p className="mb-4 text-sm text-emerald-600">{msg}</p>}
            {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

            <div className="mb-6 grid gap-6 xl:grid-cols-2">
                <Card title="New subject">
                    <form onSubmit={addSubject} className="grid gap-3 sm:grid-cols-3">
                        <input className={inputCls} placeholder="Code, e.g. CHEM" value={subCode} onChange={(e) => setSubCode(e.target.value)} />
                        <input className={`${inputCls} sm:col-span-2`} placeholder="Subject name" required value={subName} onChange={(e) => setSubName(e.target.value)} />
                        <div className="sm:col-span-3">
                            <Button type="submit">Add subject</Button>
                        </div>
                    </form>
                </Card>

                <Card title="Assign a teacher">
                    <form onSubmit={assign} className="grid gap-3 sm:grid-cols-3">
                        <select className={inputCls} value={secId} onChange={(e) => setSecId(e.target.value)}>
                            <option value="">Class / section</option>
                            {sections.map((o) => (
                                <option key={o.id} value={o.id}>
                                    {o.label}
                                </option>
                            ))}
                        </select>
                        <select className={inputCls} value={subId} onChange={(e) => setSubId(e.target.value)}>
                            <option value="">Subject</option>
                            {subjects.map((o) => (
                                <option key={o.id} value={o.id}>
                                    {o.label}
                                </option>
                            ))}
                        </select>
                        <select className={inputCls} value={teaId} onChange={(e) => setTeaId(e.target.value)}>
                            <option value="">No teacher yet</option>
                            {teachers.map((o) => (
                                <option key={o.id} value={o.id}>
                                    {o.label}
                                </option>
                            ))}
                        </select>
                        <div className="sm:col-span-3">
                            <Button type="submit">Save assignment</Button>
                        </div>
                    </form>
                </Card>
            </div>

            <Card title="Current assignments">
                <Table head={["Class / section", "Subject", "Teacher", ""]}>
                    {rows.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50">
                            <Td className="font-medium text-slate-900">{r.section}</Td>
                            <Td>{r.subject}</Td>
                            <Td>
                                <select
                                    className="rounded-md border border-slate-300 bg-white px-2 py-1 text-sm"
                                    value={r.teacherId}
                                    onChange={(e) => changeTeacher(r.id, e.target.value)}
                                >
                                    <option value="">No teacher</option>
                                    {teachers.map((t) => (
                                        <option key={t.id} value={t.id}>
                                            {t.label}
                                        </option>
                                    ))}
                                </select>
                            </Td>
                            <Td>
                                <button onClick={() => remove(r)} className="text-xs font-medium text-red-600 hover:underline">
                                    Remove
                                </button>
                            </Td>
                        </tr>
                    ))}
                </Table>
                {loading && <p className="py-6 text-center text-sm text-slate-400">Loading…</p>}
                {!loading && rows.length === 0 && <p className="py-6 text-center text-sm text-slate-400">No assignments yet.</p>}
            </Card>
        </>
    );
}