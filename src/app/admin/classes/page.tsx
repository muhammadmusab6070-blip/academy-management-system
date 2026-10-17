"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Badge, Card, PageHeader, Table, Td } from "@/components/ui";

interface Row {
    id: string;
    className: string;
    section: string;
    kind: string;
    classTeacher: string;
    students: number;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const one = (x: any) => (Array.isArray(x) ? x[0] : x);

export default function ClassesPage() {
    const [rows, setRows] = useState<Row[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        supabase
            .from("sections")
            .select("id, name, classes(name, kind), teachers(profiles(full_name)), enrollments(count)")
            .then(({ data, error }) => {
                if (error) setError(error.message);
                else {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    setRows((data as any[]).map((s) => ({
                        id: s.id,
                        className: one(s.classes)?.name ?? "",
                        section: s.name,
                        kind: one(s.classes)?.kind ?? "school",
                        classTeacher: one(one(s.teachers)?.profiles)?.full_name ?? "-",
                        students: one(s.enrollments)?.count ?? 0,
                    })));
                }
                setLoading(false);
            });
    }, []);

    return (
        <>
            <PageHeader title="Classes & Sections" subtitle="School classes and academy batches" />
            <Card>
                {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
                <Table head={["Class / program", "Section / batch", "Type", "Class teacher", "Students"]}>
                    {rows.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50">
                            <Td className="font-medium text-slate-900">{c.className}</Td>
                            <Td>{c.section}</Td>
                            <Td>
                                <Badge tone={c.kind === "school" ? "blue" : "amber"}>{c.kind}</Badge>
                            </Td>
                            <Td>{c.classTeacher}</Td>
                            <Td>{c.students}</Td>
                        </tr>
                    ))}
                </Table>
                {loading && <p className="py-6 text-center text-sm text-slate-400">Loading…</p>}
                {!loading && rows.length === 0 && !error && (
                    <p className="py-6 text-center text-sm text-slate-400">No sections yet.</p>
                )}
            </Card>
        </>
    );
}