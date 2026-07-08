"use client";

import Link from "next/link";
import { useState } from "react";
import ArcflowLogo from "@/components/shared/ArcflowLogo";

const STEPS = [
  {
    title: "What best describes your role?",
    options: ["Frontend Developer", "Backend Developer", "Full Stack Developer", "QA Engineer", "DevOps Engineer", "Engineering Manager", "API Architect", "Student", "Other"],
  },
  {
    title: "What do you want to accomplish?",
    options: ["Send API requests", "Test APIs", "Build APIs", "Document APIs", "Monitor APIs", "Collaborate with a team", "Explore public APIs", "Use AI to build APIs"],
  },
  {
    title: "Experience level",
    options: ["Beginner", "Intermediate", "Advanced"],
  },
];

export default function OnboardingPage() {
  const [step, setStep] = useState(0);
  const [selections, setSelections] = useState<Record<number, string>>({});
  const [orgName, setOrgName] = useState("Nova Engineering");
  const [workspaceName, setWorkspaceName] = useState("Payment Platform");

  if (step < STEPS.length) {
    const current = STEPS[step];
    return (
      <div className="af-page min-h-screen flex items-center justify-center p-6">
        <div className="w-full max-w-lg rounded-xl border border-[var(--af-border)] bg-[var(--af-surface)] p-8">
          <div className="flex items-center gap-2 mb-6">
            <ArcflowLogo size={28} />
            <span className="text-sm text-[var(--af-text-muted)]">
              Step {step + 1} of {STEPS.length + 2}
            </span>
          </div>
          <h1 className="text-xl font-bold mb-6">{current.title}</h1>
          <div className="grid gap-2">
            {current.options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  setSelections({ ...selections, [step]: opt });
                  setStep(step + 1);
                }}
                className={`p-3 rounded-lg border text-left text-sm transition-colors ${
                  selections[step] === opt
                    ? "border-[var(--af-accent)] bg-[var(--af-accent-muted)]"
                    : "border-[var(--af-border)] hover:border-[var(--af-accent)]"
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (step === STEPS.length) {
    return (
      <div className="af-page min-h-screen flex items-center justify-center p-6">
        <div className="w-full max-w-lg rounded-xl border border-[var(--af-border)] bg-[var(--af-surface)] p-8 space-y-4">
          <h1 className="text-xl font-bold">Create your organization</h1>
          <div>
            <label className="af-label">Organization Name</label>
            <input className="af-input" value={orgName} onChange={(e) => setOrgName(e.target.value)} />
          </div>
          <div>
            <label className="af-label">Workspace Name</label>
            <input className="af-input" value={workspaceName} onChange={(e) => setWorkspaceName(e.target.value)} />
          </div>
          <button type="button" className="af-btn-primary w-full" onClick={() => setStep(step + 1)}>
            Continue
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="af-page min-h-screen flex items-center justify-center p-6 text-center">
      <div className="max-w-md">
        <ArcflowLogo size={48} />
        <h1 className="text-2xl font-bold mt-6">You&apos;re all set!</h1>
        <p className="text-[var(--af-text-secondary)] mt-2 mb-8">
          {orgName} · {workspaceName} is ready. Start sending API requests.
        </p>
        <Link href="/app/home" className="af-btn-primary">
          Open Workspace
        </Link>
      </div>
    </div>
  );
}
