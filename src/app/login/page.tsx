"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { Button, inputCls } from "@/components/ui";

export default function LoginPage() {
  const { signIn } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await signIn(email, password);
    setLoading(false);
    if (res.error) return setError(res.error);
    router.replace(`/${res.role}`);
  };

  return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-slate-100 p-4">
        <form onSubmit={submit} className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-lg">
          <p className="text-xs font-medium uppercase tracking-widest text-indigo-600">Hameed Academy</p>
          <h1 className="mt-1 text-2xl font-semibold text-slate-900">Sign in</h1>
          <p className="mt-1 text-sm text-slate-500">Enter your email and password.</p>

          <label className="mt-6 block text-sm font-medium text-slate-700">
            Email
            <input type="email" required className={`${inputCls} mt-1`} value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="mt-4 block text-sm font-medium text-slate-700">
            Password
            <input type="password" required className={`${inputCls} mt-1`} value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>

          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

          <div className="mt-6">
            <Button type="submit">{loading ? "Signing in…" : "Sign in"}</Button>
          </div>
        </form>
      </div>
  );
}