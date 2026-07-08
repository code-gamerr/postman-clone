"use client";

import Link from "next/link";
import { Search } from "lucide-react";
import ArcflowLogo from "@/components/shared/ArcflowLogo";

const NAV = ["Product", "Solutions", "Developers", "API Network", "Resources", "Enterprise", "Pricing"];

export default function MarketingNav() {
  return (
    <header className="sticky top-0 z-50 border-b border-[var(--af-border)] bg-[var(--af-surface)]/90 backdrop-blur-md">
      <nav className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <ArcflowLogo size={28} />
          <span className="text-[15px] font-semibold tracking-tight">Arcflow</span>
        </Link>

        <div className="hidden flex-1 items-center justify-center gap-1 lg:flex">
          {NAV.map((item) => (
            <button key={item} type="button" className="af-btn-ghost">
              {item}
            </button>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-2">
          <button type="button" className="af-btn-ghost hidden sm:inline-flex" aria-label="Search">
            <Search size={18} />
          </button>
          <Link href="#" className="af-btn-ghost hidden md:inline-flex">
            Documentation
          </Link>
          <Link href="#" className="af-btn-ghost hidden lg:inline-flex">
            Contact Sales
          </Link>
          <Link href="/login" className="af-btn-ghost">
            Sign In
          </Link>
          <Link href="/signup" className="af-btn-primary">
            Get Started Free
          </Link>
        </div>
      </nav>
    </header>
  );
}
