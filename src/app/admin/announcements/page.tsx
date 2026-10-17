"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Badge, Button, Card, PageHeader, inputCls } from "@/components/ui";

type Audience = "all" | "teachers" | "students";

interface Row {
  id: string;
  title: string;
  body: string;
  audience: Audience;
  date: string;
}

export default function AnnouncementsPage() {
  const [list, setList] = useState<Row[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState<Audience>("all");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase
        .from("announcements")
        .select("id, title, body, audience, created_at")
        .order("created_at", { ascending: false });
    if (error) setError(error.message);
    else
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      setList((data as any[]).map((a) => ({
        id: a.id,
        title: a.title,
        body: a.body,
        audience: a.audience,
        date: String(a.created_at).slice(0, 10),
      })));
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const post = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setError("");
    setSaving(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { error } = await supabase
        .from("announcements")
        .insert({ title: title.trim(), body: body.trim(), audience, created_by: user?.id });
    setSaving(false);
    if (error) return setError(error.message);
    setTitle("");
    setBody("");
    load();
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("announcements").delete().eq("id", id);
    if (error) return setError(error.message);
    load();
  };

  return (
      <>
        <PageHeader title="Announcements" subtitle="Broadcast to teachers and students" />
        <div className="grid gap-6 xl:grid-cols-[2fr_3fr]">
          <Card title="New announcement">
            <form onSubmit={post} className="space-y-3">
              <input className={inputCls} placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
              <textarea className={inputCls} rows={4} placeholder="Message" value={body} onChange={(e) => setBody(e.target.value)} />
              <select className={inputCls} value={audience} onChange={(e) => setAudience(e.target.value as Audience)}>
                <option value="all">Everyone</option>
                <option value="teachers">Teachers only</option>
                <option value="students">Students only</option>
              </select>
              <Button type="submit">{saving ? "Posting…" : "Post"}</Button>
            </form>
            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
          </Card>
          <Card title="Posted">
            {loading && <p className="text-sm text-slate-400">Loading…</p>}
            {!loading && list.length === 0 && <p className="text-sm text-slate-400">No announcements yet.</p>}
            <ul className="space-y-5">
              {list.map((a) => (
                  <li key={a.id}>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-slate-900">{a.title}</p>
                      <Badge tone="blue">{a.audience}</Badge>
                      <button onClick={() => remove(a.id)} className="ml-auto text-xs font-medium text-red-600 hover:underline">
                        Delete
                      </button>
                    </div>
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