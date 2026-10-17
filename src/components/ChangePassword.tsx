"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { PageHeader, Card } from "@/components/ui";

export default function ChangePassword() {
    const [current, setCurrent] = useState("");
    const [next, setNext] = useState("");
    const [again, setAgain] = useState("");
    const [msg, setMsg] = useState("");
    const [ok, setOk] = useState(false);
    const [busy, setBusy] = useState(false);

    const input = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-200";

    const submit = async (e: { preventDefault: () => void }) => {
        e.preventDefault();
        setMsg("");
        setOk(false);
        if (next.length < 8) return setMsg("New password must be at least 8 characters.");
        if (next !== again) return setMsg("New passwords do not match.");
        if (next === current) return setMsg("New password must be different from the current one.");
        setBusy(true);
        const { data: u } = await supabase.auth.getUser();
        const email = u.user?.email;
        if (!email) {
            setBusy(false);
            return setMsg("Not signed in.");
        }
        const check = await supabase.auth.signInWithPassword({ email, password: current });
        if (check.error) {
            setBusy(false);
            return setMsg("Current password is wrong.");
        }
        const { error } = await supabase.auth.updateUser({ password: next });
        setBusy(false);
        if (error) return setMsg(error.message);
        setOk(true);
        setMsg("Password changed.");
        setCurrent("");
        setNext("");
        setAgain("");
    };

    return (
        <>
            <PageHeader title="My Password" subtitle="Change your login password" />
            <Card className="max-w-md">
                <form onSubmit={submit} className="space-y-3">
                    <input type="password" className={input} placeholder="Current password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
                    <input type="password" className={input} placeholder="New password (8+ characters)" value={next} onChange={(e) => setNext(e.target.value)} required />
                    <input type="password" className={input} placeholder="Repeat new password" value={again} onChange={(e) => setAgain(e.target.value)} required />
                    <button disabled={busy} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
                        {busy ? "Saving…" : "Change password"}
                    </button>
                    {msg && <p className={`text-sm ${ok ? "text-emerald-600" : "text-red-600"}`}>{msg}</p>}
                </form>
            </Card>
        </>
    );
}