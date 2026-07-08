"use client";

import Link from "next/link";
import { useState } from "react";
import ArcflowLogo from "@/components/shared/ArcflowLogo";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [step, setStep] = useState<"email" | "password">("email");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (step === "email") {
      if (!email.includes("@")) {
        setError("Enter a valid email address.");
        return;
      }
      setStep("password");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"}/v1/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) throw new Error("Invalid credentials");
      window.location.href = "/app/home";
    } catch {
      setError("Invalid email or password. Try demo@nova.dev / password123 after seeding.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="af-auth-page">
      <div className="af-auth-marketing">
        <ArcflowLogo size={40} />
        <h1 className="mt-8 text-3xl font-bold max-w-md">Build APIs faster with your team.</h1>
        <p className="mt-4 text-zinc-400 max-w-md">
          Collections, environments, mocks, monitors, and AI — in one workspace built for daily engineering work.
        </p>
        <blockquote className="mt-12 border-l-2 border-violet-500 pl-4 text-sm text-zinc-300">
          &ldquo;Arcflow cut our API testing cycle in half.&rdquo;
          <footer className="mt-2 text-zinc-500">— Priya K., Staff Engineer at NovaTech</footer>
        </blockquote>
      </div>

      <div className="af-auth-panel">
        <div className="af-auth-card">
          <Link href="/" className="flex items-center gap-2 mb-8">
            <ArcflowLogo size={28} />
            <span className="font-semibold">Arcflow</span>
          </Link>
          <h2 className="text-xl font-semibold mb-1">Sign in to your account</h2>
          <p className="text-sm text-[var(--af-text-muted)] mb-6">Welcome back. Enter your credentials to continue.</p>

          <div className="flex flex-col gap-2 mb-6">
            {["Continue with Google", "Continue with GitHub", "Continue with Microsoft"].map((label) => (
              <button key={label} type="button" className="af-btn-secondary w-full justify-center text-sm">
                {label}
              </button>
            ))}
          </div>

          <div className="relative text-center text-xs text-[var(--af-text-muted)] mb-6">
            <span className="bg-[var(--af-surface)] px-2 relative z-10">OR</span>
            <div className="absolute inset-x-0 top-1/2 border-t border-[var(--af-border)]" />
          </div>

          <form onSubmit={handleContinue} className="space-y-4">
            <div>
              <label className="af-label" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                type="email"
                className="af-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                autoComplete="email"
              />
            </div>
            {step === "password" && (
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="af-label mb-0" htmlFor="password">
                    Password
                  </label>
                  <Link href="/forgot-password" className="text-xs text-[var(--af-accent)]">
                    Forgot password?
                  </Link>
                </div>
                <input
                  id="password"
                  type="password"
                  className="af-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
              </div>
            )}
            {error && <p className="text-sm text-[var(--af-error)]">{error}</p>}
            <button type="submit" className="af-btn-primary w-full" disabled={loading}>
              {loading ? "Signing in…" : step === "email" ? "Continue" : "Sign In"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[var(--af-text-muted)]">
            Don&apos;t have an account?{" "}
            <Link href="/signup" className="text-[var(--af-accent)] font-medium">
              Create Account
            </Link>
          </p>
          <p className="mt-4 text-center text-xs text-[var(--af-text-muted)]">
            <Link href="#">Sign in with SSO</Link>
            {" · "}
            <Link href="#">Terms</Link>
            {" · "}
            <Link href="#">Privacy</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
