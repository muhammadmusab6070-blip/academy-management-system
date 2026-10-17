"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { getMe } from "@/lib/student";
import { Badge, Card, PageHeader, StatCard, Table, Td } from "@/components/ui";
import { rs } from "@/lib/mock-data";

type Status = "unpaid" | "partial" | "paid" | "waived";
interface Row {
    id: string;
    voucherNo: string;
    month: string;
    net: number;
    due: string;
    status: Status;
}
const tone = (s: Status) => (s === "paid" ? "green" : s === "partial" ? "amber" : s === "waived" ? "slate" : "red");

export default function StudentFees() {
    const [rows, setRows] = useState<Row[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        getMe().then(async (me) => {
            if (!me) return setLoading(false);
            const { data, error } = await supabase
                .from("fee_vouchers")
                .select("id, voucher_no, month, total_amount, discount, due_date, status")
                .eq("student_id", me.studentId)
                .order("month", { ascending: false });
            if (error) setError(error.message);
            else
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                setRows((data as any[]).map((v) => ({
                    id: v.id,
                    voucherNo: v.voucher_no,
                    month: new Date(v.month).toLocaleDateString("en-GB", { month: "long", year: "numeric" }),
                    net: Number(v.total_amount) - Number(v.discount ?? 0),
                    due: v.due_date,
                    status: v.status,
                })));
            setLoading(false);
        });
    }, []);

    const due = rows.filter((v) => v.status === "unpaid" || v.status === "partial").reduce((s, v) => s + v.net, 0);

    return (
        <>
            <PageHeader title="Fees" subtitle="Your fee vouchers" />
            <div className="mb-6 grid gap-4 sm:grid-cols-2">
                <StatCard label="Outstanding" value={rs(due)} />
                <StatCard label="Vouchers" value={rows.length} />
            </div>
            <Card>
                {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
                <Table head={["Voucher", "Month", "Amount", "Due date", "Status"]}>
                    {rows.map((v) => (
                        <tr key={v.id}>
                            <Td>{v.voucherNo}</Td>
                            <Td>{v.month}</Td>
                            <Td>{rs(v.net)}</Td>
                            <Td>{v.due}</Td>
                            <Td>
                                <Badge tone={tone(v.status)}>{v.status}</Badge>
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