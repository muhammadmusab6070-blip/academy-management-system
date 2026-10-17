"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { getMe } from "@/lib/student";
import { Badge, Card, PageHeader, StatCard, Table, Td } from "@/components/ui";
import { gradeFor } from "@/lib/mock-data";

const one = (x: any) => (Array.isArray(x) ? x[0] : x);

interface Row {
    id: string;
    subject: string;
    assessment: string;
    obtained: number;
    total: number;
}

export default function StudentResults() {
    const [rows, setRows] = useState<Row[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        getMe().then(async (me) => {
            if (!me?.enrollmentId) return setLoading(false);
            const { data, error } = await supabase
                .from("marks")
                .select("id, obtained, assessments(title, total_marks, section_subjects(subjects(name)))")
                .eq("enrollment_id", me.enrollmentId);
            if (error) setError(error.message);
            else
                setRows(
                    ((data ?? []) as any[])
                        .filter((m) => m.obtained !== null)
                        .map((m) => {
                            const a = one(m.assessments);
                            return {
                                id: m.id,
                                subject: one(one(a?.section_subjects)?.subjects)?.name ?? "",
                                assessment: a?.title ?? "",
                                obtained: Number(m.obtained),
                                total: Number(a?.total_marks ?? 0),
                            };
                        }),
                );
            setLoading(false);
        });
    }, []);

    const obt = rows.reduce((s, m) => s + m.obtained, 0);
    const max = rows.reduce((s, m) => s + m.total, 0);
    const pct = max ? (obt / max) * 100 : 0;

    return (
        <>
            <PageHeader title="Results" subtitle="Assessment-wise marks" />
            <div className="mb-6 grid gap-4 sm:grid-cols-3">
                <StatCard label="Total" value={`${obt} / ${max}`} />
                <StatCard label="Percentage" value={`${pct.toFixed(1)}%`} />
                <StatCard label="Grade" value={max ? gradeFor(pct) : "-"} />
            </div>
            <Card>
                {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
                <Table head={["Subject", "Assessment", "Obtained", "Total", "%", "Grade"]}>
                    {rows.map((m) => {
                        const p = m.total ? (m.obtained / m.total) * 100 : 0;
                        return (
                            <tr key={m.id}>
                                <Td className="font-medium text-slate-900">{m.subject}</Td>
                                <Td>{m.assessment}</Td>
                                <Td>{m.obtained}</Td>
                                <Td>{m.total}</Td>
                                <Td>{p.toFixed(0)}%</Td>
                                <Td>
                                    <Badge tone={p >= 70 ? "green" : p >= 50 ? "amber" : "red"}>{gradeFor(p)}</Badge>
                                </Td>
                            </tr>
                        );
                    })}
                </Table>
                {loading && <p className="py-6 text-center text-sm text-slate-400">Loading…</p>}
                {!loading && rows.length === 0 && !error && (
                    <p className="py-6 text-center text-sm text-slate-400">No results published yet.</p>
                )}
            </Card>
        </>
    );
}