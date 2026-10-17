"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";

export default function Home() {
  const { role, ready } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;
    router.replace(role ? `/${role}` : "/login");
  }, [ready, role, router]);

  return <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">Loading…</div>;
}
