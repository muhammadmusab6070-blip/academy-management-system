"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import type { Role } from "@/lib/mock-data";

const ICONS = {
  dashboard: (<><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /></>),
  admissions: (<><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /><path d="M8 13h8M8 17h8" /></>),
  students: (<><path d="M22 10 12 5 2 10l10 5 10-5z" /><path d="M6 12v5c3 2 9 2 12 0v-5" /></>),
  teachers: (<><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" /></>),
  manage: (<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6" />),
  classes: (<><path d="m12 2 10 5-10 5L2 7l10-5z" /><path d="m2 17 10 5 10-5" /><path d="m2 12 10 5 10-5" /></>),
  subjects: (<><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></>),
  calendar: (<><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></>),
  print: (<><path d="M6 9V2h12v7" /><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><rect x="6" y="14" width="12" height="8" /></>),
  fees: (<><rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="2" /><path d="M6 12h.01M18 12h.01" /></>),
  receipt: (<><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1z" /><path d="M16 8H8M16 12H8M13 16H8" /></>),
  megaphone: (<><path d="m3 11 18-5v12L3 14v-3z" /><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" /></>),
  key: (<><circle cx="7.5" cy="15.5" r="5.5" /><path d="m21 2-9.6 9.6M15.5 7.5l3 3" /></>),
  lock: (<><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></>),
  marks: (<><path d="m9 11 3 3L22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></>),
  results: (<><path d="M3 3v18h18" /><path d="M18 17V9M13 17V5M8 17v-3" /></>),
  attendance: (<><rect x="8" y="2" width="8" height="4" rx="1" /><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /><path d="m9 14 2 2 4-4" /></>),
  logout: (<><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5M21 12H9" /></>),
  menu: (<path d="M4 6h16M4 12h16M4 18h16" />),
};
type IconName = keyof typeof ICONS;

function Icon({ name }: { name: IconName }) {
  return (
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {ICONS[name]}
      </svg>
  );
}

type Item = { href: string; label: string; icon: IconName };
type Group = { title?: string; items: Item[] };

const NAV: Record<Role, Group[]> = {
  admin: [
    { items: [{ href: "/admin", label: "Dashboard", icon: "dashboard" }] },
    {
      title: "People",
      items: [
        { href: "/admin/admissions", label: "Admissions", icon: "admissions" },
        { href: "/admin/students", label: "Students", icon: "students" },
        { href: "/admin/teachers", label: "Teachers", icon: "teachers" },
        { href: "/admin/users", label: "Manage users", icon: "manage" },
      ],
    },
    {
      title: "Academics",
      items: [
        { href: "/admin/classes", label: "Classes & sections", icon: "classes" },
        { href: "/admin/assignments", label: "Subjects & teachers", icon: "subjects" },
        { href: "/admin/timetable", label: "Timetable", icon: "calendar" },
        { href: "/admin/documents", label: "Result cards & slips", icon: "print" },
      ],
    },
    {
      title: "Fees",
      items: [
        { href: "/admin/fees", label: "Fee collection", icon: "fees" },
        { href: "/admin/fee-setup", label: "Fee setup & vouchers", icon: "receipt" },
      ],
    },
    { title: "School", items: [{ href: "/admin/announcements", label: "Announcements", icon: "megaphone" }] },
    {
      title: "Account",
      items: [
        { href: "/admin/reset-password", label: "Reset a password", icon: "key" },
        { href: "/admin/account", label: "My password", icon: "lock" },
      ],
    },
  ],
  teacher: [
    {
      items: [
        { href: "/teacher", label: "Dashboard", icon: "dashboard" },
        { href: "/teacher/attendance", label: "Attendance", icon: "attendance" },
        { href: "/teacher/marks", label: "Marks entry", icon: "marks" },
        { href: "/teacher/timetable", label: "My timetable", icon: "calendar" },
      ],
    },
    { title: "Account", items: [{ href: "/teacher/account", label: "My password", icon: "lock" }] },
  ],
  student: [
    {
      items: [
        { href: "/student", label: "Dashboard", icon: "dashboard" },
        { href: "/student/timetable", label: "Timetable", icon: "calendar" },
        { href: "/student/attendance", label: "Attendance", icon: "attendance" },
        { href: "/student/results", label: "Results", icon: "results" },
        { href: "/student/fees", label: "Fees", icon: "fees" },
      ],
    },
    { title: "Account", items: [{ href: "/student/account", label: "My password", icon: "lock" }] },
  ],
};

const TITLES: Record<Role, string> = { admin: "Admin portal", teacher: "Teacher portal", student: "Student portal" };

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

  const isActive = (href: string) => (href === `/${role}` ? pathname === href : pathname.startsWith(href));

  return (
      <div className="min-h-screen bg-slate-50 text-slate-900">
        <header className="sticky top-0 z-20 flex items-center justify-between bg-indigo-900 px-4 py-3 text-white lg:hidden">
          <span className="font-display text-base font-semibold">{TITLES[role]}</span>
          <button onClick={() => setOpen(!open)} aria-label="Open menu" className="rounded-md p-1.5 text-indigo-100 hover:bg-indigo-800">
            <Icon name="menu" />
          </button>
        </header>

        {open && <div className="fixed inset-0 z-20 bg-black/40 lg:hidden" onClick={() => setOpen(false)} aria-hidden="true" />}

        <aside
            className={`fixed inset-y-0 left-0 z-30 w-64 transform overflow-y-auto bg-indigo-900 transition-transform lg:translate-x-0 ${
                open ? "translate-x-0" : "-translate-x-full"
            }`}
        >
          <div className="flex items-center gap-3 px-5 py-5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-marigold-500 font-display text-lg font-bold text-indigo-900">H</span>
            <div className="leading-tight">
              <p className="font-display text-[17px] font-semibold text-white">Hameed Academy</p>
              <p className="text-xs text-indigo-300">{TITLES[role]}</p>
            </div>
          </div>

          <nav className="space-y-5 px-3 pb-24 pt-2">
            {NAV[role].map((g, i) => (
                <div key={g.title ?? i}>
                  {g.title && <p className="mb-1.5 px-3 text-xs font-medium text-indigo-300/70">{g.title}</p>}
                  <div className="space-y-0.5">
                    {g.items.map((n) => {
                      const active = isActive(n.href);
                      return (
                          <Link
                              key={n.href}
                              href={n.href}
                              onClick={() => setOpen(false)}
                              className={`relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                                  active ? "bg-indigo-800 text-white" : "text-indigo-200 hover:bg-indigo-800/60 hover:text-white"
                              }`}
                          >
                            {active && <span className="absolute inset-y-2 left-0 w-1 rounded-r bg-marigold-500" aria-hidden="true" />}
                            <Icon name={n.icon} />
                            {n.label}
                          </Link>
                      );
                    })}
                  </div>
                </div>
            ))}
          </nav>

          <div className="fixed bottom-0 left-0 w-64 border-t border-indigo-800 bg-indigo-900 p-3">
            <button
                onClick={async () => {
                  await logout();
                  router.replace("/login");
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium text-indigo-200 hover:bg-indigo-800/60 hover:text-white"
            >
              <Icon name="logout" />
              Sign out
            </button>
          </div>
        </aside>

        <main className="mx-auto max-w-7xl px-4 py-6 lg:ml-64 lg:px-10 lg:py-8">{children}</main>
      </div>
  );
}