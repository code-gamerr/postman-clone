"use client";

import Link from "next/link";
import { useState } from "react";
import ArcflowLogo from "@/components/shared/ArcflowLogo";

export default function SignupPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const strength =
    password.length >= 12 ? "Strong" : password.length >= 8 ? "Medium" : password.length > 0 ? "Weak" : "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreed) {
      setError("Please agree to the Terms and Privacy Policy.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"}/v1/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message ?? "Signup failed");
      }
      window.location.href = "/onboarding";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="af-auth-page">
      <div className="af-auth-panel lg:col-span-1">
        <div className="af-auth-card">
          <Link href="/" className="flex items-center gap-2 mb-8">
            <ArcflowLogo size={28} />
            <span className="font-semibold">Arcflow</span>
          </Link>
          <h2 className="text-xl font-semibold mb-1">Create your developer workspace</h2>
          <p className="text-sm text-[var(--af-text-muted)] mb-6">Free workspace · No credit card · Invite your team</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="af-label" htmlFor="name">
                Full Name
              </label>
              <input id="name" className="af-input" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div>
              <label className="af-label" htmlFor="email">
                Work Email
              </label>
              <input
                id="email"
                type="email"
                className="af-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="af-label" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                type="password"
                className="af-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
              />
              {strength && (
                <p className="text-xs mt-1 text-[var(--af-text-muted)]">
                  Strength: <span className="font-medium">{strength}</span>
                </p>
              )}
            </div>
            <label className="flex items-start gap-2 text-sm text-[var(--af-text-secondary)] cursor-pointer">
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-1" />
              I agree to the Terms and Privacy Policy
            </label>
            {error && <p className="text-sm text-[var(--af-error)]">{error}</p>}
            <button type="submit" className="af-btn-primary w-full" disabled={loading}>
              {loading ? "Creating account…" : "Create Free Account"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[var(--af-text-muted)]">
            Already have an account?{" "}
            <Link href="/login" className="text-[var(--af-accent)] font-medium">
              Sign In
            </Link>
          </p>
        </div>
      </div>
      <div className="af-auth-marketing">
        <h2 className="text-2xl font-bold">Start building APIs immediately</h2>
        <ul className="mt-6 space-y-3 text-zinc-400 text-sm">
          <li>✓ Free workspace with unlimited personal requests</li>
          <li>✓ Collections, environments, and history</li>
          <li>✓ AI-assisted request and test generation</li>
          <li>✓ Invite teammates when you&apos;re ready</li>
        </ul>
      </div>
    </div>
  );
}
