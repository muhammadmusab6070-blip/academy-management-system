"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { PageHeader, Card } from "@/components/ui";

const SCHOOL = "Hameed Foundation School & Academy";
const one = (x: any) => (Array.isArray(x) ? x[0] : x);
const rs = (n: number) => `Rs ${Number(n).toLocaleString()}`;

async function fetchClasses() {
    const { data } = await supabase.from("classes").select("id, name").order("name");
    return (data ?? []) as { id: string; name: string }[];
}

async function fetchStructure(classId: string) {
    const { data } = await supabase
        .from("fee_structures")
        .select("id, title, amount, recurring")
        .eq("class_id", classId)
        .order("title");
    return (data ?? []).map((r: any) => ({ id: r.id as string, title: r.title as string, amount: Number(r.amount), recurring: !!r.recurring }));
}

async function fetchClassStudents(classId: string) {
    const { data } = await supabase
        .from("enrollments")
        .select("student_id, students(roll_no, profiles(full_name)), sections!inner(class_id, name)")
        .eq("sections.class_id", classId);
    return (data ?? []).map((e: any) => {
        const s = one(e.students);
        return {
            studentId: e.student_id as string,
            roll: (s?.roll_no ?? "") as string,
            name: (one(s?.profiles)?.full_name ?? "") as string,
            section: (one(e.sections)?.name ?? "") as string,
        };
    });
}

async function fetchVouchers(studentIds: string[], month: string) {
    if (studentIds.length === 0) return [];
    const { data } = await supabase
        .from("fee_vouchers")
        .select("id, student_id, voucher_no, total_amount, discount, due_date, status")
        .in("student_id", studentIds)
        .eq("month", `${month}-01`)
        .order("voucher_no");
    return data ?? [];
}

export default function FeeSetup() {
    const [classes, setClasses] = useState<{ id: string; name: string }[]>([]);
    const [classId, setClassId] = useState("");
    const [structure, setStructure] = useState<any[]>([]);
    const [students, setStudents] = useState<any[]>([]);
    const [vouchers, setVouchers] = useState<any[]>([]);
    const [title, setTitle] = useState("");
    const [amount, setAmount] = useState("");
    const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
    const [due, setDue] = useState("");
    const [msg, setMsg] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        fetchClasses().then(setClasses);
    }, []);

    async function reload(cid: string, m: string) {
        if (!cid) {
            setStructure([]);
            setStudents([]);
            setVouchers([]);
            return;
        }
        const [st, stu] = await Promise.all([fetchStructure(cid), fetchClassStudents(cid)]);
        const v = await fetchVouchers(stu.map((s) => s.studentId), m);
        setStructure(st);
        setStudents(stu);
        setVouchers(v);
    }

    function pickClass(id: string) {
        setClassId(id);
        setMsg("");
        void reload(id, month);
    }

    function pickMonth(m: string) {
        setMonth(m);
        setMsg("");
        void reload(classId, m);
    }

    const addHead = async (e: { preventDefault: () => void }) => {
        e.preventDefault();
        setMsg("");
        if (!title.trim() || Number(amount) <= 0) return setMsg("Enter a fee title and amount.");
        const { error } = await supabase.from("fee_structures").insert({ class_id: classId, title: title.trim(), amount: Number(amount), recurring: true });
        if (error) return setMsg(error.message);
        setTitle("");
        setAmount("");
        void reload(classId, month);
    };

    const removeHead = async (id: string) => {
        if (!confirm("Remove this fee head? Existing vouchers are not changed.")) return;
        const { error } = await supabase.from("fee_structures").delete().eq("id", id);
        if (error) return setMsg(error.message);
        void reload(classId, month);
    };

    const total = structure.filter((s) => s.recurring).reduce((sum, s) => sum + s.amount, 0);

    const generate = async () => {
        setMsg("");
        if (!classId) return setMsg("Select a class.");
        if (total <= 0) return setMsg("Add at least one fee head first.");
        if (!due) return setMsg("Choose a due date.");
        if (students.length === 0) return setMsg("No students enrolled in this class.");
        const have = new Set(vouchers.map((v: any) => v.student_id));
        const fresh = students.filter((s) => !have.has(s.studentId));
        if (fresh.length === 0) return setMsg("All students already have a voucher for this month.");
        const ym = month.replace("-", "");
        const rows = fresh.map((s) => ({
            student_id: s.studentId,
            voucher_no: `FV-${ym}-${s.roll.replace(/[^A-Za-z0-9]/g, "")}`,
            month: `${month}-01`,
            total_amount: total,
            discount: 0,
            due_date: due,
            status: "unpaid",
        }));
        setBusy(true);
        const { error } = await supabase.from("fee_vouchers").insert(rows);
        setBusy(false);
        if (error) return setMsg(error.message);
        setMsg(`${rows.length} voucher(s) created.`);
        void reload(classId, month);
    };

    const deleteUnpaid = async () => {
        const ids = vouchers.filter((v: any) => v.status === "unpaid").map((v: any) => v.id);
        if (ids.length === 0) return setMsg("No unpaid vouchers to delete.");
        if (!confirm(`Delete ${ids.length} unpaid voucher(s) for this month? Paid ones are kept.`)) return;
        const { error } = await supabase.from("fee_vouchers").delete().in("id", ids);
        if (error) return setMsg(error.message);
        setMsg(`${ids.length} voucher(s) deleted.`);
        void reload(classId, month);
    };

    const input = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-200";
    const byStudent = new Map(students.map((s) => [s.studentId, s]));
    const className = classes.find((c) => c.id === classId)?.name ?? "";
    const monthLabel = new Date(`${month}-01`).toLocaleDateString(undefined, { month: "long", year: "numeric" });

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
                <PageHeader title="Fee Setup & Vouchers" subtitle="Set class fees, generate monthly vouchers, print them" />

                <Card className="mb-6">
                    <div className="grid gap-3 md:grid-cols-3">
                        <div>
                            <label className="mb-1 block text-sm font-medium">Class</label>
                            <select className={input} value={classId} onChange={(e) => pickClass(e.target.value)}>
                                <option value="">Select class…</option>
                                {classes.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="mb-1 block text-sm font-medium">Month</label>
                            <input type="month" className={input} value={month} onChange={(e) => pickMonth(e.target.value)} />
                        </div>
                        <div>
                            <label className="mb-1 block text-sm font-medium">Due date</label>
                            <input type="date" className={input} value={due} onChange={(e) => setDue(e.target.value)} />
                        </div>
                    </div>
                    {msg && <p className="mt-3 text-sm text-slate-700">{msg}</p>}
                </Card>

                {classId && (
                    <div className="grid gap-4 lg:grid-cols-2">
                        <Card title={`Fee structure — ${className}`}>
                            {structure.length === 0 ? (
                                <p className="mb-3 text-sm text-slate-400">No fee heads yet.</p>
                            ) : (
                                <ul className="mb-3 space-y-2">
                                    {structure.map((s) => (
                                        <li key={s.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm">
                                            <span>{s.title}</span>
                                            <span className="flex items-center gap-3">
                        <strong>{rs(s.amount)}</strong>
                        <button onClick={() => removeHead(s.id)} className="text-xs text-red-600 hover:underline">
                          Remove
                        </button>
                      </span>
                                        </li>
                                    ))}
                                    <li className="flex justify-between px-3 text-sm font-semibold">
                                        <span>Monthly total</span>
                                        <span>{rs(total)}</span>
                                    </li>
                                </ul>
                            )}
                            <form onSubmit={addHead} className="grid gap-2 md:grid-cols-3">
                                <input className={`${input} md:col-span-1`} placeholder="Monthly Tuition" value={title} onChange={(e) => setTitle(e.target.value)} />
                                <input type="number" min={0} className={input} placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} />
                                <button className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">Add</button>
                            </form>
                        </Card>

                        <Card title={`Vouchers — ${monthLabel}`}>
                            <p className="mb-3 text-sm text-slate-600">
                                {students.length} student(s) enrolled · {vouchers.length} voucher(s) exist for this month.
                            </p>
                            <div className="flex flex-wrap gap-2">
                                <button disabled={busy} onClick={generate} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50">
                                    {busy ? "Working…" : "Generate vouchers"}
                                </button>
                                <button disabled={vouchers.length === 0} onClick={() => window.print()} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
                                    Print / Save as PDF
                                </button>
                                <button disabled={vouchers.length === 0} onClick={deleteUnpaid} className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50">
                                    Delete unpaid
                                </button>
                            </div>
                            <p className="mt-3 text-xs text-slate-500">
                                Students who already have a voucher for this month are skipped, so it is safe to click again after new admissions.
                            </p>
                        </Card>
                    </div>
                )}
            </div>

            {vouchers.length > 0 && (
                <div className="mt-6">
                    {vouchers.map((v: any, i: number) => {
                        const s = byStudent.get(v.student_id);
                        const payable = Number(v.total_amount) - Number(v.discount);
                        return (
                            <div
                                key={v.id}
                                className={`mx-auto mb-4 max-w-2xl rounded-lg border-2 border-dashed border-slate-500 bg-white p-5 text-sm ${(i + 1) % 3 === 0 ? "page-break" : ""}`}
                                style={{ breakInside: "avoid" }}
                            >
                                <div className="flex items-start justify-between border-b border-slate-300 pb-2">
                                    <div>
                                        <p className="font-bold uppercase">{SCHOOL}</p>
                                        <p className="text-xs">Fee Voucher — {monthLabel}</p>
                                    </div>
                                    <p className="text-right text-xs">
                                        Voucher #<br />
                                        <strong>{v.voucher_no}</strong>
                                    </p>
                                </div>
                                <div className="my-3 grid grid-cols-2 gap-y-1">
                                    <p><span className="font-semibold">Student:</span> {s?.name}</p>
                                    <p><span className="font-semibold">Roll No:</span> {s?.roll}</p>
                                    <p><span className="font-semibold">Class:</span> {className}-{s?.section}</p>
                                    <p><span className="font-semibold">Due date:</span> {v.due_date}</p>
                                </div>
                                <div className="flex justify-between border-t border-slate-300 pt-2">
                                    <span>Total fee</span>
                                    <span>{rs(v.total_amount)}</span>
                                </div>
                                {Number(v.discount) > 0 && (
                                    <div className="flex justify-between">
                                        <span>Discount</span>
                                        <span>- {rs(v.discount)}</span>
                                    </div>
                                )}
                                <div className="flex justify-between text-base font-bold">
                                    <span>Payable</span>
                                    <span>{rs(payable)}</span>
                                </div>
                                <p className="mt-1 text-xs capitalize">Status: {v.status}</p>
                                <div className="mt-6 flex justify-between text-xs">
                                    <span className="border-t border-slate-700 px-6 pt-1">Accountant</span>
                                    <span className="border-t border-slate-700 px-6 pt-1">Bank / Office stamp</span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </>
    );
}