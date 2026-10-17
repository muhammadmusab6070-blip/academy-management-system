"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth";

export default function Home() {
  const { role, ready } = useAuth();

  return (
      <div className="min-h-screen bg-white text-slate-900">
        <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600">Hameed Foundation</p>
            <p className="text-lg font-bold">School &amp; Academy</p>
          </div>
          <nav className="flex items-center gap-2">
            {ready && role ? (
                <Link href={`/${role}`} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
                  Go to my portal
                </Link>
            ) : (
                <Link href="/login" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50">
                  Portal Login
                </Link>
            )}
          </nav>
        </header>

        <section className="mx-auto max-w-6xl px-4 py-16 text-center md:py-24">
          <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-indigo-600">Admissions Open</p>
          <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight md:text-6xl">
            Quality education for your child, starting with a simple online form
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600">
            Apply online in a few minutes. Our team reviews your application, confirms the class and section, and gives you
            your child&apos;s portal login for timetable, attendance, results and fees.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/apply" className="rounded-lg bg-indigo-600 px-6 py-3 text-base font-semibold text-white hover:bg-indigo-700">
              Apply for Admission
            </Link>
            <Link href="/login" className="rounded-lg border border-slate-300 px-6 py-3 text-base font-semibold hover:bg-slate-50">
              Student / Teacher Login
            </Link>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-4 px-4 pb-20 md:grid-cols-3">
          {[
            ["1. Apply online", "Sign in with Google and fill the admission form. Upload a photo and the previous result card."],
            ["2. We review", "The school checks your application and assigns the class, section and subjects."],
            ["3. Get your login", "Once approved, you receive an admission letter with the portal email and password."],
          ].map(([t, d]) => (
              <div key={t} className="rounded-xl border border-slate-200 p-6">
                <h3 className="text-lg font-semibold">{t}</h3>
                <p className="mt-2 text-sm text-slate-600">{d}</p>
              </div>
          ))}
        </section>

        <footer className="border-t border-slate-200 py-6 text-center text-sm text-slate-500">
          © Hameed Foundation School &amp; Academy
        </footer>
      </div>
  );
}