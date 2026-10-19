"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Card, PageHeader, StatCard } from "@/components/ui";

const rs = (n: number) => `Rs ${Math.round(n).toLocaleString()}`;

async function count(table: string, filter?: (q: any) => any) {
    let q: any = supabase.from(table).select("id", { count: "exact", head: true });
    if (filter) q = filter(q);
    const { count: c } = await q;
    return c ?? 0;
}

async function fetchDashboard() {
    const now = new Date();
    const today = now.toLocaleDateString("en-CA");
    const first = new Date(now.getFullYear(), now.getMonth(), 1).toLocaleDateString("en-CA");
    const next = new Date(now.getFullYear(), now.getMonth() + 1, 1).toLocaleDateString("en-CA");

    const [students, teachers, pending, pay, open, att, ann, pend] = await Promise.all([
        count("students"),
        count("teachers"),
        count("admission_applications", (q) => q.eq("status", "pending")),
        supabase.from("payments").select("amount").gte("paid_on", first).lt("paid_on", next),
        supabase.from("fee_vouchers").select("id, total_amount, discount").in("status", ["unpaid", "partial"]),
        supabase.from("attendance").select("status").eq("date", today),
        supabase.from("announcements").select("id, title, audience, created_at").order("created_at", { ascending: false }).limit(5),
        supabase
            .from("admission_applications")
            .select("id, student_name, applying_for, created_at")
            .eq("status", "pending")
            .order("created_at", { ascending: false })
            .limit(5),
    ]);

    const collected = (pay.data ?? []).reduce((s: number, p: any) => s + Number(p.amount), 0);

    const openRows = open.data ?? [];
    let outstanding = openRows.reduce((s: number, v: any) => s + Number(v.total_amount) - Number(v.discount), 0);
    if (openRows.length > 0) {
        const { data: paid } = await supabase
            .from("payments")
            .select("amount")
            .in("voucher_id", openRows.map((v: any) => v.id));
        outstanding -= (paid ?? []).reduce((s: number, p: any) => s + Number(p.amount), 0);
    }

    const attRows = att.data ?? [];
    const here = attRows.filter((a: any) => a.status === "present" || a.status === "late").length;
    const attPct = attRows.length > 0 ? (here / attRows.length) * 100 : null;

    return {
        students,
        teachers,
        pending,
        collected,
        outstanding: Math.max(0, outstanding),
        openCount: openRows.length,
        attPct,
        attMarked: attRows.length,
        announcements: ann.data ?? [],
        pendingList: pend.data ?? [],
    };
}

export default function AdminDashboard() {
    const [d, setD] = useState<Awaited<ReturnType<typeof fetchDashboard>> | null>(null);

    useEffect(() => {
        fetchDashboard().then(setD);
    }, []);

    if (!d) return <p className="text-sm text-slate-500">Loading dashboard…</p>;

    const monthName = new Date().toLocaleDateString(undefined, { month: "long" });

    return (
        <>
            <PageHeader title="Dashboard" subtitle="School overview" />

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <StatCard label="Students" value={d.students} />
                <StatCard label="Teachers" value={d.teachers} />
                <Link href="/admin/admissions" className="block">
                    <StatCard label="Pending admissions" value={d.pending} hint={d.pending > 0 ? "Click to review" : "Nothing waiting"} />
                </Link>
                <StatCard label={`Collected in ${monthName}`} value={rs(d.collected)} />
                <StatCard label="Outstanding fees" value={rs(d.outstanding)} hint={`${d.openCount} open voucher(s)`} />
                <StatCard
                    label="Attendance today"
                    value={d.attPct === null ? "—" : `${d.attPct.toFixed(0)}%`}
                    hint={d.attPct === null ? "No attendance marked yet" : `${d.attMarked} records marked`}
                />
            </div>

            <div className="mt-6 grid gap-4 lg:grid-cols-2">
                <Card title="Pending admissions">
                    {d.pendingList.length === 0 ? (
                        <p className="text-sm text-slate-400">None</p>
                    ) : (
                        <ul className="space-y-2">
                            {d.pendingList.map((a: any) => (
                                <li key={a.id} className="flex justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm">
                                    <span className="font-medium">{a.student_name}</span>
                                    <span className="text-slate-500">
                    {a.applying_for} · {new Date(a.created_at).toLocaleDateString()}
                  </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </Card>

                <Card title="Latest announcements">
                    {d.announcements.length === 0 ? (
                        <p className="text-sm text-slate-400">None</p>
                    ) : (
                        <ul className="space-y-2">
                            {d.announcements.map((a: any) => (
                                <li key={a.id} className="flex justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm">
                                    <span className="font-medium">{a.title}</span>
                                    <span className="text-xs capitalize text-slate-500">{a.audience}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </Card>
            </div>
        </>
    );
}