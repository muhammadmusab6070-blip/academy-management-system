"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { getMyAssignments, type Assignment } from "@/lib/teacher";
import { Button, Card, PageHeader, Table, Td, inputCls } from "@/components/ui";
import { gradeFor } from "@/lib/mock-data";

const TYPES = ["quiz", "assignment", "midterm", "final", "practical", "other"];
const one = (x: any) => (Array.isArray(x) ? x[0] : x);

interface Student {
  enrollmentId: string;
  rollNo: string;
  name: string;
}
interface Assessment {
  id: string;
  title: string;
  type: string;
  total: number;
}

export default function MarksPage() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [selected, setSelected] = useState("");
  const [roster, setRoster] = useState<Student[]>([]);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [assessmentId, setAssessmentId] = useState("new");
  const [title, setTitle] = useState("");
  const [type, setType] = useState("quiz");
  const [total, setTotal] = useState(20);
  const [obtained, setObtained] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const loadAssessments = useCallback(async (ssId: string) => {
    const { data, error } = await supabase
        .from("assessments")
        .select("id, title, type, total_marks")
        .eq("section_subject_id", ssId)
        .order("title");
    if (error) {
      setError(error.message);
      return [] as Assessment[];
    }
    const list = ((data ?? []) as any[]).map((a) => ({
      id: a.id as string,
      title: a.title as string,
      type: a.type as string,
      total: Number(a.total_marks),
    }));
    setAssessments(list);
    return list;
  }, []);

  // Load saved marks for an assessment
  const loadMarks = useCallback(async (id: string) => {
    const { data, error } = await supabase.from("marks").select("enrollment_id, obtained").eq("assessment_id", id);
    if (error) return setError(error.message);
    const o: Record<string, string> = {};
    ((data ?? []) as any[]).forEach((r) => {
      if (r.obtained !== null) o[r.enrollment_id] = String(r.obtained);
    });
    setObtained(o);
  }, []);

  // Choose an assessment (or "new") and fill the form from it
  const pickAssessment = (id: string, list: Assessment[] = assessments) => {
    setAssessmentId(id);
    setMsg("");
    setError("");
    if (id === "new") {
      setTitle("");
      setType("quiz");
      setTotal(20);
      setObtained({});
      return;
    }
    const a = list.find((x) => x.id === id);
    if (a) {
      setTitle(a.title);
      setType(a.type);
      setTotal(a.total);
    }
    void loadMarks(id);
  };

  useEffect(() => {
    getMyAssignments().then(({ items }) => {
      setAssignments(items);
      if (items[0]) setSelected(items[0].id);
    });
  }, []);

  // When the class changes: load its students and assessments
  useEffect(() => {
    const a = assignments.find((x) => x.id === selected);
    if (!a) return;
    (async () => {
      const enr = await supabase
          .from("enrollments")
          .select("id, students(roll_no, profiles(full_name))")
          .eq("section_id", a.sectionId);
      if (enr.error) return setError(enr.error.message);
      setRoster(
          ((enr.data ?? []) as any[])
              .map((e) => {
                const s = one(e.students);
                return { enrollmentId: e.id, rollNo: s?.roll_no ?? "", name: one(s?.profiles)?.full_name ?? "" };
              })
              .sort((x, y) => x.rollNo.localeCompare(y.rollNo)),
      );
      await loadAssessments(a.id);
      setAssessmentId("new");
      setTitle("");
      setType("quiz");
      setTotal(20);
      setObtained({});
    })();
  }, [selected, assignments, loadAssessments]);

  const pctOf = (id: string) => {
    const v = parseFloat(obtained[id] ?? "");
    return Number.isFinite(v) && total > 0 ? (v / total) * 100 : null;
  };

  const save = async () => {
    const a = assignments.find((x) => x.id === selected);
    if (!a) return;
    setMsg("");
    setError("");
    if (!title.trim() || total <= 0) return setError("Enter a title and total marks.");

    const entries = roster.filter((s) => (obtained[s.enrollmentId] ?? "") !== "");
    for (const s of entries) {
      const v = parseFloat(obtained[s.enrollmentId]);
      if (!Number.isFinite(v) || v < 0 || v > total) return setError(`Invalid marks for ${s.name} (0 to ${total}).`);
    }

    let id = assessmentId;
    if (id === "new") {
      const { data, error } = await supabase
          .from("assessments")
          .insert({
            section_subject_id: a.id,
            title: title.trim(),
            type,
            total_marks: total,
            held_on: new Date().toISOString().slice(0, 10),
          })
          .select("id")
          .single();
      if (error) return setError(error.message);
      id = data.id;
    }

    const { data: me } = await supabase.auth.getUser();
    const { data: t } = await supabase.from("teachers").select("id").eq("profile_id", me.user?.id ?? "").single();

    const rows = entries.map((s) => ({
      assessment_id: id,
      enrollment_id: s.enrollmentId,
      obtained: parseFloat(obtained[s.enrollmentId]),
      entered_by: t?.id ?? null,
    }));
    if (rows.length > 0) {
      const { error } = await supabase.from("marks").upsert(rows, { onConflict: "assessment_id,enrollment_id" });
      if (error) return setError(error.message);
    }
    const list = await loadAssessments(a.id);
    setAssessmentId(id);
    const saved = list.find((x) => x.id === id);
    if (saved) {
      setTitle(saved.title);
      setType(saved.type);
      setTotal(saved.total);
    }
    setMsg(`${title.trim()} saved.`);
  };

  const isNew = assessmentId === "new";

  return (
      <>
        <PageHeader title="Marks Entry" subtitle="Create an assessment and enter marks" />
        <Card>
          <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <select className={inputCls} value={selected} onChange={(e) => setSelected(e.target.value)}>
              {assignments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
              ))}
            </select>
            <select className={inputCls} value={assessmentId} onChange={(e) => pickAssessment(e.target.value)}>
              <option value="new">+ New assessment</option>
              {assessments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title}
                  </option>
              ))}
            </select>
            <input
                className={inputCls}
                value={title}
                disabled={!isNew}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Title, e.g. Quiz 1"
            />
            <div className="flex gap-2">
              <select className={inputCls} value={type} disabled={!isNew} onChange={(e) => setType(e.target.value)}>
                {TYPES.map((t) => (
                    <option key={t}>{t}</option>
                ))}
              </select>
              <input
                  type="number"
                  min={1}
                  className={inputCls}
                  value={total}
                  disabled={!isNew}
                  onChange={(e) => setTotal(Number(e.target.value) || 0)}
                  placeholder="Total"
              />
            </div>
          </div>
          {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
          <Table head={["Roll no", "Name", `Obtained / ${total}`, "%", "Grade"]}>
            {roster.map((s) => {
              const p = pctOf(s.enrollmentId);
              const raw = obtained[s.enrollmentId];
              const invalid = raw !== undefined && raw !== "" && (p === null || p > 100 || p < 0);
              return (
                  <tr key={s.enrollmentId}>
                    <Td>{s.rollNo}</Td>
                    <Td className="font-medium text-slate-900">{s.name}</Td>
                    <Td>
                      <input
                          type="number"
                          min={0}
                          max={total}
                          value={raw ?? ""}
                          onChange={(e) => {
                            setObtained({ ...obtained, [s.enrollmentId]: e.target.value });
                            setMsg("");
                          }}
                          className={`w-24 rounded-md border px-2 py-1 text-sm outline-none ${
                              invalid ? "border-red-400 bg-red-50" : "border-slate-300 focus:ring-2 focus:ring-indigo-200"
                          }`}
                      />
                    </Td>
                    <Td>{p !== null && !invalid ? `${p.toFixed(0)}%` : "-"}</Td>
                    <Td>{p !== null && !invalid ? gradeFor(p) : "-"}</Td>
                  </tr>
              );
            })}
          </Table>
          {roster.length === 0 && <p className="py-6 text-center text-sm text-slate-400">No students in this class.</p>}
          <div className="mt-4 flex items-center gap-3">
            <Button onClick={save}>Save marks</Button>
            {msg && <span className="text-sm text-emerald-600">{msg}</span>}
          </div>
        </Card>
      </>
  );
}