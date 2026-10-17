import { supabase } from "./supabase";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const one = (x: any) => (Array.isArray(x) ? x[0] : x);

// Returns the teachers.id of the signed-in teacher (or null).
export async function getTeacherId(): Promise<string | null> {
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;
    const { data } = await supabase.from("teachers").select("id").eq("profile_id", user.id).single();
    return data?.id ?? null;
}

export interface Assignment {
    id: string; // section_subjects.id
    sectionId: string;
    label: string; // e.g. "Mathematics · Grade 9-A"
}

// The subject + section combinations this teacher teaches.
export async function getMyAssignments(): Promise<{ teacherId: string | null; items: Assignment[] }> {
    const teacherId = await getTeacherId();
    if (!teacherId) return { teacherId: null, items: [] };
    const { data } = await supabase
        .from("section_subjects")
        .select("id, section_id, subjects(name), sections(name, classes(name))")
        .eq("teacher_id", teacherId);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const items = ((data ?? []) as any[]).map((r) => {
        const sec = one(r.sections);
        return {
            id: r.id as string,
            sectionId: r.section_id as string,
            label: `${one(r.subjects)?.name ?? ""} · ${one(sec?.classes)?.name ?? ""}-${sec?.name ?? ""}`,
        };
    });
    return { teacherId, items };
}