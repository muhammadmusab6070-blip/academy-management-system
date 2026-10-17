"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { PageHeader, Card } from "@/components/ui";

const SCHOOL = "Hameed Foundation School & Academy";
const one = (x: any) => (Array.isArray(x) ? x[0] : x);

async function fetchApps() {
    const { data } = await supabase.from("admission_applications").select("*").order("created_at", { ascending: false });
    return data ?? [];
}
async function fetchSections() {
    const { data } = await supabase.from("sections").select("id, name, classes(name)").order("name");
    return (data ?? []).map((s: any) => ({ id: s.id as string, label: `${one(s.classes)?.name ?? ""}-${s.name}` }));
}
async function fetchSectionSubjects(sectionId: string) {
    const { data } = await supabase.from("section_subjects").select("subjects(name)").eq("section_id", sectionId);
    return (data ?? []).map((r: any) => one(r.subjects)?.name as string).filter(Boolean);
}

function genPassword() {
    const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
    let p = "";
    for (let i = 0; i < 8; i++) p += chars[Math.floor(Math.random() * chars.length)];
    return `${p}@1`;
}
const emailFromRoll = (roll: string) => `${roll.toLowerCase().replace(/[^a-z0-9]/g, "")}@hameed.edu.pk`;

export default function Admissions() {
    const [apps, setApps] = useState<any[]>([]);
    const [sections, setSections] = useState<{ id: string; label: string }[]>([]);
    const [tab, setTab] = useState<"pending" | "approved" | "rejected">("pending");
    const [sel, setSel] = useState<any>(null);
    const [sectionId, setSectionId] = useState("");
    const [subjects, setSubjects] = useState<string[]>([]);
    const [roll, setRoll] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [note, setNote] = useState("");
    const [msg, setMsg] = useState("");
    const [busy, setBusy] = useState(false);
    const [letter, setLetter] = useState<null | { name: string; cls: string; roll: string; email: string; password: string }>(null);

    useEffect(() => {
        fetchApps().then(setApps);
        fetchSections().then(setSections);
    }, []);

    function open(a: any) {
        setSel(a);
        setSectionId("");
        setSubjects([]);
        setRoll("");
        setEmail("");
        setPassword(genPassword());
        setNote("");
        setMsg("");
        setLetter(null);
    }

    function pickSection(id: string) {
        setSectionId(id);
        if (id) fetchSectionSubjects(id).then(setSubjects);
        else setSubjects([]);
    }

    async function view(path: string | null) {
        if (!path) return;
        const { data } = await supabase.storage.from("admission-docs").createSignedUrl(path, 300);
        if (data) window.open(data.signedUrl, "_blank");
    }

    const approve = async () => {
        setMsg("");
        if (!sectionId) return setMsg("Choose a section.");
        if (!roll.trim()) return setMsg("Enter a roll number.");
        if (password.length < 8) return setMsg("Password must be 8+ characters.");
        const loginEmail = email.trim() || emailFromRoll(roll);
        setBusy(true);
        const { data } = await supabase.auth.getSession();
        const res = await fetch("/api/admin/approve-admission", {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
            body: JSON.stringify({ applicationId: sel.id, sectionId, rollNo: roll.trim(), email: loginEmail, password }),
        });
        const body = await res.json().catch(() => ({}));
        setBusy(false);
        if (!res.ok) return setMsg(body.error ?? "Failed");
        setLetter({
            name: sel.student_name,
            cls: sections.find((s) => s.id === sectionId)?.label ?? "",
            roll: roll.trim(),
            email: loginEmail,
            password,
        });
        fetchApps().then(setApps);
    };

    const reject = async () => {
        if (!confirm("Reject this application?")) return;
        setBusy(true);
        const { error } = await supabase.from("admission_applications").update({ status: "rejected", admin_note: note || null }).eq("id", sel.id);
        setBusy(false);
        if (error) return setMsg(error.message);
        setSel(null);
        fetchApps().then(setApps);
    };

    const input = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-200";
    const shown = apps.filter((a) => a.status === tab);
    const row = (k: string, v: any) => (
        <p className="text-sm">
            <span className="font-semibold">{k}:</span> {v || "—"}
        </p>
    );

    return (
        <>
            <style>{`
        @media print {
          aside, header, .no-print { display: none !important; }
          main { margin-left: 0 !important; padding: 0 !important; }
          body { background: #fff !important; }
        }
      `}</style>

            <div className="no-print">
                <PageHeader title="Admissions" subtitle="Review applications, assign a section and create the student login" />

                <div className="mb-4 flex gap-2">
                    {(["pending", "approved", "rejected"] as const).map((t) => (
                        <button
                            key={t}
                            onClick={() => {
                                setTab(t);
                                setSel(null);
                                setLetter(null);
                            }}
                            className={`rounded-lg px-4 py-2 text-sm font-medium capitalize ${tab === t ? "bg-indigo-600 text-white" : "border border-slate-300 bg-white"}`}
                        >
                            {t} ({apps.filter((a) => a.status === t).length})
                        </button>
                    ))}
                </div>

                <div className="grid gap-4 lg:grid-cols-3">
                    <Card title="Applications" className="lg:col-span-1">
                        {shown.length === 0 ? (
                            <p className="text-sm text-slate-400">None</p>
                        ) : (
                            <ul className="space-y-2">
                                {shown.map((a) => (
                                    <li key={a.id}>
                                        <button
                                            onClick={() => open(a)}
                                            className={`w-full rounded-lg border p-3 text-left text-sm ${sel?.id === a.id ? "border-indigo-500 bg-indigo-50" : "border-slate-200 hover:bg-slate-50"}`}
                                        >
                                            <p className="font-semibold">{a.student_name}</p>
                                            <p className="text-xs text-slate-500">
                                                {a.applying_for} · {new Date(a.created_at).toLocaleDateString()}
                                            </p>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Card>

                    <div className="space-y-4 lg:col-span-2">
                        {!sel && <Card><p className="text-sm text-slate-400">Select an application.</p></Card>}

                        {sel && (
                            <>
                                <Card title="Application details">
                                    <div className="grid gap-1 md:grid-cols-2">
                                        {row("Student", sel.student_name)}
                                        {row("Student CNIC / B-Form", sel.student_cnic)}
                                        {row("Gender", sel.gender)}
                                        {row("Date of birth", sel.date_of_birth)}
                                        {row("Applying for", sel.applying_for)}
                                        {row("Father", sel.father_name)}
                                        {row("Guardian", sel.guardian_name)}
                                        {row("Guardian CNIC", sel.guardian_cnic)}
                                        {row("Phone", sel.guardian_phone)}
                                        {row("Google email", sel.applicant_email)}
                                        {row("Address", sel.address)}
                                    </div>
                                    <h3 className="mb-1 mt-4 text-sm font-semibold uppercase tracking-wide text-slate-500">Previous school</h3>
                                    <div className="grid gap-1 md:grid-cols-2">
                                        {row("School", sel.previous_school)}
                                        {row("Last class", sel.previous_class)}
                                        {row("Year", sel.previous_year)}
                                        {row("Percentage", sel.previous_percentage)}
                                        {row("Grade", sel.previous_grade)}
                                        {row("Reason for leaving", sel.leaving_reason)}
                                    </div>
                                    <div className="mt-4 flex gap-2">
                                        <button disabled={!sel.photo_path} onClick={() => view(sel.photo_path)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm disabled:opacity-40">
                                            View photo
                                        </button>
                                        <button disabled={!sel.result_card_path} onClick={() => view(sel.result_card_path)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm disabled:opacity-40">
                                            View result card
                                        </button>
                                    </div>
                                </Card>

                                {sel.status === "pending" && !letter && (
                                    <Card title="Approve admission">
                                        <div className="grid gap-3 md:grid-cols-2">
                                            <div className="md:col-span-2">
                                                <label className="mb-1 block text-sm font-medium">Section</label>
                                                <select className={input} value={sectionId} onChange={(e) => pickSection(e.target.value)}>
                                                    <option value="">Select section…</option>
                                                    {sections.map((s) => (
                                                        <option key={s.id} value={s.id}>
                                                            {s.label}
                                                        </option>
                                                    ))}
                                                </select>
                                                {sectionId && (
                                                    <p className="mt-1 text-xs text-slate-500">
                                                        Subjects: {subjects.length ? subjects.join(", ") : "none assigned yet (use Subjects & Teachers)"}
                                                    </p>
                                                )}
                                            </div>
                                            <div>
                                                <label className="mb-1 block text-sm font-medium">Roll number</label>
                                                <input className={input} placeholder="HF-2026-014" value={roll} onChange={(e) => setRoll(e.target.value)} />
                                            </div>
                                            <div>
                                                <label className="mb-1 block text-sm font-medium">Portal email (blank = auto)</label>
                                                <input className={input} placeholder={roll ? emailFromRoll(roll) : "auto from roll number"} value={email} onChange={(e) => setEmail(e.target.value)} />
                                            </div>
                                            <div className="md:col-span-2">
                                                <label className="mb-1 block text-sm font-medium">Portal password</label>
                                                <input className={input} value={password} onChange={(e) => setPassword(e.target.value)} />
                                            </div>
                                            <div className="md:col-span-2">
                                                <label className="mb-1 block text-sm font-medium">Note (used if rejecting)</label>
                                                <input className={input} value={note} onChange={(e) => setNote(e.target.value)} />
                                            </div>
                                        </div>
                                        {msg && <p className="mt-3 text-sm text-red-600">{msg}</p>}
                                        <div className="mt-4 flex gap-2">
                                            <button disabled={busy} onClick={approve} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50">
                                                {busy ? "Working…" : "Approve & create login"}
                                            </button>
                                            <button disabled={busy} onClick={reject} className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50">
                                                Reject
                                            </button>
                                        </div>
                                    </Card>
                                )}

                                {letter && (
                                    <Card title="Approved">
                                        <p className="mb-3 text-sm text-emerald-700">Admission approved. Print the letter and give it to the parent. The password is shown only now.</p>
                                        <button onClick={() => window.print()} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
                                            Print admission letter
                                        </button>
                                    </Card>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>

            {letter && (
                <div className="mx-auto mt-6 max-w-2xl rounded-xl border border-slate-300 bg-white p-10">
                    <div className="border-b-2 border-slate-800 pb-3 text-center">
                        <h2 className="text-xl font-bold uppercase tracking-wide">{SCHOOL}</h2>
                        <p className="mt-1 text-sm font-semibold">Admission Confirmation Letter</p>
                    </div>
                    <p className="mt-6 text-sm">Date: {new Date().toLocaleDateString()}</p>
                    <p className="mt-4 text-sm leading-relaxed">
                        We are pleased to confirm the admission of <strong>{letter.name}</strong> in <strong>{letter.cls}</strong> with
                        Roll Number <strong>{letter.roll}</strong>.
                    </p>
                    <div className="mt-6 rounded-lg border border-slate-400 p-4 text-sm">
                        <p className="mb-2 font-semibold">Student Portal Login</p>
                        <p>Website: {typeof window !== "undefined" ? `${window.location.origin}/login` : ""}</p>
                        <p>Email: <strong>{letter.email}</strong></p>
                        <p>Password: <strong>{letter.password}</strong></p>
                    </div>
                    <p className="mt-4 text-xs text-slate-600">Please change the password after the first login (My Password). Keep these details private.</p>
                    <div className="mt-12 flex justify-end text-sm">
                        <span className="border-t border-slate-700 px-8 pt-1">Principal</span>
                    </div>
                </div>
            )}
        </>
    );
}