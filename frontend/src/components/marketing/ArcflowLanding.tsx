"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import MarketingNav from "./MarketingNav";
import ArcflowLogo from "@/components/shared/ArcflowLogo";

const LOGOS = ["NovaTech", "Cloudline", "DataForge", "Synthwave", "Orbital", "Pixelbase", "Stackline", "Veridian"];

const PLATFORM_TABS = [
  { id: "design", label: "Design", desc: "Model APIs with specs, schemas, and visual workflows." },
  { id: "develop", label: "Develop", desc: "Build requests, collections, and environments in one client." },
  { id: "test", label: "Test", desc: "Automate validation with scripts, runners, and CI integration." },
  { id: "document", label: "Document", desc: "Generate beautiful docs from your specifications." },
  { id: "collaborate", label: "Collaborate", desc: "Share workspaces, comment, and review with your team." },
  { id: "monitor", label: "Monitor", desc: "Schedule monitors and catch regressions early." },
  { id: "discover", label: "Discover", desc: "Explore public APIs in the Arcflow Network." },
];

function ProductPreview() {
  return (
    <motion.div
      className="af-preview"
      initial={{ opacity: 0, y: 32 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.2 }}
    >
      <div className="af-preview-topbar">
        <div className="flex gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-yellow-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-green-400" />
        </div>
        <span className="text-xs text-[var(--af-text-muted)]">Payment Platform · Development</span>
      </div>
      <div className="af-preview-body">
        <div className="af-preview-rail">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className={`af-preview-rail-item${i === 1 ? " active" : ""}`} />
          ))}
        </div>
        <aside className="af-preview-sidebar">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--af-text-muted)]">
            Collections
          </p>
          <p className="mb-1 rounded px-2 py-1 text-[var(--af-accent)] bg-[var(--af-accent-muted)]">
            Authentication API
          </p>
          <p className="px-2 py-1 text-[var(--af-text-secondary)]">Payments API</p>
          <p className="px-2 py-1 text-[var(--af-text-secondary)]">User Management</p>
        </aside>
        <main className="af-preview-main">
          <div className="af-preview-request-bar">
            <span className="af-preview-method">POST</span>
            <div className="af-preview-url">{"{{base_url}}/v1/auth/login"}</div>
            <button type="button" className="af-preview-send">
              Send
            </button>
          </div>
          <div className="af-preview-tabs">
            {["Params", "Auth", "Headers", "Body", "Tests"].map((t) => (
              <span key={t} className={`af-preview-tab${t === "Body" ? " active" : ""}`}>
                {t}
              </span>
            ))}
          </div>
          <pre className="af-preview-response">{`{
  "access_token": "eyJhbG...",
  "expires_in": 3600,
  "user": { "id": "usr_8f2a", "email": "alex@nova.dev" }
}`}</pre>
        </main>
      </div>
    </motion.div>
  );
}

export default function ArcflowLanding() {
  return (
    <div className="af-page min-h-screen">
      <MarketingNav />

      <section className="af-hero">
        <div className="af-badge">
          <span className="af-badge-dot" />
          Introducing the AI-native API development workspace
        </div>
        <h1>Build, test, and ship APIs from one intelligent workspace.</h1>
        <p className="af-hero-sub">
          API development, testing, documentation, collaboration, monitoring, and AI assistance —
          unified for engineering teams shipping modern software.
        </p>
        <div className="af-hero-cta">
          <Link href="/signup" className="af-btn-primary">
            Start Building Free
          </Link>
          <Link href="/app/home" className="af-btn-secondary">
            Explore the Platform
          </Link>
          <button type="button" className="af-btn-ghost">
            Watch Demo
          </button>
        </div>
        <ProductPreview />
      </section>

      <section className="border-y border-[var(--af-border)] py-12 overflow-hidden">
        <p className="mb-8 text-center text-sm text-[var(--af-text-muted)]">
          Trusted by engineering teams building modern software
        </p>
        <div className="af-marquee-track">
          {[...LOGOS, ...LOGOS].map((name, i) => (
            <span key={`${name}-${i}`} className="af-marquee-item">
              {name}
            </span>
          ))}
        </div>
        <div className="mt-10 grid grid-cols-2 gap-6 max-w-3xl mx-auto px-4 sm:grid-cols-4 text-center">
          {[
            { v: "10M+", l: "API requests executed" },
            { v: "100K+", l: "developer teams" },
            { v: "50K+", l: "public API resources" },
            { v: "150+", l: "countries" },
          ].map((m) => (
            <div key={m.l}>
              <p className="text-2xl font-bold text-[var(--af-accent)]">{m.v}</p>
              <p className="text-xs text-[var(--af-text-muted)] mt-1">{m.l}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="py-20 px-4 max-w-5xl mx-auto text-center">
        <h2 className="text-3xl font-bold mb-4">One workspace for the entire API lifecycle.</h2>
        <p className="text-[var(--af-text-secondary)] mb-10 max-w-2xl mx-auto">
          From first request to production monitoring — design, develop, test, document, and collaborate without switching tools.
        </p>
        <div className="flex flex-wrap justify-center gap-2 mb-8">
          {PLATFORM_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className="px-4 py-2 rounded-lg text-sm font-medium border border-[var(--af-border)] hover:border-[var(--af-accent)] hover:text-[var(--af-accent)] transition-colors"
            >
              {tab.label}
            </button>
          ))}
        </div>
        <p className="text-sm text-[var(--af-text-secondary)]">
          {PLATFORM_TABS[1].desc}
        </p>
      </section>

      <section className="py-20 px-4 bg-[var(--af-surface)] border-y border-[var(--af-border)]">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-4">Meet your AI API Engineer.</h2>
          <p className="text-[var(--af-text-secondary)] mb-8 max-w-2xl mx-auto">
            Generate requests, tests, documentation, and mock data from natural language. Debug failures,
            explain responses, and analyze specifications — grounded in your workspace context.
          </p>
          <div className="rounded-xl border border-[var(--af-border)] bg-[var(--af-bg)] p-6 text-left max-w-lg mx-auto">
            <p className="text-xs text-[var(--af-text-muted)] mb-2">You</p>
            <p className="text-sm mb-4">Create a POST request for user registration with email validation tests.</p>
            <p className="text-xs text-[var(--af-accent)] mb-2">Arcflow AI</p>
            <p className="text-sm text-[var(--af-text-secondary)] af-mono">
              Generated POST /v1/users with body schema, 4 tests, and Bearer auth header.
            </p>
          </div>
        </div>
      </section>

      <section className="py-20 px-4 text-center">
        <h2 className="text-3xl font-bold mb-6">Build better APIs. Ship faster.</h2>
        <div className="flex flex-wrap gap-3 justify-center">
          <Link href="/signup" className="af-btn-primary">
            Start Free
          </Link>
          <Link href="#" className="af-btn-secondary">
            Contact Sales
          </Link>
        </div>
      </section>

      <footer className="border-t border-[var(--af-border)] py-16 px-4 bg-[var(--af-surface)]">
        <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 text-sm">
          {[
            { title: "Product", links: ["Platform", "API Client", "Workspaces", "AI", "CLI"] },
            { title: "Resources", links: ["Documentation", "Learning Center", "Templates", "Community", "Blog"] },
            { title: "Company", links: ["About", "Careers", "Customers", "Events", "Contact"] },
            { title: "Legal", links: ["Terms", "Privacy", "Security"] },
          ].map((col) => (
            <div key={col.title}>
              <h4 className="font-semibold mb-3">{col.title}</h4>
              {col.links.map((l) => (
                <p key={l} className="text-[var(--af-text-muted)] py-1 cursor-pointer hover:text-[var(--af-text)]">
                  {l}
                </p>
              ))}
            </div>
          ))}
        </div>
        <div className="max-w-6xl mx-auto mt-12 pt-8 border-t border-[var(--af-border)] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <ArcflowLogo size={24} />
            <span className="text-sm text-[var(--af-text-muted)]">© 2026 Arcflow, Inc.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
