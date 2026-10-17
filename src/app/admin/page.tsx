"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Badge, Card, PageHeader, StatCard, Table, Td } from "@/components/ui";
import { rs } from "@/lib/mock-data";

interface SectionRow {
    id: string;
    className: string;
    section: string;
    kind: string;
    students: number;
}
interface Ann {
    id: string;
    title: string;
    body: string;
    date: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const one = (x: any) => (Array.isArray(x) ? x[0] : x);

export default function AdminDashboard() {
    const [students, setStudents] = useState(0);
    const [teachers, setTeachers] = useState(0);
    const [collected, setCollected] = useState(0);
    const [pending, setPending] = useState(0);
    const [sections, setSections] = useState<SectionRow[]>([]);
    const [anns, setAnns] = useState<Ann[]>([]);
    const [error, setError] = useState("");

    useEffect(() => {
        Promise.all([
            supabase.from("students").select("*", { count: "exact", head: true }),
            supabase.from("teachers").select("*", { count: "exact", head: true }),
            supabase.from("fee_vouchers").select("total_amount, discount"),
            supabase.from("payments").select("amount"),
            supabase.from("sections").select("id, name, classes(name, kind), enrollments(count)"),
            supabase.from("announcements").select("id, title, body, created_at").order("created_at", { ascending: false }).limit(3),
        ]).then(([st, te, vo, pa, se, an]) => {
            const failed = [st, te, vo, pa, se, an].find((r) => r.error);
            if (failed?.error) setError(failed.error.message);

            setStudents(st.count ?? 0);
            setTeachers(te.count ?? 0);

            const billed = (vo.data ?? []).reduce((s, v) => s + Number(v.total_amount) - Number(v.discount ?? 0), 0);
            const paid = (pa.data ?? []).reduce((s, p) => s + Number(p.amount), 0);
            setCollected(paid);
            setPending(Math.max(billed - paid, 0));

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            setSections(((se.data ?? []) as any[]).map((s) => ({
                id: s.id,
                className: one(s.classes)?.name ?? "",
                section: s.name,
                kind: one(s.classes)?.kind ?? "school",
                students: one(s.enrollments)?.count ?? 0,
            })));
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            setAnns(((an.data ?? []) as any[]).map((a) => ({
                id: a.id,
                title: a.title,
                body: a.body,
                date: String(a.created_at).slice(0, 10),
            })));
        });
    }, []);

    return (
        <>
            <PageHeader title="Admin Dashboard" subtitle="Overview of the institution" />
            {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard label="Total students" value={students} />
                <StatCard label="Teachers" value={teachers} />
                <StatCard label="Fees collected" value={rs(collected)} hint="All time" />
                <StatCard label="Fees pending" value={rs(pending)} hint="Billed minus collected" />
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-2">
                <Card title="Classes & sections">
                    <Table head={["Class", "Section", "Type", "Strength"]}>
                        {sections.map((c) => (
                            <tr key={c.id}>
                                <Td>{c.className}</Td>
                                <Td>{c.section}</Td>
                                <Td>
                                    <Badge tone={c.kind === "school" ? "blue" : "amber"}>{c.kind}</Badge>
                                </Td>
                                <Td>{c.students}</Td>
                            </tr>
                        ))}
                    </Table>
                    {sections.length === 0 && <p className="py-4 text-sm text-slate-400">No sections yet.</p>}
                </Card>
                <Card title="Latest announcements">
                    {anns.length === 0 && <p className="text-sm text-slate-400">No announcements yet.</p>}
                    <ul className="space-y-4">
                        {anns.map((a) => (
                            <li key={a.id}>
                                <p className="text-sm font-medium text-slate-900">{a.title}</p>
                                <p className="text-sm text-slate-500">{a.body}</p>
                                <p className="mt-1 text-xs text-slate-400">{a.date}</p>
                            </li>
                        ))}
                    </ul>
                </Card>
            </div>
        </>
    );
}