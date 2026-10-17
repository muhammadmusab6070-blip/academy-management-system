"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { createUser } from "@/lib/create-user";
import { Badge, Button, Card, PageHeader, SearchInput, Table, Td, inputCls } from "@/components/ui";

interface Row {
  id: string;
  rollNo: string;
  name: string;
  className: string;
  section: string;
  guardian: string;
  phone: string;
}
interface Section {
  id: string;
  label: string;
}

const one = (x: any) => (Array.isArray(x) ? x[0] : x);
const empty = { fullName: "", email: "", password: "", rollNo: "", sectionId: "", gender: "male", guardianName: "", guardianPhone: "" };

// Plain fetch function: returns data, sets no state.
async function fetchStudents(): Promise<{ rows: Row[]; sections: Section[]; error: string }> {
  const [st, sec] = await Promise.all([
    supabase
        .from("students")
        .select("id, roll_no, guardian_name, guardian_phone, profiles(full_name), enrollments(sections(name, classes(name)))")
        .order("roll_no"),
    supabase.from("sections").select("id, name, classes(name)"),
  ]);
  const rows = ((st.data ?? []) as any[]).map((s) => {
    const sc = one(one(s.enrollments)?.sections);
    return {
      id: s.id,
      rollNo: s.roll_no,
      name: one(s.profiles)?.full_name ?? "",
      className: one(sc?.classes)?.name ?? "-",
      section: sc?.name ?? "-",
      guardian: s.guardian_name ?? "",
      phone: s.guardian_phone ?? "",
    };
  });
  const sections = ((sec.data ?? []) as any[]).map((s) => ({
    id: s.id,
    label: `${one(s.classes)?.name ?? ""} - ${s.name}`,
  }));
  return { rows, sections, error: st.error?.message ?? "" };
}

export default function StudentsPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(empty);
  const [done, setDone] = useState("");

  useEffect(() => {
    fetchStudents().then((r) => {
      setRows(r.rows);
      setSections(r.sections);
      setError(r.error);
      setLoading(false);
    });
  }, []);

  const set = (k: keyof typeof empty, v: string) => setForm({ ...form, [k]: v });

  const add = async (e: { preventDefault: () => void }) => {
    e.preventDefault();
    setError("");
    setDone("");
    setSaving(true);
    const err = await createUser({ role: "student", ...form, sectionId: form.sectionId || null });
    setSaving(false);
    if (err) return setError(err);
    setDone(`${form.fullName} added. Login: ${form.email}`);
    setForm(empty);
    setAdding(false);
    const r = await fetchStudents();
    setRows(r.rows);
    setSections(r.sections);
    setError(r.error);
  };

  const filtered = rows.filter((s) => `${s.name} ${s.rollNo} ${s.className}`.toLowerCase().includes(q.toLowerCase()));

  return (
      <>
        <PageHeader
            title="Students"
            subtitle={`${rows.length} enrolled`}
            action={<Button onClick={() => setAdding(!adding)}>{adding ? "Cancel" : "Add student"}</Button>}
        />

        {adding && (
            <Card title="New student" className="mb-6">
              <form onSubmit={add} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <input className={inputCls} placeholder="Full name" required value={form.fullName} onChange={(e) => set("fullName", e.target.value)} />
                <input className={inputCls} type="email" placeholder="Login email" required value={form.email} onChange={(e) => set("email", e.target.value)} />
                <input className={inputCls} type="text" placeholder="Password (min 8)" required minLength={8} value={form.password} onChange={(e) => set("password", e.target.value)} />
                <input className={inputCls} placeholder="Roll no, e.g. 2026-009" required value={form.rollNo} onChange={(e) => set("rollNo", e.target.value)} />
                <select className={inputCls} value={form.sectionId} onChange={(e) => set("sectionId", e.target.value)}>
                  <option value="">No class yet</option>
                  {sections.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                  ))}
                </select>
                <select className={inputCls} value={form.gender} onChange={(e) => set("gender", e.target.value)}>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
                <input className={inputCls} placeholder="Guardian name" value={form.guardianName} onChange={(e) => set("guardianName", e.target.value)} />
                <input className={inputCls} placeholder="Guardian phone" value={form.guardianPhone} onChange={(e) => set("guardianPhone", e.target.value)} />
                <div className="sm:col-span-2 lg:col-span-4">
                  <Button type="submit">{saving ? "Saving…" : "Save student"}</Button>
                </div>
              </form>
            </Card>
        )}

        {done && <p className="mb-4 text-sm text-emerald-600">{done}</p>}
        {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

        <Card>
          <div className="mb-4">
            <SearchInput value={q} onChange={setQ} placeholder="Search by name, roll no, class" />
          </div>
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
          {!loading && filtered.length === 0 && <p className="py-6 text-center text-sm text-slate-400">No students found.</p>}
        </Card>
      </>
  );
}