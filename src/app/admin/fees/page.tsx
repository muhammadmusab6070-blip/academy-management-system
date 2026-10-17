"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Badge, Card, PageHeader, StatCard, Table, Td } from "@/components/ui";
import { rs } from "@/lib/mock-data";

type Status = "unpaid" | "partial" | "paid" | "waived";

interface Row {
    id: string;
    voucherNo: string;
    student: string;
    month: string;
    net: number;
    paid: number;
    due: string;
    status: Status;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const one = (x: any) => (Array.isArray(x) ? x[0] : x);
const tone = (s: Status) => (s === "paid" ? "green" : s === "partial" ? "amber" : s === "waived" ? "slate" : "red");

export default function FeesPage() {
    const [rows, setRows] = useState<Row[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const load = useCallback(async () => {
        const { data, error } = await supabase
            .from("fee_vouchers")
            .select(
                "id, voucher_no, month, total_amount, discount, due_date, status, students(roll_no, profiles(full_name)), payments(amount)",
            )
            .order("month", { ascending: false });
        if (error) setError(error.message);
        else {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            setRows((data as any[]).map((v) => ({
                id: v.id,
                voucherNo: v.voucher_no,
                student: one(one(v.students)?.profiles)?.full_name ?? "",
                month: new Date(v.month).toLocaleDateString("en-GB", { month: "long", year: "numeric" }),
                net: Number(v.total_amount) - Number(v.discount ?? 0),
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                paid: ((v.payments ?? []) as any[]).reduce((s, p) => s + Number(p.amount), 0),
                due: v.due_date,
                status: v.status,
            })));
        }
        setLoading(false);
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const markPaid = async (r: Row) => {
        setError("");
        const {
            data: { user },
        } = await supabase.auth.getUser();
        const { error: e1 } = await supabase
            .from("payments")
            .insert({ voucher_id: r.id, amount: r.net - r.paid, method: "cash", received_by: user?.id });
        if (e1) return setError(e1.message);
        const { error: e2 } = await supabase.from("fee_vouchers").update({ status: "paid" }).eq("id", r.id);
        if (e2) return setError(e2.message);
        load();
    };

    const billed = rows.reduce((s, r) => s + r.net, 0);
    const collected = rows.reduce((s, r) => s + r.paid, 0);

    return (
        <>
            <PageHeader title="Fee Management" subtitle="Vouchers and payments" />
            <div className="mb-6 grid gap-4 sm:grid-cols-3">
                <StatCard label="Total billed" value={rs(billed)} />
                <StatCard label="Collected" value={rs(collected)} />
                <StatCard label="Outstanding" value={rs(billed - collected)} />
            </div>
            <Card>
                {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
                <Table head={["Voucher", "Student", "Month", "Amount", "Due", "Status", ""]}>
                    {rows.map((v) => (
                        <tr key={v.id} className="hover:bg-slate-50">
                            <Td>{v.voucherNo}</Td>
                            <Td className="font-medium text-slate-900">{v.student}</Td>
                            <Td>{v.month}</Td>
                            <Td>{rs(v.net)}</Td>
                            <Td>{v.due}</Td>
                            <Td>
                                <Badge tone={tone(v.status)}>{v.status}</Badge>
                            </Td>
                            <Td>
                                {v.status !== "paid" && v.status !== "waived" && (
                                    <button onClick={() => markPaid(v)} className="text-xs font-medium text-indigo-600 hover:underline">
                                        Mark paid
                                    </button>
                                )}
                            </Td>
                        </tr>
                    ))}
                </Table>
                {loading && <p className="py-6 text-center text-sm text-slate-400">Loading…</p>}
                {!loading && rows.length === 0 && !error && (
                    <p className="py-6 text-center text-sm text-slate-400">No vouchers yet.</p>
                )}
            </Card>
        </>
    );
}