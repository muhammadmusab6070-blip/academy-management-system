import { supabase } from "./supabase";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const one = (x: any) => (Array.isArray(x) ? x[0] : x);

export interface Me {
    studentId: string;
    enrollmentId: string | null;
    sectionId: string | null;
    name: string;
    rollNo: string;
    className: string;
    section: string;
}

// The signed-in student's own record, enrollment and class.
export async function getMe(): Promise<Me | null> {
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;
    const { data } = await supabase
        .from("students")
        .select("id, roll_no, profiles(full_name), enrollments(id, section_id, sections(name, classes(name)))")
        .eq("profile_id", user.id)
        .single();
    if (!data) return null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const d = data as any;
    const enr = one(d.enrollments);
    const sec = one(enr?.sections);
    return {
        studentId: d.id,
        enrollmentId: enr?.id ?? null,
        sectionId: enr?.section_id ?? null,
        name: one(d.profiles)?.full_name ?? "",
        rollNo: d.roll_no,
        className: one(sec?.classes)?.name ?? "-",
        section: sec?.name ?? "-",
    };
}