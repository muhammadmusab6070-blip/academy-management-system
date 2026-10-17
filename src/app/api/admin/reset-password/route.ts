import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: Request) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const service = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    const token = (req.headers.get("authorization") ?? "").replace("Bearer ", "");
    if (!token) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

    const admin = createClient(url, service, { auth: { autoRefreshToken: false, persistSession: false } });

    const { data: caller } = await admin.auth.getUser(token);
    if (!caller.user) return NextResponse.json({ error: "Invalid session" }, { status: 401 });
    const { data: prof } = await admin.from("profiles").select("role").eq("id", caller.user.id).single();
    if (prof?.role !== "admin") return NextResponse.json({ error: "Admins only" }, { status: 403 });

    const { email, password } = await req.json();
    if (!email || !password || String(password).length < 8)
        return NextResponse.json({ error: "Email and a password of 8+ characters are required" }, { status: 400 });

    const { data: target } = await admin.from("profiles").select("id").eq("email", String(email).trim().toLowerCase()).single();
    if (!target) return NextResponse.json({ error: "No user with that email" }, { status: 404 });

    const { error } = await admin.auth.admin.updateUserById(target.id, { password });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
}