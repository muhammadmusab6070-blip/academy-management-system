"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Badge, Card, PageHeader, SearchInput, Table, Td } from "@/components/ui";

interface Row {
  id: string;
  rollNo: string;
  name: string;
  className: string;
  section: string;
  guardian: string;
  phone: string;
}

// PostgREST returns a nested row as an object or a one-item array; handle both.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const one = (x: any) => (Array.isArray(x) ? x[0] : x);

export default function StudentsPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    supabase
        .from("students")
        .select(
            "id, roll_no, guardian_name, guardian_phone, profiles(full_name), enrollments(sections(name, classes(name)))",
        )
        .order("roll_no")
        .then(({ data, error }) => {
          if (error) setError(error.message);
          else {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            setRows((data as any[]).map((s) => {
              const sec = one(one(s.enrollments)?.sections);
              return {
                id: s.id,
                rollNo: s.roll_no,
                name: one(s.profiles)?.full_name ?? "",
                className: one(sec?.classes)?.name ?? "-",
                section: sec?.name ?? "-",
                guardian: s.guardian_name ?? "",
                phone: s.guardian_phone ?? "",
              };
            }));
          }
          setLoading(false);
        });
  }, []);

  const filtered = rows.filter((s) => `${s.name} ${s.rollNo} ${s.className}`.toLowerCase().includes(q.toLowerCase()));

  return (
      <>
        <PageHeader title="Students" subtitle={`${rows.length} enrolled`} />
        <Card>
          <div className="mb-4">
            <SearchInput value={q} onChange={setQ} placeholder="Search by name, roll no, class" />
          </div>
          {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
          <Table head={["Roll no", "Name", "Class", "Section", "Guardian", "Phone"]}>
            {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <Td>{s.rollNo}</Td>
                  <Td className="font-medium text-slate-900">{s.name}</Td>
                  <Td>{s.className}</Td>
                  <Td>
                    <Badge>{s.section}</Badge>
                  </Td>
                  <Td>{s.guardian}</Td>
                  <Td>{s.phone}</Td>
                </tr>
            ))}
          </Table>
          {loading && <p className="py-6 text-center text-sm text-slate-400">Loading…</p>}
          {!loading && filtered.length === 0 && !error && (
              <p className="py-6 text-center text-sm text-slate-400">No students found.</p>
          )}
        </Card>
      </>
  );
}