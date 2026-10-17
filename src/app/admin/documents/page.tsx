"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { PageHeader, Card } from "@/components/ui";

const SCHOOL = "Hameed Foundation School & Academy";
const one = (x: any) => (Array.isArray(x) ? x[0] : x);

type Scale = { min: number; max: number; grade: string };
const DEFAULT_SCALE: Scale[] = [
    { min: 90, max: 100, grade: "A+" },
    { min: 80, max: 89.99, grade: "A" },
    { min: 70, max: 79.99, grade: "B" },
    { min: 60, max: 69.99, grade: "C" },
    { min: 50, max: 59.99, grade: "D" },
    { min: 0, max: 49.99, grade: "F" },
];
const gradeOf = (pct: number, scale: Scale[]) =>
    (scale.find((s) => pct >= s.min && pct <= s.max) ?? scale[scale.length - 1]).grade;

async function fetchBase() {
    const [sec, terms, gs] = await Promise.all([
        supabase.from("sections").select("id, name, classes(name)").order("name"),
        supabase.from("terms").select("id, name").order("name"),
        supabase.from("grade_scale").select("min_pct, max_pct, grade").order("min_pct", { ascending: false }),
    ]);
    const sections = (sec.data ?? []).map((s: any) => ({ id: s.id as string, label: `${one(s.classes)?.name ?? ""}-${s.name}` }));
    const scale: Scale[] =
        (gs.data ?? []).length > 0
            ? (gs.data ?? []).map((g: any) => ({ min: Number(g.min_pct), max: Number(g.max_pct), grade: g.grade }))
            : DEFAULT_SCALE;
    return { sections, terms: (terms.data ?? []) as { id: string; name: string }[], scale };
}

async function fetchStudents(sectionId: string) {
    const { data } = await supabase
        .from("enrollments")
        .select("id, students(roll_no, guardian_name, profiles(full_name))")
        .eq("section_id", sectionId);
    const rows = (data ?? []).map((e: any) => {
        const s = one(e.students);
        return {
            enrollmentId: e.id as string,
            name: (one(s?.profiles)?.full_name ?? "") as string,
            roll: (s?.roll_no ?? "") as string,
            guardian: (s?.guardian_name ?? "") as string,
        };
    });
    return rows.sort((a, b) => a.roll.localeCompare(b.roll, undefined, { numeric: true }));
}

async function fetchMarks(enrollmentIds: string[]) {
    if (enrollmentIds.length === 0) return [];
    const { data } = await supabase
        .from("marks")
        .select("enrollment_id, obtained, assessments(term_id, total_marks, section_subjects(subjects(name)))")
        .in("enrollment_id", enrollmentIds);
    return (data ?? []).map((m: any) => {
        const a = one(m.assessments);
        return {
            enrollmentId: m.enrollment_id as string,
            obtained: m.obtained === null ? null : Number(m.obtained),
            total: Number(a?.total_marks ?? 0),
            termId: (a?.term_id ?? null) as string | null,
            subject: (one(one(a?.section_subjects)?.subjects)?.name ?? "?") as string,
        };
    });
}

export default function Documents() {
    const [sections, setSections] = useState<{ id: string; label: string }[]>([]);
    const [terms, setTerms] = useState<{ id: string; name: string }[]>([]);
    const [scale, setScale] = useState<Scale[]>(DEFAULT_SCALE);
    const [sectionId, setSectionId] = useState("");
    const [termId, setTermId] = useState("all");
    const [mode, setMode] = useState<"result" | "slip">("result");
    const [examTitle, setExamTitle] = useState("Midterm Examination 2026");
    const [examDate, setExamDate] = useState("");
    const [students, setStudents] = useState<any[]>([]);
    const [marks, setMarks] = useState<any[]>([]);
    const [loaded, setLoaded] = useState(false);

    useEffect(() => {
        fetchBase().then((b) => {
            setSections(b.sections);
            setTerms(b.terms);
            setScale(b.scale);
        });
    }, []);

    function pickSection(id: string) {
        setSectionId(id);
        setLoaded(false);
        if (!id) {
            setStudents([]);
            setMarks([]);
            return;
        }
        fetchStudents(id).then(async (st) => {
            const mk = await fetchMarks(st.map((s) => s.enrollmentId));
            setStudents(st);
            setMarks(mk);
            setLoaded(true);
        });
    }

    const sectionLabel = sections.find((s) => s.id === sectionId)?.label ?? "";
    const termLabel = termId === "all" ? "All terms" : (terms.find((t) => t.id === termId)?.name ?? "");

    function cardFor(enrollmentId: string) {
        const mine = marks.filter((m) => m.enrollmentId === enrollmentId && m.obtained !== null && (termId === "all" || m.termId === termId));
        const bySubject = new Map<string, { got: number; total: number }>();
        for (const m of mine) {
            const cur = bySubject.get(m.subject) ?? { got: 0, total: 0 };
            cur.got += m.obtained;
            cur.total += m.total;
            bySubject.set(m.subject, cur);
        }
        const rows = [...bySubject.entries()]
            .sort((a, b) => a[0].localeCompare(b[0]))
            .map(([subject, v]) => {
                const pct = v.total > 0 ? (v.got / v.total) * 100 : 0;
                return { subject, got: v.got, total: v.total, pct, grade: gradeOf(pct, scale) };
            });
        const got = rows.reduce((s, r) => s + r.got, 0);
        const total = rows.reduce((s, r) => s + r.total, 0);
        const pct = total > 0 ? (got / total) * 100 : 0;
        return { rows, got, total, pct, grade: gradeOf(pct, scale) };
    }

    const input = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-200";

    return (
        <>
            <style>{`
        @media print {
          aside, header, .no-print { display: none !important; }
          main { margin-left: 0 !important; padding: 0 !important; }
          body { background: #fff !important; }
          .page-break { break-after: page; }
        }
      `}</style>

            <div className="no-print">
                <PageHeader title="Documents (PDF)" subtitle="Result cards and roll number slips — print, then choose Save as PDF" />
                <Card className="mb-6">
                    <div className="grid gap-3 md:grid-cols-4">
                        <div>
                            <label className="mb-1 block text-sm font-medium text-slate-700">Section</label>
                            <select className={input} value={sectionId} onChange={(e) => pickSection(e.target.value)}>
                                <option value="">Select section…</option>
                                {sections.map((s) => (
                                    <option key={s.id} value={s.id}>
                                        {s.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="mb-1 block text-sm font-medium text-slate-700">Document</label>
                            <select className={input} value={mode} onChange={(e) => setMode(e.target.value as "result" | "slip")}>
                                <option value="result">Result cards</option>
                                <option value="slip">Roll number slips</option>
                            </select>
                        </div>
                        {mode === "result" ? (
                            <div>
                                <label className="mb-1 block text-sm font-medium text-slate-700">Term</label>
                                <select className={input} value={termId} onChange={(e) => setTermId(e.target.value)}>
                                    <option value="all">All terms</option>
                                    {terms.map((t) => (
                                        <option key={t.id} value={t.id}>
                                            {t.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        ) : (
                            <>
                                <div>
                                    <label className="mb-1 block text-sm font-medium text-slate-700">Exam title</label>
                                    <input className={input} value={examTitle} onChange={(e) => setExamTitle(e.target.value)} />
                                </div>
                                <div>
                                    <label className="mb-1 block text-sm font-medium text-slate-700">Starting date</label>
                                    <input className={input} placeholder="e.g. 10 Nov 2026" value={examDate} onChange={(e) => setExamDate(e.target.value)} />
                                </div>
                            </>
                        )}
                    </div>
                    <div className="mt-4 flex items-center gap-3">
                        <button
                            onClick={() => window.print()}
                            disabled={!loaded || students.length === 0}
                            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                        >
                            Print / Save as PDF
                        </button>
                        <span className="text-sm text-slate-500">
              {loaded ? `${students.length} student(s) in ${sectionLabel}` : "Select a section to preview"}
            </span>
                    </div>
                </Card>
            </div>

            {loaded && mode === "result" && (
                <div>
                    {students.map((s) => {
                        const c = cardFor(s.enrollmentId);
                        return (
                            <div key={s.enrollmentId} className="page-break mx-auto mb-6 max-w-3xl rounded-xl border border-slate-300 bg-white p-8">
                                <div className="border-b-2 border-slate-800 pb-3 text-center">
                                    <h2 className="text-xl font-bold uppercase tracking-wide">{SCHOOL}</h2>
                                    <p className="mt-1 text-sm font-semibold">Result Card — {termLabel}</p>
                                </div>
                                <div className="my-4 grid grid-cols-2 gap-y-1 text-sm">
                                    <p><span className="font-semibold">Name:</span> {s.name}</p>
                                    <p><span className="font-semibold">Roll No:</span> {s.roll}</p>
                                    <p><span className="font-semibold">Class:</span> {sectionLabel}</p>
                                    <p><span className="font-semibold">Guardian:</span> {s.guardian || "—"}</p>
                                </div>
                                <table className="w-full border-collapse text-sm">
                                    <thead>
                                    <tr className="bg-slate-100">
                                        <th className="border border-slate-400 px-2 py-1 text-left">Subject</th>
                                        <th className="border border-slate-400 px-2 py-1">Total</th>
                                        <th className="border border-slate-400 px-2 py-1">Obtained</th>
                                        <th className="border border-slate-400 px-2 py-1">%</th>
                                        <th className="border border-slate-400 px-2 py-1">Grade</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {c.rows.length === 0 && (
                                        <tr>
                                            <td colSpan={5} className="border border-slate-400 px-2 py-3 text-center text-slate-500">
                                                No marks entered
                                            </td>
                                        </tr>
                                    )}
                                    {c.rows.map((r) => (
                                        <tr key={r.subject}>
                                            <td className="border border-slate-400 px-2 py-1">{r.subject}</td>
                                            <td className="border border-slate-400 px-2 py-1 text-center">{r.total}</td>
                                            <td className="border border-slate-400 px-2 py-1 text-center">{r.got}</td>
                                            <td className="border border-slate-400 px-2 py-1 text-center">{r.pct.toFixed(1)}</td>
                                            <td className="border border-slate-400 px-2 py-1 text-center font-semibold">{r.grade}</td>
                                        </tr>
                                    ))}
                                    <tr className="bg-slate-100 font-semibold">
                                        <td className="border border-slate-400 px-2 py-1">Grand total</td>
                                        <td className="border border-slate-400 px-2 py-1 text-center">{c.total}</td>
                                        <td className="border border-slate-400 px-2 py-1 text-center">{c.got}</td>
                                        <td className="border border-slate-400 px-2 py-1 text-center">{c.pct.toFixed(1)}</td>
                                        <td className="border border-slate-400 px-2 py-1 text-center">{c.grade}</td>
                                    </tr>
                                    </tbody>
                                </table>
                                <div className="mt-12 flex justify-between text-sm">
                                    <span className="border-t border-slate-700 px-6 pt-1">Class Teacher</span>
                                    <span className="border-t border-slate-700 px-6 pt-1">Principal</span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {loaded && mode === "slip" && (
                <div className="grid grid-cols-2 gap-4">
                    {students.map((s, i) => (
                        <div
                            key={s.enrollmentId}
                            className={`rounded-lg border-2 border-dashed border-slate-500 bg-white p-4 text-sm ${(i + 1) % 8 === 0 ? "page-break" : ""}`}
                            style={{ breakInside: "avoid" }}
                        >
                            <p className="text-center text-sm font-bold uppercase">{SCHOOL}</p>
                            <p className="text-center text-xs font-semibold">Roll Number Slip</p>
                            <p className="mb-2 text-center text-xs">{examTitle}</p>
                            <p><span className="font-semibold">Name:</span> {s.name}</p>
                            <p><span className="font-semibold">Roll No:</span> {s.roll}</p>
                            <p><span className="font-semibold">Class:</span> {sectionLabel}</p>
                            {examDate && <p><span className="font-semibold">Starts:</span> {examDate}</p>}
                            <p className="mt-6 text-right text-xs">
                                <span className="border-t border-slate-700 px-4 pt-1">Principal</span>
                            </p>
                        </div>
                    ))}
                </div>
            )}
        </>
    );
}