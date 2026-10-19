"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import "./apply.css";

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

const ICON = {
    upload: "M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12",
    alert: "M12 9v4M12 17h.01M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z",
    user: "M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z",
};

function Ico({ d }: { d: string }) {
    return (
        <svg className="ap-ico" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={d} />
        </svg>
    );
}

function Field({ label, full, children }: { label: string; full?: boolean; children: ReactNode }) {
    return (
        <label className={`ap-f ${full ? "full" : ""}`}>
            <span className="l">{label}</span>
            {children}
        </label>
    );
}

function Section({ n, title, hint, children }: { n: number; title: string; hint: string; children: ReactNode }) {
    return (
        <section className="ap-sec">
            <div className="ap-sec-h">
                <div className="ap-sec-n">{n}</div>
                <div>
                    <h2>{title}</h2>
                    <span>{hint}</span>
                </div>
            </div>
            <div className="ap-grid">{children}</div>
        </section>
    );
}

function FilePick({ title, hint, accept, file, onPick }: { title: string; hint: string; accept: string; file: File | null; onPick: (f: File | null) => void }) {
    return (
        <label className={`ap-file ${file ? "has" : ""}`}>
            <span className="ap-file-i">
                <Ico d={ICON.upload} />
            </span>
            <span className="ap-file-t">
                <b>{file ? "Change file" : title}</b>
                <small>{file ? file.name : hint}</small>
            </span>
            <input type="file" accept={accept} onChange={(e) => onPick(e.target.files?.[0] ?? null)} />
        </label>
    );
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

    const formOpen = !!me && (apps.length === 0 || showForm);

    return (
        <div className="ap">
            <header className="ap-top">
                <div className="ap-blob a" />
                <div className="ap-blob b" />
                <div className="ap-wrap">
                    <div className="ap-nav">
                        <Link href="/" className="ap-brand">
                            <span className="ap-logo">H</span>
                            <span className="ap-brand-t">Hameed Foundation School &amp; Academy</span>
                        </Link>
                        {me && (
                            <button onClick={() => supabase.auth.signOut()} className="ap-out">
                                Sign out ({me.email})
                            </button>
                        )}
                    </div>
                    <div className="ap-head">
                        <span className="ap-eyebrow">Admissions open</span>
                        <h1>
                            Online <em>admission</em>
                        </h1>
                        <p>Fill in the form once. The school reviews it, assigns a class and section, and sends the portal login.</p>
                    </div>
                </div>
            </header>

            <main className="ap-main">
                {me === undefined && (
                    <div className="ap-card">
                        <div className="ap-loading">
                            <span className="ap-spin" /> Loading…
                        </div>
                    </div>
                )}

                {me === null && (
                    <div className="ap-card center">
                        <h2>Start your application</h2>
                        <p>Sign in with your Google account. No new password to remember.</p>
                        <div className="ap-steps">
                            <span><b>1</b> Sign in</span>
                            <span><b>2</b> Fill the form</span>
                            <span><b>3</b> School confirms</span>
                        </div>
                        <div style={{ marginTop: 28 }}>
                            <button onClick={google} className="ap-btn">
                                <Ico d={ICON.user} /> Continue with Google
                            </button>
                        </div>
                    </div>
                )}

                {me && apps.length > 0 && (
                    <div>
                        <h2 className="ap-sec-t">Your applications</h2>
                        <div className="ap-apps">
                            {apps.map((a) => (
                                <div key={a.id} className="ap-app">
                                    <div>
                                        <b>{a.student_name}</b>
                                        <small>Applying for {a.applying_for}</small>
                                        {a.status === "approved" && (
                                            <p className="ap-ok">Approved. Please visit the school office to receive your admission letter and portal login.</p>
                                        )}
                                        {a.status === "rejected" && a.admin_note && <p className="ap-no">Note: {a.admin_note}</p>}
                                    </div>
                                    <span className={`ap-pill ${a.status}`}>{a.status}</span>
                                </div>
                            ))}
                        </div>
                        {!showForm && (
                            <div className="ap-more">
                                <button onClick={() => setShowForm(true)} className="ap-btn ghost">
                                    Apply for another child
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {formOpen && (
                    <form onSubmit={submit} className={`ap-form ${apps.length === 0 ? "first" : ""}`}>
                        <Section n={1} title="Student" hint="Details exactly as on the B-Form">
                            <Field label="Student full name">
                                <input className="ap-in" required value={f.student_name} onChange={(e) => set("student_name", e.target.value)} />
                            </Field>
                            <Field label="Student CNIC / B-Form (13 digits)">
                                <input className="ap-in" required inputMode="numeric" placeholder="3310012345671" value={f.student_cnic} onChange={(e) => set("student_cnic", digits(e.target.value))} />
                            </Field>
                            <Field label="Gender">
                                <select className="ap-in" value={f.gender} onChange={(e) => set("gender", e.target.value)}>
                                    <option value="male">Male</option>
                                    <option value="female">Female</option>
                                </select>
                            </Field>
                            <Field label="Date of birth">
                                <input type="date" className="ap-in" required value={f.date_of_birth} onChange={(e) => set("date_of_birth", e.target.value)} />
                            </Field>
                            <Field label="Applying for class" full>
                                <select className="ap-in" required value={f.applying_for} onChange={(e) => set("applying_for", e.target.value)}>
                                    <option value="">Select class…</option>
                                    {classes.map((c) => (
                                        <option key={c} value={c}>
                                            {c}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                            <div className="ap-f full">
                                <span className="l">Passport size photo</span>
                                <FilePick title="Upload photo" hint="JPG or PNG, max 5 MB" accept="image/jpeg,image/png" file={photo} onPick={setPhoto} />
                            </div>
                        </Section>

                        <Section n={2} title="Father / Guardian" hint="Who the school should contact">
                            <Field label="Father name">
                                <input className="ap-in" required value={f.father_name} onChange={(e) => set("father_name", e.target.value)} />
                            </Field>
                            <Field label="Guardian name (if different)">
                                <input className="ap-in" value={f.guardian_name} onChange={(e) => set("guardian_name", e.target.value)} />
                            </Field>
                            <Field label="Father / Guardian CNIC (13 digits)">
                                <input className="ap-in" required inputMode="numeric" value={f.guardian_cnic} onChange={(e) => set("guardian_cnic", digits(e.target.value))} />
                            </Field>
                            <Field label="Phone number">
                                <input className="ap-in" required placeholder="03xx-xxxxxxx" value={f.guardian_phone} onChange={(e) => set("guardian_phone", e.target.value)} />
                            </Field>
                            <Field label="Home address" full>
                                <input className="ap-in" value={f.address} onChange={(e) => set("address", e.target.value)} />
                            </Field>
                        </Section>

                        <Section n={3} title="Previous school record" hint="Optional, but it helps us place your child">
                            <Field label="Previous school name" full>
                                <input className="ap-in" value={f.previous_school} onChange={(e) => set("previous_school", e.target.value)} />
                            </Field>
                            <Field label="Last class passed">
                                <input className="ap-in" value={f.previous_class} onChange={(e) => set("previous_class", e.target.value)} />
                            </Field>
                            <Field label="Year">
                                <input className="ap-in" placeholder="2025" value={f.previous_year} onChange={(e) => set("previous_year", e.target.value)} />
                            </Field>
                            <Field label="Percentage (%)">
                                <input type="number" min={0} max={100} step="0.01" className="ap-in" value={f.previous_percentage} onChange={(e) => set("previous_percentage", e.target.value)} />
                            </Field>
                            <Field label="Grade">
                                <input className="ap-in" value={f.previous_grade} onChange={(e) => set("previous_grade", e.target.value)} />
                            </Field>
                            <Field label="Reason for leaving" full>
                                <input className="ap-in" value={f.leaving_reason} onChange={(e) => set("leaving_reason", e.target.value)} />
                            </Field>
                            <div className="ap-f full">
                                <span className="l">Previous result card / certificate</span>
                                <FilePick title="Upload result card" hint="JPG, PNG or PDF, max 5 MB" accept="image/jpeg,image/png,application/pdf" file={card} onPick={setCard} />
                            </div>
                        </Section>

                        {msg && (
                            <div className="ap-err" role="alert">
                                <Ico d={ICON.alert} /> {msg}
                            </div>
                        )}
                        <div>
                            <button disabled={busy} className="ap-btn">
                                {busy ? "Submitting…" : "Submit application"}
                            </button>
                        </div>
                    </form>
                )}

                <p className="ap-foot">
                    Already have a portal login? <Link href="/login">Sign in</Link>
                </p>
            </main>
        </div>
    );
}