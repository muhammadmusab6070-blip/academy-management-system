"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { getMe } from "@/lib/student";
import { Badge, Card, PageHeader, StatCard, Table, Td } from "@/components/ui";
import type { AttendanceStatus } from "@/lib/mock-data";

const one = (x: any) => (Array.isArray(x) ? x[0] : x);
const tone = (s: AttendanceStatus) => (s === "present" ? "green" : s === "absent" ? "red" : s === "late" ? "amber" : "slate");

interface Row {
    id: string;
    date: string;
    subject: string;
    status: AttendanceStatus;
}

export default function StudentAttendance() {
    const [rows, setRows] = useState<Row[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        getMe().then(async (me) => {
            if (!me?.enrollmentId) return setLoading(false);
            const { data, error } = await supabase
                .from("attendance")
                .select("id, date, status, section_subjects(subjects(name))")
                .eq("enrollment_id", me.enrollmentId)
                .order("date", { ascending: false })
                .limit(60);
            if (error) setError(error.message);
            else
                setRows(
                    ((data ?? []) as any[]).map((a) => ({
                        id: a.id,
                        date: a.date,
                        subject: one(one(a.section_subjects)?.subjects)?.name ?? "Daily",
                        status: a.status,
                    })),
                );
            setLoading(false);
        });
    }, []);

    const count = (s: AttendanceStatus) => rows.filter((a) => a.status === s).length;
    const pct = rows.length ? Math.round(((count("present") + count("late")) / rows.length) * 100) : 0;

    return (
        <>
            <PageHeader title="Attendance" subtitle="Your recent attendance" />
            <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                <StatCard label="Attendance" value={`${pct}%`} />
                <StatCard label="Present" value={count("present")} />
                <StatCard label="Absent" value={count("absent")} />
                <StatCard label="Late" value={count("late")} />
                <StatCard label="Leave" value={count("leave")} />
            </div>
            <Card>
                {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
                <Table head={["Date", "Subject", "Status"]}>
                    {rows.map((a) => (
                        <tr key={a.id}>
                            <Td>{a.date}</Td>
                            <Td>{a.subject}</Td>
                            <Td>
                                <Badge tone={tone(a.status)}>{a.status}</Badge>
                            </Td>
                        </tr>
                    ))}
                </Table>
                {loading && <p className="py-6 text-center text-sm text-slate-400">Loading…</p>}
                {!loading && rows.length === 0 && !error && (
                    <p className="py-6 text-center text-sm text-slate-400">No attendance recorded yet.</p>
                )}
            </Card>
        </>
    );
}