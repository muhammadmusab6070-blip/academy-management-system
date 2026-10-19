"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import "./login.css";

function Ico({ d }: { d: string }) {
  return (
      <svg className="lg-ico" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={d} />
      </svg>
  );
}

const P = {
  mail: "M4 4h16a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V6a2 2 0 012-2zM22 6l-10 7L2 6",
  lock: "M5 11h14a2 2 0 012 2v7a2 2 0 01-2 2H5a2 2 0 01-2-2v-7a2 2 0 012-2zM7 11V7a5 5 0 0110 0v4",
  eye: "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 15a3 3 0 100-6 3 3 0 000 6z",
  eyeOff: "M17.9 17.9A10.9 10.9 0 0112 20c-7 0-11-8-11-8a18.5 18.5 0 015.1-5.9M9.9 4.2A9.1 9.1 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.2 3.2M1 1l22 22",
  check: "M20 6L9 17l-5-5",
  arrow: "M19 12H5M11 18l-6-6 6-6",
  alert: "M12 9v4M12 17h.01M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z",
};

export default function LoginPage() {
  const { signIn } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: { preventDefault: () => void }) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await signIn(email, password);
    setLoading(false);
    if (res.error) return setError(res.error);
    router.replace(`/${res.role}`);
  };

  return (
      <div className="lg">
        <aside className="lg-side">
          <div className="lg-blob a" />
          <div className="lg-blob b" />
          <div className="lg-grid" />

          <Link href="/" className="lg-brand">
            <span className="lg-logo">H</span>
            <span className="lg-brand-t">Hameed Foundation</span>
          </Link>

          <div className="lg-hero">
            <h2>
              Your school day, <em>in one place.</em>
            </h2>
            <p>Sign in to see attendance, marks, timetable and fees as they happen.</p>
            <ul className="lg-points">
              <li><Ico d={P.check} /> Results and report cards</li>
              <li><Ico d={P.check} /> Daily attendance and timetable</li>
              <li><Ico d={P.check} /> Fee status and announcements</li>
            </ul>
            <div className="lg-mini">
              <b>96%</b>
              <span>Average attendance this term (sample)</span>
            </div>
          </div>

          <div className="lg-foot">© 2026 Hameed Foundation School &amp; Academy</div>
        </aside>

        <main className="lg-main">
          <Link href="/" className="lg-back"><Ico d={P.arrow} /> Back to home</Link>

          <form onSubmit={submit} className="lg-card">
            <p className="lg-eyebrow">Hameed Academy Portal</p>
            <h1>Welcome back</h1>
            <p className="lg-sub">Enter the email and password the school gave you.</p>

            <label className="lg-field">
              Email
              <span className="lg-input">
              <Ico d={P.mail} />
              <input
                  type="email"
                  required
                  autoComplete="username"
                  placeholder="name@hameed.edu.pk"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
              />
            </span>
            </label>

            <label className="lg-field">
              Password
              <span className="lg-input">
              <Ico d={P.lock} />
              <input
                  type={show ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  placeholder="Your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
              />
              <button type="button" className="lg-eye" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}>
                <Ico d={show ? P.eyeOff : P.eye} />
              </button>
            </span>
            </label>

            {error && (
                <div className="lg-err" role="alert">
                  <Ico d={P.alert} /> {error}
                </div>
            )}

            <button type="submit" className="lg-btn" disabled={loading}>
              {loading && <span className="lg-spin" />}
              {loading ? "Signing in…" : "Sign in"}
            </button>

            <p className="lg-help">
              New student? <Link href="/apply">Apply for admission</Link>
            </p>
          </form>
        </main>
      </div>
  );
}