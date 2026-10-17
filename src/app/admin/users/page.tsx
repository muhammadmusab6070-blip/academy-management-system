"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { PageHeader, Card } from "@/components/ui";

const one = (x: any) => (Array.isArray(x) ? x[0] : x);

async function fetchStudents() {
    const { data } = await supabase
        .from("students")
        .select("id, roll_no, guardian_name, guardian_phone, address, profiles(id, full_name, email, phone, is_active)");
    return (data ?? []).map((r: any) => {
        const p = one(r.profiles);
        return {
            key: r.id as string,
            kind: "student" as const,
            rowId: r.id as string,
            userId: p?.id as string,
            name: (p?.full_name ?? "") as string,
            email: (p?.email ?? "") as string,
            phone: (p?.phone ?? "") as string,
            active: p?.is_active !== false,
            code: (r.roll_no ?? "") as string,
            guardian_name: (r.guardian_name ?? "") as string,
            guardian_phone: (r.guardian_phone ?? "") as string,
            address: (r.address ?? "") as string,
            qualification: "",
        };
    });
}

async function fetchTeachers() {
    const { data } = await supabase
        .from("teachers")
        .select("id, employee_no, qualification, profiles(id, full_name, email, phone, is_active)");
    return (data ?? []).map((r: any) => {
        const p = one(r.profiles);
        return {
            key: r.id as string,
            kind: "teacher" as const,
            rowId: r.id as string,
            userId: p?.id as string,
            name: (p?.full_name ?? "") as string,
            email: (p?.email ?? "") as string,
            phone: (p?.phone ?? "") as string,
            active: p?.is_active !== false,
            code: (r.employee_no ?? "") as string,
            guardian_name: "",
            guardian_phone: "",
            address: "",
            qualification: (r.qualification ?? "") as string,
        };
    });
}

export default function ManageUsers() {
    const [tab, setTab] = useState<"student" | "teacher">("student");
    const [students, setStudents] = useState<any[]>([]);
    const [teachers, setTeachers] = useState<any[]>([]);
    const [q, setQ] = useState("");
    const [edit, setEdit] = useState<any>(null);
    const [msg, setMsg] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        fetchStudents().then(setStudents);
        fetchTeachers().then(setTeachers);
    }, []);

    function reload() {
        fetchStudents().then(setStudents);
        fetchTeachers().then(setTeachers);
    }

    const rows = (tab === "student" ? students : teachers)
        .filter((r) => `${r.name} ${r.email} ${r.code}`.toLowerCase().includes(q.toLowerCase()))
        .sort((a, b) => a.name.localeCompare(b.name));

    async function call(action: string, userId: string) {
        setBusy(true);
        const { data } = await supabase.auth.getSession();
        const res = await fetch("/api/admin/manage-user", {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
            body: JSON.stringify({ action, userId }),
        });
        const body = await res.json().catch(() => ({}));
        setBusy(false);
        if (!res.ok) return setMsg(body.error ?? "Failed");
        setMsg(action === "delete" ? "User deleted." : action === "deactivate" ? "Login disabled." : "Login enabled.");
        reload();
    }

    const toggle = (r: any) => {
        if (r.active && !confirm(`Disable login for ${r.name}? Their records are kept.`)) return;
        void call(r.active ? "deactivate" : "activate", r.userId);
    };

    const remove = (r: any) => {
        const typed = prompt(
            `This permanently deletes ${r.name} and ALL their attendance, marks and fee records.\nPrefer "Deactivate" instead.\n\nType DELETE to confirm:`,
        );
        if (typed !== "DELETE") return;
        void call("delete", r.userId);
    };

    const save = async (e: { preventDefault: () => void }) => {
        e.preventDefault();
        if (!edit) return;
        setMsg("");
        setBusy(true);
        const p = await supabase.from("profiles").update({ full_name: edit.name.trim(), phone: edit.phone.trim() || null }).eq("id", edit.userId);
        if (p.error) {
            setBusy(false);
            return setMsg(p.error.message);
        }
        const r =
            edit.kind === "student"
                ? await supabase
                    .from("students")
                    .update({
                        roll_no: edit.code.trim(),
                        guardian_name: edit.guardian_name.trim() || null,
                        guardian_phone: edit.guardian_phone.trim() || null,
                        address: edit.address.trim() || null,
                    })
                    .eq("id", edit.rowId)
                : await supabase
                    .from("teachers")
                    .update({ employee_no: edit.code.trim(), qualification: edit.qualification.trim() || null })
                    .eq("id", edit.rowId);
        setBusy(false);
        if (r.error) return setMsg(r.error.code === "23505" ? "That roll/employee number is already used." : r.error.message);
        setEdit(null);
        setMsg("Saved.");
        reload();
    };

    const set = (k: string, v: string) => setEdit((p: any) => ({ ...p, [k]: v }));
    const input = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-200";

    return (
        <>
            <PageHeader title="Manage Users" subtitle="Edit details, disable logins, or delete students and teachers" />

            <div className="mb-4 flex flex-wrap items-center gap-2">
                {(["student", "teacher"] as const).map((t) => (
                    <button
                        key={t}
                        onClick={() => {
                            setTab(t);
                            setEdit(null);
                            setMsg("");
                        }}
                        className={`rounded-lg px-4 py-2 text-sm font-medium ${tab === t ? "bg-indigo-600 text-white" : "border border-slate-300 bg-white"}`}
                    >
                        {t === "student" ? `Students (${students.length})` : `Teachers (${teachers.length})`}
                    </button>
                ))}
                <input className={`${input} max-w-xs`} placeholder="Search name, email or roll no…" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            {msg && <p className="mb-3 text-sm text-slate-700">{msg}</p>}

            {edit && (
                <Card title={`Edit ${edit.kind}`} className="mb-4">
                    <form onSubmit={save} className="grid gap-3 md:grid-cols-2">
                        <div>
                            <label className="mb-1 block text-sm font-medium">Full name</label>
                            <input className={input} required value={edit.name} onChange={(e) => set("name", e.target.value)} />
                        </div>
                        <div>
                            <label className="mb-1 block text-sm font-medium">Phone</label>
                            <input className={input} value={edit.phone} onChange={(e) => set("phone", e.target.value)} />
                        </div>
                        <div>
                            <label className="mb-1 block text-sm font-medium">{edit.kind === "student" ? "Roll number" : "Employee number"}</label>
                            <input className={input} required value={edit.code} onChange={(e) => set("code", e.target.value)} />
                        </div>
                        {edit.kind === "student" ? (
                            <>
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Guardian name</label>
                                    <input className={input} value={edit.guardian_name} onChange={(e) => set("guardian_name", e.target.value)} />
                                </div>
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Guardian phone</label>
                                    <input className={input} value={edit.guardian_phone} onChange={(e) => set("guardian_phone", e.target.value)} />
                                </div>
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Address</label>
                                    <input className={input} value={edit.address} onChange={(e) => set("address", e.target.value)} />
                                </div>
                            </>
                        ) : (
                            <div>
                                <label className="mb-1 block text-sm font-medium">Qualification</label>
                                <input className={input} value={edit.qualification} onChange={(e) => set("qualification", e.target.value)} />
                            </div>
                        )}
                        <div className="flex gap-2 md:col-span-2">
                            <button disabled={busy} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
                                {busy ? "Saving…" : "Save"}
                            </button>
                            <button type="button" onClick={() => setEdit(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm">
                                Cancel
                            </button>
                        </div>
                        <p className="text-xs text-slate-500 md:col-span-2">Email cannot be changed here. Use Reset Password to change a password.</p>
                    </form>
                </Card>
            )}

            <Card>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead>
                        <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                            <th className="py-2 pr-3">Name</th>
                            <th className="py-2 pr-3">{tab === "student" ? "Roll no" : "Employee no"}</th>
                            <th className="py-2 pr-3">Email</th>
                            <th className="py-2 pr-3">Login</th>
                            <th className="py-2">Actions</th>
                        </tr>
                        </thead>
                        <tbody>
                        {rows.length === 0 && (
                            <tr>
                                <td colSpan={5} className="py-4 text-slate-400">
                                    No results
                                </td>
                            </tr>
                        )}
                        {rows.map((r) => (
                            <tr key={r.key} className="border-b border-slate-100">
                                <td className="py-2 pr-3 font-medium">{r.name}</td>
                                <td className="py-2 pr-3">{r.code}</td>
                                <td className="py-2 pr-3">{r.email}</td>
                                <td className="py-2 pr-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs ${r.active ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                      {r.active ? "Active" : "Disabled"}
                    </span>
                                </td>
                                <td className="space-x-3 py-2">
                                    <button onClick={() => { setEdit(r); setMsg(""); }} className="text-indigo-600 hover:underline">Edit</button>
                                    <button disabled={busy} onClick={() => toggle(r)} className="text-amber-700 hover:underline">
                                        {r.active ? "Deactivate" : "Activate"}
                                    </button>
                                    <button disabled={busy} onClick={() => remove(r)} className="text-red-600 hover:underline">Delete</button>
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            </Card>
        </>
    );
}