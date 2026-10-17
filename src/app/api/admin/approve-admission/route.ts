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

    const { applicationId, sectionId, rollNo, email, password } = await req.json();
    const loginEmail = String(email ?? "").trim().toLowerCase();
    const roll = String(rollNo ?? "").trim();
    if (!applicationId || !sectionId || !roll || !loginEmail || String(password ?? "").length < 8)
        return NextResponse.json({ error: "Section, roll number, email and a password (8+ characters) are required" }, { status: 400 });

    const { data: app } = await admin.from("admission_applications").select("*").eq("id", applicationId).single();
    if (!app) return NextResponse.json({ error: "Application not found" }, { status: 404 });
    if (app.status !== "pending") return NextResponse.json({ error: `Application is already ${app.status}` }, { status: 400 });

    const { data: created, error: e1 } = await admin.auth.admin.createUser({
        email: loginEmail,
        password,
        email_confirm: true,
    });
    if (e1 || !created.user) return NextResponse.json({ error: e1?.message ?? "Could not create login" }, { status: 400 });
    const uid = created.user.id;

    const fail = async (message: string) => {
        await admin.auth.admin.deleteUser(uid); // cascades profile / student / enrollment
        return NextResponse.json({ error: message }, { status: 400 });
    };

    const { error: e2 } = await admin.from("profiles").insert({
        id: uid,
        role: "student",
        full_name: app.student_name,
        email: loginEmail,
        phone: app.guardian_phone,
    });
    if (e2) return fail(e2.message);

    const { data: student, error: e3 } = await admin
        .from("students")
        .insert({
            profile_id: uid,
            roll_no: roll,
            gender: app.gender,
            date_of_birth: app.date_of_birth,
            guardian_name: app.guardian_name || app.father_name,
            guardian_phone: app.guardian_phone,
            address: app.address,
        })
        .select("id")
        .single();
    if (e3 || !student) return fail(e3?.code === "23505" ? "That roll number is already used." : (e3?.message ?? "Could not create student"));

    const { error: e4 } = await admin.from("enrollments").insert({ student_id: student.id, section_id: sectionId });
    if (e4) return fail(e4.message);

    const { error: e5 } = await admin
        .from("admission_applications")
        .update({ status: "approved", student_id: student.id })
        .eq("id", applicationId);
    if (e5) return fail(e5.message);

    return NextResponse.json({ ok: true });
}