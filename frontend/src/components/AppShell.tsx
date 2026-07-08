"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import {
  Bell,
  ChevronDown,
  FolderOpen,
  Globe,
  LayoutGrid,
  Monitor,
  Plus,
  Search,
  Server,
  Settings,
  UserPlus,
  Zap,
} from "lucide-react";
import Link from "next/link";
import PostmanLogo from "./PostmanLogo";
import Modal from "./Modal";

export type RailSection =
  | "collections"
  | "environments"
  | "mocks"
  | "monitors"
  | "flows"
  | "api-network";

interface TopHeaderProps {
  onSearch?: (q: string) => void;
  onNewRequest?: () => void;
  onNewCollection?: () => void;
}

export function TopHeader({ onSearch, onNewRequest, onNewCollection }: TopHeaderProps) {
  const [newOpen, setNewOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <>
      <header className="pm-header flex h-[44px] shrink-0 items-center border-b px-2">
        <div className="flex items-center gap-1">
          <Link href="/workspace" className="flex items-center gap-1.5 rounded px-2 py-1 pm-hover">
            <PostmanLogo size={20} />
            <span className="text-xs font-semibold">Home</span>
          </Link>
          <span className="pm-muted text-xs">/</span>
          <button type="button" className="flex items-center gap-1 rounded px-2 py-1 text-xs pm-hover">
            Workspaces
            <ChevronDown size={12} className="pm-muted" />
          </button>
          <span className="pm-muted text-xs">/</span>
          <button type="button" className="flex items-center gap-1 rounded px-2 py-1 text-xs font-medium pm-hover">
            My Workspace
            <ChevronDown size={12} className="pm-muted" />
          </button>
        </div>

        <div className="mx-4 flex flex-1 justify-center">
          <div className="relative w-full max-w-md">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 pm-muted" />
            <input
              className="pm-input w-full rounded-full py-1.5 pl-9 pr-4 text-xs"
              placeholder="Search Postman"
              onChange={(e) => onSearch?.(e.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center gap-1">
          <div className="relative">
            <button
              type="button"
              className="pm-btn pm-btn-primary flex items-center gap-1 px-3 py-1 text-xs"
              onClick={() => setNewOpen((v) => !v)}
            >
              <Plus size={14} />
              New
              <ChevronDown size={12} />
            </button>
            {newOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setNewOpen(false)} />
                <div className="pm-dropdown absolute right-0 top-full z-50 mt-1 min-w-[180px] rounded py-1">
                  <button
                    type="button"
                    className="block w-full px-3 py-2 text-left text-xs pm-hover"
                    onClick={() => {
                      onNewRequest?.();
                      setNewOpen(false);
                    }}
                  >
                    HTTP Request
                  </button>
                  <button
                    type="button"
                    className="block w-full px-3 py-2 text-left text-xs pm-hover"
                    onClick={() => {
                      onNewCollection?.();
                      setNewOpen(false);
                    }}
                  >
                    Collection
                  </button>
                  <button type="button" className="block w-full px-3 py-2 text-left text-xs pm-muted" disabled>
                    Environment
                  </button>
                </div>
              </>
            )}
          </div>
          <button type="button" className="rounded p-1.5 pm-hover pm-muted" title="Invite">
            <UserPlus size={16} />
          </button>
          <button
            type="button"
            className="rounded p-1.5 pm-hover pm-muted"
            title="Settings"
            onClick={() => setSettingsOpen(true)}
          >
            <Settings size={16} />
          </button>
          <button type="button" className="rounded p-1.5 pm-hover pm-muted" title="Notifications">
            <Bell size={16} />
          </button>
          <div className="ml-1 flex h-7 w-7 items-center justify-center rounded-full bg-[var(--pm-orange)] text-[10px] font-bold text-white">
            A
          </div>
        </div>
      </header>

      <Modal open={settingsOpen} title="Settings" onClose={() => setSettingsOpen(false)}>
        <div className="space-y-3 text-sm">
          <p className="pm-muted text-xs">
            Team workspaces, SSO, and collaboration settings are placeholders for this assignment clone.
          </p>
          <div className="rounded border border-[var(--pm-border)] p-3">
            <p className="font-medium">General</p>
            <p className="mt-1 text-xs pm-muted">Request timeout: 30s · Theme: Dark</p>
          </div>
        </div>
      </Modal>
    </>
  );
}

interface IconRailProps {
  active: RailSection;
  onChange: (section: RailSection) => void;
}

const RAIL_ITEMS: { id: RailSection; icon: ReactNode; label: string }[] = [
  { id: "collections", icon: <FolderOpen size={18} />, label: "Collections" },
  { id: "environments", icon: <Globe size={18} />, label: "Environments" },
  { id: "mocks", icon: <Server size={18} />, label: "Mock Servers" },
  { id: "monitors", icon: <Monitor size={18} />, label: "Monitors" },
  { id: "flows", icon: <Zap size={18} />, label: "Flows" },
  { id: "api-network", icon: <LayoutGrid size={18} />, label: "API Network" },
];

export function IconRail({ active, onChange }: IconRailProps) {
  return (
    <nav className="pm-icon-rail flex w-[48px] shrink-0 flex-col items-center border-r py-2">
      {RAIL_ITEMS.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onChange(item.id)}
          title={item.label}
          className={`pm-rail-btn relative mb-1 flex h-10 w-10 items-center justify-center rounded ${
            active === item.id ? "active" : ""
          }`}
        >
          {item.icon}
        </button>
      ))}
    </nav>
  );
}

export function PlaceholderPanel({ title }: { title: string }) {
  return (
    <aside className="pm-sidebar flex h-full shrink-0 flex-col border-r">
      <div className="border-b border-[var(--pm-border)] px-4 py-3">
        <h2 className="text-sm font-semibold">{title}</h2>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
        <div className="mb-3 text-3xl opacity-30">🚧</div>
        <p className="text-sm font-medium">Coming Soon</p>
        <p className="mt-1 text-xs pm-muted">Placeholder — not required for the assignment.</p>
      </div>
    </aside>
  );
}
