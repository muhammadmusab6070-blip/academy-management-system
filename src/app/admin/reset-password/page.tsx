"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { PageHeader, Card } from "@/components/ui";

export default function ResetPassword() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [msg, setMsg] = useState("");
    const [ok, setOk] = useState(false);
    const [busy, setBusy] = useState(false);

    const input = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-200";

    const submit = async (e: { preventDefault: () => void }) => {
        e.preventDefault();
        setMsg("");
        setOk(false);
        setBusy(true);
        const { data } = await supabase.auth.getSession();
        const res = await fetch("/api/admin/reset-password", {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
            body: JSON.stringify({ email, password }),
        });
        const body = await res.json().catch(() => ({}));
        setBusy(false);
        if (!res.ok) return setMsg(body.error ?? "Failed");
        setOk(true);
        setMsg(`Password for ${email} has been reset. Tell the user their new password.`);
        setPassword("");
    };

    return (
        <>
            <PageHeader title="Reset Password" subtitle="Set a new password for any teacher or student" />
            <Card className="max-w-md">
                <form onSubmit={submit} className="space-y-3">
                    <input type="email" className={input} placeholder="User email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                    <input className={input} placeholder="New password (8+ characters)" value={password} onChange={(e) => setPassword(e.target.value)} required />
                    <button disabled={busy} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
                        {busy ? "Resetting…" : "Reset password"}
                    </button>
                    {msg && <p className={`text-sm ${ok ? "text-emerald-600" : "text-red-600"}`}>{msg}</p>}
                </form>
            </Card>
        </>
    );
}