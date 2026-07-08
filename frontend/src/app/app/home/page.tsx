import Link from "next/link";

const QUICK_ACTIONS = [
  { label: "New HTTP Request", href: "/client" },
  { label: "New Collection", href: "/app/collections" },
  { label: "Import API", href: "#" },
  { label: "Generate with AI", href: "#" },
];

const RECENT = [
  { name: "Login User", collection: "Authentication API", workspace: "Payment Platform", time: "2h ago" },
  { name: "Create Payment", collection: "Payments API", workspace: "Payment Platform", time: "5h ago" },
  { name: "Get Transaction", collection: "Payments API", workspace: "Payment Platform", time: "Yesterday" },
];

const WORKSPACES = [
  { name: "Payment Platform", visibility: "Internal", members: 8, collections: 12, activity: "2 hours ago" },
  { name: "User Service", visibility: "Internal", members: 5, collections: 7, activity: "Yesterday" },
  { name: "AI Infrastructure", visibility: "Partner", members: 11, collections: 9, activity: "3 days ago" },
];

const ACTIVITY = [
  "Alex updated Login User in Authentication API",
  "Priya created collection Payments API v2",
  "Monitor Payment Health failed — 2 tests",
  "Jordan joined Payment Platform workspace",
];

const CHECKLIST = [
  { label: "Create workspace", done: true },
  { label: "Send first request", done: true },
  { label: "Save request", done: true },
  { label: "Create collection", done: false },
  { label: "Invite teammate", done: false },
  { label: "Use AI Assistant", done: false },
];

export default function HomeDashboard() {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold">{greeting}, Alex.</h1>
        <p className="text-[var(--af-text-secondary)] mt-1">Continue building your APIs.</p>
      </div>

      <section>
        <h2 className="text-sm font-semibold text-[var(--af-text-muted)] uppercase tracking-wider mb-3">
          Quick Actions
        </h2>
        <div className="flex flex-wrap gap-2">
          {QUICK_ACTIONS.map((a) => (
            <Link key={a.label} href={a.href} className="af-btn-secondary text-sm">
              {a.label}
            </Link>
          ))}
        </div>
      </section>

      <div className="grid lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 space-y-6">
          <div className="rounded-xl border border-[var(--af-border)] bg-[var(--af-surface)] p-4">
            <h2 className="font-semibold mb-3">Recently Visited</h2>
            <div className="space-y-2">
              {RECENT.map((r) => (
                <Link
                  key={r.name}
                  href="/workspace"
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-[var(--af-bg)] transition-colors"
                >
                  <div>
                    <p className="font-medium text-sm">{r.name}</p>
                    <p className="text-xs text-[var(--af-text-muted)]">
                      {r.collection} · {r.workspace}
                    </p>
                  </div>
                  <span className="text-xs text-[var(--af-text-muted)]">{r.time}</span>
                </Link>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[var(--af-border)] bg-[var(--af-surface)] p-4">
            <h2 className="font-semibold mb-3">Your Workspaces</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {WORKSPACES.map((ws) => (
                <div key={ws.name} className="p-4 rounded-lg border border-[var(--af-border)] hover:border-[var(--af-accent)] transition-colors">
                  <p className="font-medium">{ws.name}</p>
                  <p className="text-xs text-[var(--af-text-muted)] mt-1">
                    {ws.visibility} · {ws.members} members · {ws.collections} collections
                  </p>
                  <p className="text-xs text-[var(--af-text-muted)] mt-2">Updated {ws.activity}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <aside className="space-y-6">
          <div className="rounded-xl border border-[var(--af-border)] bg-[var(--af-surface)] p-4">
            <h2 className="font-semibold mb-3">Activity</h2>
            <ul className="space-y-2 text-sm text-[var(--af-text-secondary)]">
              {ACTIVITY.map((a) => (
                <li key={a} className="py-1 border-b border-[var(--af-border)] last:border-0">
                  {a}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-[var(--af-border)] bg-[var(--af-surface)] p-4">
            <h2 className="font-semibold mb-3">Getting Started</h2>
            <ul className="space-y-2">
              {CHECKLIST.map((c) => (
                <li key={c.label} className="flex items-center gap-2 text-sm">
                  <span className={c.done ? "text-[var(--af-success)]" : "text-[var(--af-text-muted)]"}>
                    {c.done ? "✓" : "○"}
                  </span>
                  <span className={c.done ? "text-[var(--af-text-muted)] line-through" : ""}>{c.label}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
