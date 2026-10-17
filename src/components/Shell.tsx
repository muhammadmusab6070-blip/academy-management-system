"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import type { Role } from "@/lib/mock-data";

const NAV: Record<Role, { href: string; label: string }[]> = {
  admin: [
    { href: "/admin", label: "Dashboard" },
    { href: "/admin/admissions", label: "Admissions" },
    { href: "/admin/students", label: "Students" },
    { href: "/admin/teachers", label: "Teachers" },
    { href: "/admin/users", label: "Manage Users" },
    { href: "/admin/classes", label: "Classes & Sections" },
    { href: "/admin/assignments", label: "Subjects & Teachers" },
    { href: "/admin/timetable", label: "Timetable" },
    { href: "/admin/documents", label: "Documents (PDF)" },
    { href: "/admin/fees", label: "Fees" },
    { href: "/admin/fee-setup", label: "Fee Setup & Vouchers" },
    { href: "/admin/announcements", label: "Announcements" },
    { href: "/admin/reset-password", label: "Reset Password" },
    { href: "/admin/account", label: "My Password" },
  ],
  teacher: [
    { href: "/teacher", label: "Dashboard" },
    { href: "/teacher/attendance", label: "Attendance" },
    { href: "/teacher/marks", label: "Marks Entry" },
    { href: "/teacher/timetable", label: "My Timetable" },
    { href: "/teacher/account", label: "My Password" },
  ],
  student: [
    { href: "/student", label: "Dashboard" },
    { href: "/student/timetable", label: "Timetable" },
    { href: "/student/attendance", label: "Attendance" },
    { href: "/student/results", label: "Results" },
    { href: "/student/fees", label: "Fees" },
    { href: "/student/account", label: "My Password" },
  ],
};

const TITLES: Record<Role, string> = { admin: "Admin Portal", teacher: "Teacher Portal", student: "Student Portal" };

export default function Shell({ role, children }: { role: Role; children: ReactNode }) {
  const { role: current, ready, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (ready && current !== role) router.replace("/login");
  }, [ready, current, role, router]);

  if (!ready || current !== role) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">Loading…</div>;
  }

  const nav = NAV[role];
  const isActive = (href: string) => (href === `/${role}` ? pathname === href : pathname.startsWith(href));

  return (
      <div className="min-h-screen bg-slate-50 text-slate-900">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
          <span className="font-semibold">{TITLES[role]}</span>
          <button onClick={() => setOpen(!open)} className="rounded-md border border-slate-300 px-3 py-1 text-sm">
            Menu
          </button>
        </header>

        <aside
            className={`fixed inset-y-0 left-0 z-30 w-64 transform overflow-y-auto border-r border-slate-200 bg-white transition-transform lg:translate-x-0 ${
                open ? "translate-x-0" : "-translate-x-full"
            }`}
        >
          <div className="border-b border-slate-200 px-6 py-5">
            <p className="text-xs font-medium uppercase tracking-widest text-indigo-600">Hameed Academy</p>
            <p className="mt-1 text-lg font-semibold">{TITLES[role]}</p>
          </div>
          <nav className="space-y-1 p-3 pb-20">
            {nav.map((n) => (
                <Link
                    key={n.href}
                    href={n.href}
                    onClick={() => setOpen(false)}
                    className={`block rounded-lg px-3 py-2 text-sm font-medium ${
                        isActive(n.href) ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100"
                    }`}
                >
                  {n.label}
                </Link>
            ))}
          </nav>
          <div className="fixed bottom-0 left-0 w-64 border-t border-slate-200 bg-white p-3">
            <button
                onClick={async () => {
                  await logout();
                  router.replace("/login");
                }}
                className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Sign out
            </button>
          </div>
        </aside>

        <main className="px-4 py-6 lg:ml-64 lg:px-8">{children}</main>
      </div>
  );
}