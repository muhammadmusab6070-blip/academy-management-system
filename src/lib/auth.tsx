"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "./supabase";
import type { Role } from "./mock-data";

interface AuthState {
  role: Role | null;
  ready: boolean;
  signIn: (email: string, password: string) => Promise<{ role?: Role; error?: string }>;
  logout: () => Promise<void>;
}

const Ctx = createContext<AuthState>({
  role: null,
  ready: false,
  signIn: async () => ({}),
  logout: async () => {},
});

async function fetchRole(): Promise<Role | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  return (data?.role as Role) ?? null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    fetchRole().then((r) => {
      setRole(r);
      setReady(true);
    });
  }, []);

  const signIn: AuthState["signIn"] = async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    const r = await fetchRole();
    if (!r) return { error: "No profile found for this user." };
    setRole(r);
    return { role: r };
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setRole(null);
  };

  return <Ctx.Provider value={{ role, ready, signIn, logout }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);