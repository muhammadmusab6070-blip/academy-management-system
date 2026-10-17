"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { getMe } from "@/lib/student";
import { PageHeader } from "@/components/ui";
import TimetableGrid from "@/components/TimetableGrid";
import type { TimetableSlot } from "@/lib/mock-data";

const one = (x: any) => (Array.isArray(x) ? x[0] : x);

export default function StudentTimetable() {
    const [slots, setSlots] = useState<TimetableSlot[]>([]);
    const [label, setLabel] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        getMe().then(async (me) => {
            if (!me?.sectionId) return;
            setLabel(`${me.className} · Section ${me.section}`);
            const { data, error } = await supabase
                .from("timetable_slots")
                .select("day, start_time, end_time, room, section_subjects!inner(section_id, subjects(name), teachers(profiles(full_name)))")
                .eq("section_subjects.section_id", me.sectionId);
            if (error) return setError(error.message);
            setSlots(
                ((data ?? []) as any[]).map((r) => {
                    const ss = one(r.section_subjects);
                    return {
                        day: r.day.charAt(0).toUpperCase() + r.day.slice(1),
                        start: String(r.start_time).slice(0, 5),
                        end: String(r.end_time).slice(0, 5),
                        subject: one(ss?.subjects)?.name ?? "",
                        teacher: one(one(ss?.teachers)?.profiles)?.full_name ?? "",
                        room: r.room ?? "",
                        section: label,
                    };
                }),
            );
        });
    }, [label]);

    return (
        <>
            <PageHeader title="Timetable" subtitle={label} />
            {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
            <TimetableGrid slots={slots} showTeacher />
        </>
    );
}