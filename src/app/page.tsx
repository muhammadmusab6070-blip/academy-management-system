"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import "./landing.css";

/* ================= EDIT THIS BLOCK WITH REAL DETAILS ================= */
const YEAR = 2026;
const SHOW_SAMPLE_NOTE = true; // real numbers dalne ke baad false kar do
const SCHOOL = {
    name: "Hameed Foundation",
    full: "Hameed Foundation School & Academy",
    address: "Your school address, City",
    phone: "+92 3XX XXXXXXX",
    email: "info@hameed.edu.pk",
};
const STATS = [
    { n: 450, suffix: "+", label: "Students enrolled" },
    { n: 96, suffix: "%", label: "Grade 10 pass rate, 2026" },
    { n: 38, suffix: "%", label: "A+ and A grades" },
    { n: 28, suffix: "", label: "Qualified teachers" },
];
const RESULTS = [
    { year: "2023", pass: 89, top: 24 },
    { year: "2024", pass: 92, top: 29 },
    { year: "2025", pass: 94, top: 34 },
    { year: "2026", pass: 96, top: 38 },
];
const CORE = ["English", "Urdu", "Islamiat", "Pakistan Studies", "Mathematics"];
const SCIENCE = ["Physics", "Chemistry", "Biology", "Computer Science"];
/* ===================================================================== */

function useSeen<T extends HTMLElement>() {
    const ref = useRef<T | null>(null);
    const [seen, setSeen] = useState(false);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        if (typeof IntersectionObserver === "undefined") {
            setSeen(true);
            return;
        }
        const io = new IntersectionObserver(
            (es) => {
                if (es.some((e) => e.isIntersecting)) {
                    setSeen(true);
                    io.disconnect();
                }
            },
            { threshold: 0.12 }
        );
        io.observe(el);
        return () => io.disconnect();
    }, []);
    return [ref, seen] as const;
}

function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
    const [ref, seen] = useSeen<HTMLDivElement>();
    return (
        <div ref={ref} className={`hp-rv ${seen ? "in" : ""} ${className}`} style={{ transitionDelay: `${delay}ms` }}>
            {children}
        </div>
    );
}

function CountUp({ to, suffix }: { to: number; suffix: string }) {
    const [ref, seen] = useSeen<HTMLSpanElement>();
    const [v, setV] = useState(0);
    useEffect(() => {
        if (!seen) return;
        const start = performance.now();
        const dur = 1400;
        let raf = 0;
        const tick = (t: number) => {
            const p = Math.min(1, (t - start) / dur);
            setV(Math.round(to * (1 - Math.pow(1 - p, 3))));
            if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [seen, to]);
    return (
        <span ref={ref}>
      {v}
            {suffix}
    </span>
    );
}

function Ico({ name }: { name: string }) {
    const p: Record<string, string> = {
        test: "M9 11l3 3L22 4M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11",
        paper: "M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8zM14 2v6h6M8 13h8M8 17h8",
        help: "M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z",
        eye: "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 15a3 3 0 100-6 3 3 0 000 6z",
        check: "M20 6L9 17l-5-5",
        phone: "M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6A19.8 19.8 0 012.1 4.2 2 2 0 014.1 2h3a2 2 0 012 1.7c.1 1 .4 1.9.7 2.8a2 2 0 01-.5 2.1L8 9.9a16 16 0 006 6l1.3-1.3a2 2 0 012.1-.4c.9.3 1.8.6 2.8.7a2 2 0 011.7 2z",
        mail: "M4 4h16a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V6a2 2 0 012-2zM22 6l-10 7L2 6",
        pin: "M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 1118 0zM12 13a3 3 0 100-6 3 3 0 000 6z",
        arrow: "M5 12h14M13 6l6 6-6 6",
    };
    return (
        <svg className="hp-ico" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={p[name]} />
        </svg>
    );
}

const HOW = [
    { icon: "test", t: "Weekly tests", d: "Short tests on the week's chapters, marked and returned before the next lesson so mistakes are fixed while they are fresh." },
    { icon: "paper", t: "Board-pattern papers", d: "Students practise past papers and board-style questions for Mathematics, the sciences, English and Urdu, with the marking scheme explained." },
    { icon: "help", t: "Help after class", d: "Teachers take doubt sessions for students who are stuck, so a missed topic does not turn into a missed grade." },
    { icon: "eye", t: "Progress parents can see", d: "Attendance, marks and fee status are in the parent portal. No waiting for the end of term to find out how things are going." },
];

const YEAR10 = [
    { t: "Syllabus first", d: "The full board syllabus is taught in the first half of the year so the second half of the year is revision." },
    { t: "Chapter tests", d: "Every chapter ends with a test. Results go to the portal the same week." },
    { t: "Pre-board exams", d: "Two full-paper exams in exam conditions, marked to the board scheme." },
    { t: "Board exams", d: "Final revision plans for each student's weak topics before the papers begin." },
];

const STEPS = [
    { t: "Sign in with Google", d: "Parent or student signs in with a Google account. No new password to remember." },
    { t: "Fill the form", d: "Student and guardian details, CNIC / B-form, previous school record, and a photo of the last result card." },
    { t: "We confirm", d: "The school reviews the application, assigns a class and section, and sends the portal login." },
];

export default function Landing() {
    const { role, ready } = useAuth();
    const [scrolled, setScrolled] = useState(false);
    useEffect(() => {
        const f = () => setScrolled(window.scrollY > 20);
        f();
        window.addEventListener("scroll", f, { passive: true });
        return () => window.removeEventListener("scroll", f);
    }, []);

    const portalHref = role ? `/${role}` : "/login";

    return (
        <div className="hp">
            {/* NAV */}
            <header className={`hp-nav ${scrolled ? "solid" : ""}`}>
                <div className="hp-wrap hp-nav-in">
                    <a href="#top" className="hp-brand">
                        <span className="hp-logo">H</span>
                        <span className="hp-brand-t">{SCHOOL.name}</span>
                    </a>
                    <nav className="hp-links">
                        <a href="#teach">How we teach</a>
                        <a href="#grades">Grade 9 &amp; 10</a>
                        <a href="#results">Results</a>
                        <a href="#admission">Admission</a>
                    </nav>
                    <div className="hp-nav-cta">
                        <Link href={ready && role ? portalHref : "/login"} className="hp-btn ghost sm">
                            {ready && role ? "Go to my portal" : "Portal login"}
                        </Link>
                        <Link href="/apply" className="hp-btn gold sm">Apply now</Link>
                    </div>
                </div>
            </header>

            {/* HERO */}
            <section id="top" className="hp-hero">
                <div className="hp-blob b1" />
                <div className="hp-blob b2" />
                <div className="hp-blob b3" />
                <div className="hp-grid" />
                <div className="hp-wrap hp-hero-in">
                    <div className="hp-hero-l">
                        <span className="hp-pill"><i /> Admissions open for Grade 9 and Grade 10</span>
                        <h1>
                            Taught for the board exam, and for <em>what comes after.</em>
                        </h1>
                        <p className="hp-lead">
                            Weekly tests, past-paper practice and a parent portal that shows attendance, marks and fees as they happen.
                        </p>
                        <div className="hp-cta">
                            <Link href="/apply" className="hp-btn gold lg">Apply for admission <Ico name="arrow" /></Link>
                            <a href="#results" className="hp-btn ghost lg">See our results</a>
                        </div>
                        <ul className="hp-ticks">
                            <li><Ico name="check" /> Weekly tests</li>
                            <li><Ico name="check" /> Board-pattern papers</li>
                            <li><Ico name="check" /> Live parent portal</li>
                        </ul>
                    </div>

                    <div className="hp-hero-r">
                        <div className="hp-card3d">
                            <div className="hp-rc-head">
                                <div>
                                    <div className="hp-rc-k">Result card</div>
                                    <div className="hp-rc-s">Grade 9-A, midterm (sample)</div>
                                </div>
                                <div className="hp-rc-grade">A</div>
                            </div>
                            {[
                                ["Mathematics", 88],
                                ["Physics", 82],
                                ["Chemistry", 91],
                                ["English", 79],
                                ["Urdu", 85],
                            ].map(([s, m], i) => (
                                <div key={s as string} className="hp-rc-row">
                                    <span>{s}</span>
                                    <div className="hp-rc-bar"><b style={{ width: `${m}%`, animationDelay: `${0.5 + i * 0.12}s` }} /></div>
                                    <span className="hp-rc-m">{m}%</span>
                                </div>
                            ))}
                            <div className="hp-rc-foot">Attendance 96% &nbsp;·&nbsp; Fees paid</div>
                        </div>
                        <div className="hp-float f1"><Ico name="check" /> Marks posted to portal</div>
                        <div className="hp-float f2">Parent notified</div>
                    </div>
                </div>
            </section>

            {/* STATS */}
            <section className="hp-stats">
                <div className="hp-wrap hp-stats-in">
                    {STATS.map((s) => (
                        <div key={s.label} className="hp-stat">
                            <div className="hp-stat-n"><CountUp to={s.n} suffix={s.suffix} /></div>
                            <div className="hp-stat-l">{s.label}</div>
                        </div>
                    ))}
                </div>
                {SHOW_SAMPLE_NOTE && (
                    <p className="hp-note">Sample figures. Replace them in src/app/page.tsx, then set SHOW_SAMPLE_NOTE to false.</p>
                )}
            </section>

            {/* HOW WE TEACH */}
            <section id="teach" className="hp-sec">
                <div className="hp-wrap">
                    <Reveal>
                        <span className="hp-eyebrow">How we teach</span>
                        <h2>A study routine students can keep up with</h2>
                        <p className="hp-sub">Matric rewards steady practice. Every week has a test, every month has a report, and nothing reaches the board exam unrevised.</p>
                    </Reveal>
                    <div className="hp-grid4">
                        {HOW.map((h, i) => (
                            <Reveal key={h.t} delay={i * 90}>
                                <div className="hp-feat">
                                    <div className="hp-feat-i"><Ico name={h.icon} /></div>
                                    <h3>{h.t}</h3>
                                    <p>{h.d}</p>
                                </div>
                            </Reveal>
                        ))}
                    </div>
                </div>
            </section>

            {/* GRADES */}
            <section id="grades" className="hp-sec dark">
                <div className="hp-blob b2 dim" />
                <div className="hp-wrap hp-rel">
                    <Reveal>
                        <span className="hp-eyebrow gold">Matric programme</span>
                        <h2>Grade 9 and Grade 10</h2>
                        <p className="hp-sub light">Grade 9 builds the foundation and Grade 10 turns it into board marks. Students choose Biology or Computer Science alongside the core subjects.</p>
                    </Reveal>

                    <div className="hp-grid2">
                        {[
                            { g: "Grade 9", tag: "Part I, SSC", d: "Concepts, lab basics and the habit of weekly revision. Students sit a midterm and a final under board-style conditions." },
                            { g: "Grade 10", tag: "Part II, SSC", d: "Full syllabus revision, chapter tests and pre-board exams, with a result analysis after each one so revision targets the weak topics." },
                        ].map((c, i) => (
                            <Reveal key={c.g} delay={i * 110}>
                                <div className="hp-gcard">
                                    <div className="hp-gcard-top">
                                        <h3>{c.g}</h3>
                                        <span className="hp-tag">{c.tag}</span>
                                    </div>
                                    <p>{c.d}</p>
                                    <div className="hp-chip-h">Core subjects</div>
                                    <div className="hp-chips">{CORE.map((s) => <span key={s} className="hp-chip">{s}</span>)}</div>
                                    <div className="hp-chip-h">Science group</div>
                                    <div className="hp-chips">{SCIENCE.map((s) => <span key={s} className="hp-chip alt">{s}</span>)}</div>
                                </div>
                            </Reveal>
                        ))}
                    </div>

                    <Reveal>
                        <h3 className="hp-h3">How the Grade 10 year runs</h3>
                    </Reveal>
                    <div className="hp-grid4 steps">
                        {YEAR10.map((y, i) => (
                            <Reveal key={y.t} delay={i * 90}>
                                <div className="hp-step">
                                    <div className="hp-step-n">{i + 1}</div>
                                    <h4>{y.t}</h4>
                                    <p>{y.d}</p>
                                </div>
                            </Reveal>
                        ))}
                    </div>
                </div>
            </section>

            {/* RESULTS */}
            <section id="results" className="hp-sec">
                <div className="hp-wrap hp-res">
                    <Reveal className="hp-res-l">
                        <span className="hp-eyebrow">Results</span>
                        <h2>Grade 10 board results, year by year</h2>
                        <p className="hp-sub">We track every Grade 10 batch against the board result: how many passed, and how many reached an A or A+. The aim is for each batch to beat the last.</p>
                        <ul className="hp-list">
                            <li><Ico name="check" /> Pre-board results are analysed topic by topic</li>
                            <li><Ico name="check" /> Students below target get extra sessions</li>
                            <li><Ico name="check" /> Parents see marks in the portal after every test</li>
                        </ul>
                        {SHOW_SAMPLE_NOTE && <p className="hp-note left">Sample figures. Replace them in app/page.tsx.</p>}
                    </Reveal>

                    <Reveal className="hp-res-r" delay={120}>
                        <div className="hp-chart">
                            <div className="hp-legend"><span><i className="a" /> Passed</span><span><i className="b" /> A / A+</span></div>
                            <div className="hp-bars">
                                {RESULTS.map((r) => (
                                    <div key={r.year} className="hp-col">
                                        <div className="hp-pair">
                                            <div className="hp-bar a" style={{ height: `${r.pass}%` }}><span>{r.pass}%</span></div>
                                            <div className="hp-bar b" style={{ height: `${r.top}%` }}><span>{r.top}%</span></div>
                                        </div>
                                        <div className="hp-yr">{r.year}</div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </Reveal>
                </div>
            </section>

            {/* ADMISSION */}
            <section id="admission" className="hp-sec tint">
                <div className="hp-wrap">
                    <Reveal>
                        <span className="hp-eyebrow">Admission</span>
                        <h2>Apply in three steps</h2>
                    </Reveal>
                    <div className="hp-grid3">
                        {STEPS.map((s, i) => (
                            <Reveal key={s.t} delay={i * 100}>
                                <div className="hp-astep">
                                    <div className="hp-astep-n">{i + 1}</div>
                                    <h3>{s.t}</h3>
                                    <p>{s.d}</p>
                                </div>
                            </Reveal>
                        ))}
                    </div>
                </div>
            </section>

            {/* CTA */}
            <section className="hp-final">
                <div className="hp-blob b1 dim" />
                <div className="hp-wrap hp-rel hp-final-in">
                    <Reveal>
                        <h2>Seats for Grade 9 and 10 are limited</h2>
                        <p>Apply now and the school will confirm your child&apos;s class and section.</p>
                        <div className="hp-cta center">
                            <Link href="/apply" className="hp-btn gold lg">Apply for admission <Ico name="arrow" /></Link>
                            <Link href="/login" className="hp-btn ghost lg">Portal login</Link>
                        </div>
                    </Reveal>
                </div>
            </section>

            {/* FOOTER */}
            <footer className="hp-foot">
                <div className="hp-wrap hp-foot-in">
                    <div>
                        <div className="hp-foot-h">{SCHOOL.full}</div>
                        <div className="hp-foot-r"><Ico name="pin" /> {SCHOOL.address}</div>
                    </div>
                    <div>
                        <div className="hp-foot-h">Contact</div>
                        <div className="hp-foot-r"><Ico name="phone" /> {SCHOOL.phone}</div>
                        <div className="hp-foot-r"><Ico name="mail" /> {SCHOOL.email}</div>
                    </div>
                    <div>
                        <div className="hp-foot-h">Links</div>
                        <div className="hp-foot-r"><Link href="/apply">Apply for admission</Link></div>
                        <div className="hp-foot-r"><Link href="/login">Portal login</Link></div>
                    </div>
                </div>
                <div className="hp-copy">© {YEAR} {SCHOOL.full}</div>
            </footer>
        </div>
    );
}