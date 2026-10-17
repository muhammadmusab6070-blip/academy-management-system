"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Card, PageHeader, Table, Td } from "@/components/ui";

interface Row {
    id: string;
    employeeNo: string;
    name: string;
    qualification: string;
    email: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const one = (x: any) => (Array.isArray(x) ? x[0] : x);

export default function TeachersPage() {
    const [rows, setRows] = useState<Row[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        supabase
            .from("teachers")
            .select("id, employee_no, qualification, profiles(full_name, email)")
            .order("employee_no")
            .then(({ data, error }) => {
                if (error) setError(error.message);
                else {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    setRows((data as any[]).map((t) => ({
                        id: t.id,
                        employeeNo: t.employee_no,
                        name: one(t.profiles)?.full_name ?? "",
                        qualification: t.qualification ?? "",
                        email: one(t.profiles)?.email ?? "",
                    })));
                }
                setLoading(false);
            });
    }, []);

    return (
        <>
            <PageHeader title="Teachers" subtitle={`${rows.length} staff members`} />
            <Card>
                {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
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
                {!loading && rows.length === 0 && !error && (
                    <p className="py-6 text-center text-sm text-slate-400">No teachers found.</p>
                )}
            </Card>
        </>
    );
}