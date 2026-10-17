"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { createUser } from "@/lib/create-user";
import { Button, Card, PageHeader, Table, Td, inputCls } from "@/components/ui";

interface Row {
    id: string;
    employeeNo: string;
    name: string;
    qualification: string;
    email: string;
}

const one = (x: any) => (Array.isArray(x) ? x[0] : x);
const empty = { fullName: "", email: "", password: "", employeeNo: "", qualification: "", phone: "" };

// Plain fetch function: returns data, sets no state.
async function fetchTeachers(): Promise<{ rows: Row[]; error: string }> {
    const { data, error } = await supabase
        .from("teachers")
        .select("id, employee_no, qualification, profiles(full_name, email)")
        .order("employee_no");
    const rows = ((data ?? []) as any[]).map((t) => ({
        id: t.id,
        employeeNo: t.employee_no,
        name: one(t.profiles)?.full_name ?? "",
        qualification: t.qualification ?? "",
        email: one(t.profiles)?.email ?? "",
    }));
    return { rows, error: error?.message ?? "" };
}

export default function TeachersPage() {
    const [rows, setRows] = useState<Row[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [adding, setAdding] = useState(false);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState(empty);
    const [done, setDone] = useState("");

    useEffect(() => {
        fetchTeachers().then((r) => {
            setRows(r.rows);
            setError(r.error);
            setLoading(false);
        });
    }, []);

    const set = (k: keyof typeof empty, v: string) => setForm({ ...form, [k]: v });

    const add = async (e: { preventDefault: () => void }) => {
        e.preventDefault();
        setError("");
        setDone("");
        setSaving(true);
        const err = await createUser({ role: "teacher", ...form });
        setSaving(false);
        if (err) return setError(err);
        setDone(`${form.fullName} added. Login: ${form.email}`);
        setForm(empty);
        setAdding(false);
        const r = await fetchTeachers();
        setRows(r.rows);
        setError(r.error);
    };

    return (
        <>
            <PageHeader
                title="Teachers"
                subtitle={`${rows.length} staff members`}
                action={<Button onClick={() => setAdding(!adding)}>{adding ? "Cancel" : "Add teacher"}</Button>}
            />

            {adding && (
                <Card title="New teacher" className="mb-6">
                    <form onSubmit={add} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        <input className={inputCls} placeholder="Full name" required value={form.fullName} onChange={(e) => set("fullName", e.target.value)} />
                        <input className={inputCls} type="email" placeholder="Login email" required value={form.email} onChange={(e) => set("email", e.target.value)} />
                        <input className={inputCls} type="text" placeholder="Password (min 8)" required minLength={8} value={form.password} onChange={(e) => set("password", e.target.value)} />
                        <input className={inputCls} placeholder="Employee no, e.g. EMP-005" required value={form.employeeNo} onChange={(e) => set("employeeNo", e.target.value)} />
                        <input className={inputCls} placeholder="Qualification" value={form.qualification} onChange={(e) => set("qualification", e.target.value)} />
                        <input className={inputCls} placeholder="Phone" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
                        <div className="sm:col-span-2 lg:col-span-3">
                            <Button type="submit">{saving ? "Saving…" : "Save teacher"}</Button>
                        </div>
                    </form>
                </Card>
            )}

            {done && <p className="mb-4 text-sm text-emerald-600">{done}</p>}
            {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

            <Card>
                <Table head={["Employee no", "Name", "Qualification", "Email"]}>
                    {rows.map((t) => (
                        <tr key={t.id} className="hover:bg-slate-50">
                            <Td>{t.employeeNo}</Td>
                            <Td className="font-medium text-slate-900">{t.name}</Td>
                            <Td>{t.qualification}</Td>
                            <Td>{t.email}</Td>
                        </tr>
                    ))}
                </Table>
                {loading && <p className="py-6 text-center text-sm text-slate-400">Loading…</p>}
                {!loading && rows.length === 0 && <p className="py-6 text-center text-sm text-slate-400">No teachers found.</p>}
            </Card>
        </>
    );
}