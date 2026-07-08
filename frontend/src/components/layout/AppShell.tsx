"use client";

import Link from "next/link";
import {
  Bell,
  ChevronDown,
  HelpCircle,
  History,
  Home,
  Layers,
  LayoutGrid,
  Plus,
  Search,
  Settings,
  Sparkles,
  Terminal,
  Users,
  Zap,
} from "lucide-react";
import ArcflowLogo from "@/components/shared/ArcflowLogo";

const RAIL = [
  { href: "/app/home", icon: Home, label: "Home" },
  { href: "/app/workspaces", icon: LayoutGrid, label: "Workspaces" },
  { href: "/client", icon: Zap, label: "API Client" },
  { href: "/app/collections", icon: Layers, label: "Collections" },
  { href: "/app/history", icon: History, label: "History" },
  { href: "/app/team", icon: Users, label: "Team" },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="af-shell">
      <header className="af-topbar">
        <Link href="/app/home" className="flex items-center gap-2 mr-2">
          <ArcflowLogo size={24} />
        </Link>
        <button type="button" className="af-btn-ghost text-sm flex items-center gap-1">
          Nova Engineering <ChevronDown size={14} />
        </button>
        <button type="button" className="af-btn-ghost text-sm flex items-center gap-1">
          Payment Platform <ChevronDown size={14} />
        </button>

        <button
          type="button"
          className="ml-4 flex flex-1 max-w-md items-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--af-border)] bg-[var(--af-bg)] text-sm text-[var(--af-text-muted)]"
        >
          <Search size={16} />
          <span className="flex-1 text-left">Search workspaces, collections, APIs…</span>
          <kbd className="text-[10px] px-1.5 py-0.5 rounded border border-[var(--af-border)] bg-[var(--af-surface)]">
            ⌘K
          </kbd>
        </button>

        <div className="ml-auto flex items-center gap-1">
          <button type="button" className="af-btn-primary text-sm py-1.5 px-3 flex items-center gap-1">
            <Plus size={16} /> New
          </button>
          <button type="button" className="af-btn-ghost text-sm hidden md:inline-flex">
            Invite
          </button>
          <button type="button" className="af-nav-rail-btn" aria-label="AI Assistant">
            <Sparkles size={18} />
          </button>
          <button type="button" className="af-nav-rail-btn" aria-label="Notifications">
            <Bell size={18} />
          </button>
          <button type="button" className="af-nav-rail-btn" aria-label="Help">
            <HelpCircle size={18} />
          </button>
          <button type="button" className="af-nav-rail-btn" aria-label="Settings">
            <Settings size={18} />
          </button>
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 ml-1" />
        </div>
      </header>

      <div className="af-shell-body">
        <nav className="af-nav-rail">
          {RAIL.map(({ href, icon: Icon, label }) => (
            <Link
              key={href}
              href={href}
              className="af-nav-rail-btn"
              title={label}
              aria-label={label}
            >
              <Icon size={18} />
            </Link>
          ))}
          <div className="flex-1" />
          <button type="button" className="af-nav-rail-btn" title="CLI" aria-label="CLI">
            <Terminal size={18} />
          </button>
        </nav>
        <main className="af-main">{children}</main>
      </div>
    </div>
  );
}
