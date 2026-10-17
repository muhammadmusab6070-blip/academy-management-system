import { supabase } from "./supabase";

// Calls the secure server route. Returns an error message, or "" on success.
export async function createUser(payload: Record<string, unknown>): Promise<string> {
    const {
        data: { session },
    } = await supabase.auth.getSession();
    const res = await fetch("/api/admin/create-user", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token ?? ""}` },
        body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    return res.ok ? "" : (json.error ?? "Something went wrong.");
}