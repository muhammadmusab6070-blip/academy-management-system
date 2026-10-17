"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { getTeacherId } from "@/lib/teacher";
import { PageHeader } from "@/components/ui";
import TimetableGrid from "@/components/TimetableGrid";
import type { TimetableSlot } from "@/lib/mock-data";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const one = (x: any) => (Array.isArray(x) ? x[0] : x);

export default function TeacherTimetable() {
    const [slots, setSlots] = useState<TimetableSlot[]>([]);
    const [error, setError] = useState("");

    useEffect(() => {
        getTeacherId().then(async (tid) => {
            if (!tid) return;
            const { data, error } = await supabase
                .from("timetable_slots")
                .select("day, start_time, end_time, room, section_subjects!inner(teacher_id, subjects(name), sections(name, classes(name)))")
                .eq("section_subjects.teacher_id", tid);
            if (error) return setError(error.message);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            setSlots((data as any[]).map((r) => {
                const ss = one(r.section_subjects);
                const sec = one(ss?.sections);
                return {
                    day: r.day.charAt(0).toUpperCase() + r.day.slice(1),
                    start: String(r.start_time).slice(0, 5),
                    end: String(r.end_time).slice(0, 5),
                    subject: one(ss?.subjects)?.name ?? "",
                    teacher: "",
                    room: r.room ?? "",
                    section: `${one(sec?.classes)?.name ?? ""}-${sec?.name ?? ""}`,
                };
            }));
        });
    }, []);

    return (
        <>
            <PageHeader title="My Timetable" subtitle="Weekly teaching schedule" />
            {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
            <TimetableGrid slots={slots} />
        </>
    );
}