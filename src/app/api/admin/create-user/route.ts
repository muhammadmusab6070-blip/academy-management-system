import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
});

const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

export async function POST(req: Request) {
    // 1. Who is calling? Must be a signed-in admin.
    const token = req.headers.get("authorization")?.replace("Bearer ", "");
    if (!token) return fail("Not signed in.", 401);
    const { data: caller } = await admin.auth.getUser(token);
    if (!caller.user) return fail("Not signed in.", 401);
    const { data: me } = await admin.from("profiles").select("role").eq("id", caller.user.id).single();
    if (me?.role !== "admin") return fail("Admins only.", 403);

    // 2. Validate input
    const b = await req.json();
    const role = b.role as "student" | "teacher";
    const fullName = String(b.fullName ?? "").trim();
    const email = String(b.email ?? "").trim().toLowerCase();
    const password = String(b.password ?? "");
    if (role !== "student" && role !== "teacher") return fail("Invalid role.");
    if (!fullName || !email) return fail("Name and email are required.");
    if (password.length < 8) return fail("Password must be at least 8 characters.");
    if (role === "student" && !String(b.rollNo ?? "").trim()) return fail("Roll number is required.");
    if (role === "teacher" && !String(b.employeeNo ?? "").trim()) return fail("Employee number is required.");

    // 3. Create the login
    const { data: created, error: e1 } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
    });
    if (e1 || !created.user) return fail(e1?.message ?? "Could not create user.");
    const uid = created.user.id;

    // Deleting the auth user cascades to profile/student/teacher rows.
    const rollback = async (msg: string) => {
        await admin.auth.admin.deleteUser(uid);
        return fail(msg);
    };

    // 4. Profile
    const { error: e2 } = await admin
        .from("profiles")
        .insert({ id: uid, role, full_name: fullName, email, phone: b.phone || null });
    if (e2) return rollback(e2.message);

    // 5. Student or teacher record
    if (role === "student") {
        const { data: st, error: e3 } = await admin
            .from("students")
            .insert({
                profile_id: uid,
                roll_no: String(b.rollNo).trim(),
                gender: b.gender || null,
                guardian_name: b.guardianName || null,
                guardian_phone: b.guardianPhone || null,
            })
            .select("id")
            .single();
        if (e3) return rollback(e3.message);
        if (b.sectionId) {
            const { error: e4 } = await admin.from("enrollments").insert({ student_id: st.id, section_id: b.sectionId });
            if (e4) return rollback(e4.message);
        }
    } else {
        const { error: e3 } = await admin.from("teachers").insert({
            profile_id: uid,
            employee_no: String(b.employeeNo).trim(),
            qualification: b.qualification || null,
        });
        if (e3) return rollback(e3.message);
    }

    return NextResponse.json({ ok: true, id: uid });
}