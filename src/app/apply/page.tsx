"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Me = { id: string; email: string } | null | undefined;

const EMPTY = {
    student_name: "",
    student_cnic: "",
    gender: "male",
    date_of_birth: "",
    applying_for: "",
    father_name: "",
    guardian_name: "",
    guardian_cnic: "",
    guardian_phone: "",
    address: "",
    previous_school: "",
    previous_class: "",
    previous_year: "",
    previous_percentage: "",
    previous_grade: "",
    leaving_reason: "",
};

const digits = (s: string) => s.replace(/\D/g, "").slice(0, 13);

async function fetchMine(uid: string) {
    const { data } = await supabase
        .from("admission_applications")
        .select("id, student_name, applying_for, status, admin_note, created_at")
        .eq("applicant_id", uid)
        .order("created_at", { ascending: false });
    return data ?? [];
}

async function fetchClasses() {
    const { data } = await supabase.from("classes").select("name").order("name");
    return (data ?? []).map((c: any) => c.name as string);
}

async function upload(uid: string, file: File, kind: string) {
    if (file.size > 5 * 1024 * 1024) throw new Error(`${file.name} is larger than 5 MB.`);
    const ext = (file.name.split(".").pop() ?? "bin").toLowerCase();
    const path = `${uid}/${kind}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("admission-docs").upload(path, file, { contentType: file.type });
    if (error) throw new Error(error.message);
    return path;
}

export default function Apply() {
    const [me, setMe] = useState<Me>(undefined);
    const [apps, setApps] = useState<any[]>([]);
    const [classes, setClasses] = useState<string[]>([]);
    const [f, setF] = useState({ ...EMPTY });
    const [photo, setPhoto] = useState<File | null>(null);
    const [card, setCard] = useState<File | null>(null);
    const [showForm, setShowForm] = useState(false);
    const [msg, setMsg] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        supabase.auth.getSession().then(({ data }) => {
            const u = data.session?.user;
            setMe(u ? { id: u.id, email: u.email ?? "" } : null);
        });
        const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
            const u = session?.user;
            setMe(u ? { id: u.id, email: u.email ?? "" } : null);
        });
        fetchClasses().then(setClasses);
        return () => sub.subscription.unsubscribe();
    }, []);

    useEffect(() => {
        if (me) fetchMine(me.id).then(setApps);
    }, [me]);

    const google = async () => {
        await supabase.auth.signInWithOAuth({
            provider: "google",
            options: { redirectTo: `${window.location.origin}/apply` },
        });
    };

    const set = (k: keyof typeof EMPTY, v: string) => setF((p) => ({ ...p, [k]: v }));

    const submit = async (e: { preventDefault: () => void }) => {
        e.preventDefault();
        setMsg("");
        if (!me) return;
        if (f.student_cnic.length !== 13) return setMsg("Student CNIC / B-Form must be 13 digits.");
        if (f.guardian_cnic.length !== 13) return setMsg("Father/Guardian CNIC must be 13 digits.");
        if (!f.applying_for) return setMsg("Choose the class you are applying for.");
        setBusy(true);
        try {
            const photoPath = photo ? await upload(me.id, photo, "photo") : null;
            const cardPath = card ? await upload(me.id, card, "result") : null;
            const pct = f.previous_percentage === "" ? null : Number(f.previous_percentage);
            const { error } = await supabase.from("admission_applications").insert({
                applicant_id: me.id,
                applicant_email: me.email,
                student_name: f.student_name.trim(),
                student_cnic: f.student_cnic,
                gender: f.gender,
                date_of_birth: f.date_of_birth || null,
                applying_for: f.applying_for,
                father_name: f.father_name.trim(),
                guardian_name: f.guardian_name.trim() || null,
                guardian_cnic: f.guardian_cnic,
                guardian_phone: f.guardian_phone.trim(),
                address: f.address.trim() || null,
                previous_school: f.previous_school.trim() || null,
                previous_class: f.previous_class.trim() || null,
                previous_year: f.previous_year.trim() || null,
                previous_percentage: pct,
                previous_grade: f.previous_grade.trim() || null,
                leaving_reason: f.leaving_reason.trim() || null,
                photo_path: photoPath,
                result_card_path: cardPath,
            });
            if (error) throw new Error(error.message);
            setF({ ...EMPTY });
            setPhoto(null);
            setCard(null);
            setShowForm(false);
            fetchMine(me.id).then(setApps);
        } catch (err: any) {
            setMsg(err.message ?? "Something went wrong.");
        }
        setBusy(false);
    };

    const input = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-200";
    const label = "mb-1 block text-sm font-medium text-slate-700";
    const tone: Record<string, string> = {
        pending: "bg-amber-50 text-amber-700 ring-amber-200",
        approved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
        rejected: "bg-red-50 text-red-700 ring-red-200",
    };

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            <header className="border-b border-slate-200 bg-white">
                <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4">
                    <Link href="/" className="font-bold">
                        Hameed Foundation School &amp; Academy
                    </Link>
                    {me && (
                        <button onClick={() => supabase.auth.signOut()} className="text-sm text-slate-600 hover:underline">
                            Sign out ({me.email})
                        </button>
                    )}
                </div>
            </header>

            <main className="mx-auto max-w-3xl px-4 py-8">
                <h1 className="text-2xl font-semibold">Online Admission</h1>

                {me === undefined && <p className="mt-6 text-sm text-slate-500">Loading…</p>}

                {me === null && (
                    <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6 text-center">
                        <p className="mb-4 text-sm text-slate-600">Sign in with your Google account to start your application.</p>
                        <button onClick={google} className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
                            Continue with Google
                        </button>
                    </div>
                )}

                {me && apps.length > 0 && (
                    <div className="mt-6 space-y-3">
                        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Your applications</h2>
                        {apps.map((a) => (
                            <div key={a.id} className="flex items-start justify-between rounded-xl border border-slate-200 bg-white p-4">
                                <div>
                                    <p className="font-semibold">{a.student_name}</p>
                                    <p className="text-sm text-slate-500">Applying for {a.applying_for}</p>
                                    {a.status === "approved" && (
                                        <p className="mt-1 text-sm text-emerald-700">
                                            Approved. Please visit the school office to receive your admission letter and portal login.
                                        </p>
                                    )}
                                    {a.status === "rejected" && a.admin_note && <p className="mt-1 text-sm text-red-700">Note: {a.admin_note}</p>}
                                </div>
                                <span className={`rounded-full px-3 py-1 text-xs font-medium capitalize ring-1 ${tone[a.status]}`}>{a.status}</span>
                            </div>
                        ))}
                        {!showForm && (
                            <button onClick={() => setShowForm(true)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-white">
                                Apply for another child
                            </button>
                        )}
                    </div>
                )}

                {me && (apps.length === 0 || showForm) && (
                    <form onSubmit={submit} className="mt-6 space-y-6">
                        <section className="rounded-xl border border-slate-200 bg-white p-5">
                            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">Student</h2>
                            <div className="grid gap-3 md:grid-cols-2">
                                <div>
                                    <label className={label}>Student full name</label>
                                    <input className={input} required value={f.student_name} onChange={(e) => set("student_name", e.target.value)} />
                                </div>
                                <div>
                                    <label className={label}>Student CNIC / B-Form (13 digits)</label>
                                    <input className={input} required inputMode="numeric" placeholder="3310012345671" value={f.student_cnic} onChange={(e) => set("student_cnic", digits(e.target.value))} />
                                </div>
                                <div>
                                    <label className={label}>Gender</label>
                                    <select className={input} value={f.gender} onChange={(e) => set("gender", e.target.value)}>
                                        <option value="male">Male</option>
                                        <option value="female">Female</option>
                                    </select>
                                </div>
                                <div>
                                    <label className={label}>Date of birth</label>
                                    <input type="date" className={input} required value={f.date_of_birth} onChange={(e) => set("date_of_birth", e.target.value)} />
                                </div>
                                <div className="md:col-span-2">
                                    <label className={label}>Applying for class</label>
                                    <select className={input} required value={f.applying_for} onChange={(e) => set("applying_for", e.target.value)}>
                                        <option value="">Select class…</option>
                                        {classes.map((c) => (
                                            <option key={c} value={c}>
                                                {c}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="md:col-span-2">
                                    <label className={label}>Passport size photo (JPG/PNG, max 5 MB)</label>
                                    <input type="file" accept="image/jpeg,image/png" className={input} onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
                                </div>
                            </div>
                        </section>

                        <section className="rounded-xl border border-slate-200 bg-white p-5">
                            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">Father / Guardian</h2>
                            <div className="grid gap-3 md:grid-cols-2">
                                <div>
                                    <label className={label}>Father name</label>
                                    <input className={input} required value={f.father_name} onChange={(e) => set("father_name", e.target.value)} />
                                </div>
                                <div>
                                    <label className={label}>Guardian name (if different)</label>
                                    <input className={input} value={f.guardian_name} onChange={(e) => set("guardian_name", e.target.value)} />
                                </div>
                                <div>
                                    <label className={label}>Father / Guardian CNIC (13 digits)</label>
                                    <input className={input} required inputMode="numeric" value={f.guardian_cnic} onChange={(e) => set("guardian_cnic", digits(e.target.value))} />
                                </div>
                                <div>
                                    <label className={label}>Phone number</label>
                                    <input className={input} required placeholder="03xx-xxxxxxx" value={f.guardian_phone} onChange={(e) => set("guardian_phone", e.target.value)} />
                                </div>
                                <div className="md:col-span-2">
                                    <label className={label}>Home address</label>
                                    <input className={input} value={f.address} onChange={(e) => set("address", e.target.value)} />
                                </div>
                            </div>
                        </section>

                        <section className="rounded-xl border border-slate-200 bg-white p-5">
                            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">Previous school record</h2>
                            <div className="grid gap-3 md:grid-cols-2">
                                <div className="md:col-span-2">
                                    <label className={label}>Previous school name</label>
                                    <input className={input} value={f.previous_school} onChange={(e) => set("previous_school", e.target.value)} />
                                </div>
                                <div>
                                    <label className={label}>Last class passed</label>
                                    <input className={input} value={f.previous_class} onChange={(e) => set("previous_class", e.target.value)} />
                                </div>
                                <div>
                                    <label className={label}>Year</label>
                                    <input className={input} placeholder="2025" value={f.previous_year} onChange={(e) => set("previous_year", e.target.value)} />
                                </div>
                                <div>
                                    <label className={label}>Percentage (%)</label>
                                    <input type="number" min={0} max={100} step="0.01" className={input} value={f.previous_percentage} onChange={(e) => set("previous_percentage", e.target.value)} />
                                </div>
                                <div>
                                    <label className={label}>Grade</label>
                                    <input className={input} value={f.previous_grade} onChange={(e) => set("previous_grade", e.target.value)} />
                                </div>
                                <div className="md:col-span-2">
                                    <label className={label}>Reason for leaving</label>
                                    <input className={input} value={f.leaving_reason} onChange={(e) => set("leaving_reason", e.target.value)} />
                                </div>
                                <div className="md:col-span-2">
                                    <label className={label}>Previous result card / certificate (JPG, PNG or PDF, max 5 MB)</label>
                                    <input type="file" accept="image/jpeg,image/png,application/pdf" className={input} onChange={(e) => setCard(e.target.files?.[0] ?? null)} />
                                </div>
                            </div>
                        </section>

                        {msg && <p className="text-sm text-red-600">{msg}</p>}
                        <button disabled={busy} className="rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
                            {busy ? "Submitting…" : "Submit application"}
                        </button>
                    </form>
                )}
            </main>
        </div>
    );
}