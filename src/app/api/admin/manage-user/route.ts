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

    const { action, userId } = await req.json();
    if (!userId || !["deactivate", "activate", "delete"].includes(action))
        return NextResponse.json({ error: "Bad request" }, { status: 400 });
    if (userId === caller.user.id) return NextResponse.json({ error: "You cannot do this to your own account" }, { status: 400 });

    const { data: target } = await admin.from("profiles").select("role").eq("id", userId).single();
    if (!target) return NextResponse.json({ error: "User not found" }, { status: 404 });
    if (target.role === "admin") return NextResponse.json({ error: "Admin accounts cannot be changed here" }, { status: 400 });

    if (action === "delete") {
        const { error } = await admin.auth.admin.deleteUser(userId); // cascades profile, student/teacher, records
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
        return NextResponse.json({ ok: true });
    }

    const on = action === "activate";
    const { error: e1 } = await admin.auth.admin.updateUserById(userId, { ban_duration: on ? "none" : "876000h" });
    if (e1) return NextResponse.json({ error: e1.message }, { status: 400 });
    const { error: e2 } = await admin.from("profiles").update({ is_active: on }).eq("id", userId);
    if (e2) return NextResponse.json({ error: e2.message }, { status: 400 });
    return NextResponse.json({ ok: true });
}