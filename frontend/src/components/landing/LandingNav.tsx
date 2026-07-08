"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, Globe } from "lucide-react";
import PostmanLogo from "../PostmanLogo";
import {
  ProductDropdown,
  ResourcesDropdown,
  SolutionsDropdown,
} from "./NavMenus";

type NavKey = "Product" | "Solutions" | "Resources";
type MegaKey = "Product" | "Resources";

const NAV: { label: string; key?: NavKey; href?: string }[] = [
  { label: "Product", key: "Product" },
  { label: "Solutions", key: "Solutions" },
  { label: "Pricing", href: "#" },
  { label: "Enterprise", href: "#" },
  { label: "Resources", key: "Resources" },
];

function isMega(key: NavKey): key is MegaKey {
  return key === "Product" || key === "Resources";
}

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "ja", label: "日本語" },
] as const;

export default function LandingNav() {
  const [open, setOpen] = useState<NavKey | null>(null);
  const [localeOpen, setLocaleOpen] = useState(false);
  const [language, setLanguage] = useState<(typeof LANGUAGES)[number]["code"]>("en");
  const headerRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearCloseTimer = () => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };

  const scheduleClose = () => {
    clearCloseTimer();
    closeTimer.current = setTimeout(() => setOpen(null), 150);
  };

  const openMenu = (key: NavKey) => {
    clearCloseTimer();
    setLocaleOpen(false);
    setOpen(key);
  };

  const closeMenu = useCallback(() => {
    clearCloseTimer();
    setOpen(null);
  }, []);

  const closeAll = useCallback(() => {
    closeMenu();
    setLocaleOpen(false);
  }, [closeMenu]);

  const megaOpen = open && isMega(open) ? open : null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAll();
    };
    const onClick = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        closeAll();
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    document.body.style.overflow = megaOpen ? "hidden" : "";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
      document.body.style.overflow = "";
      clearCloseTimer();
    };
  }, [closeAll, megaOpen]);

  return (
    <>
      {megaOpen && (
        <button
          type="button"
          className="lp-nav-backdrop"
          aria-label="Close menu"
          onClick={closeMenu}
        />
      )}
      <header
        ref={headerRef}
        className={`lp-nav-header${megaOpen ? " is-open" : ""}`}
        onMouseLeave={scheduleClose}
      >
        <nav className="lp-nav">
          <div className="lp-nav-inner">
            <div className="lp-nav-left">
              <Link href="/" className="lp-nav-brand">
                <PostmanLogo size={32} />
              </Link>
              <div className="lp-nav-menu">
                {NAV.map((item) =>
                  item.key ? (
                    <div
                      key={item.label}
                      className={`lp-nav-dropdown${open === item.key ? " open" : ""}${item.key === "Solutions" ? " lp-nav-dropdown-solutions" : ""}`}
                      onMouseEnter={() => openMenu(item.key!)}
                    >
                      <button
                        type="button"
                        className="lp-nav-item"
                        aria-expanded={open === item.key}
                        onClick={() => setOpen(open === item.key ? null : item.key!)}
                      >
                        {item.label}
                        <ChevronDown size={12} strokeWidth={2} />
                      </button>
                      {item.key === "Solutions" && open === "Solutions" && (
                        <div className="lp-nav-flyout" onMouseEnter={clearCloseTimer}>
                          <SolutionsDropdown />
                        </div>
                      )}
                      {item.key === "Product" && open === "Product" && (
                        <div className="lp-nav-flyout lp-nav-flyout-mega" onMouseEnter={clearCloseTimer}>
                          <div className="lp-nav-mega lp-nav-mega-product">
                            <div className="lp-nav-mega-inner">
                              <ProductDropdown />
                            </div>
                          </div>
                        </div>
                      )}
                      {item.key === "Resources" && open === "Resources" && (
                        <div className="lp-nav-flyout lp-nav-flyout-mega" onMouseEnter={clearCloseTimer}>
                          <div className="lp-nav-mega lp-nav-mega-resources">
                            <div className="lp-nav-mega-inner">
                              <ResourcesDropdown />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <Link key={item.label} href={item.href ?? "#"} className="lp-nav-item lp-nav-link">
                      {item.label}
                    </Link>
                  ),
                )}
              </div>
            </div>
            <div className="lp-nav-right">
              <div className={`lp-nav-locale-wrap${localeOpen ? " open" : ""}`}>
                <button
                  type="button"
                  className="lp-nav-locale"
                  aria-label="Language"
                  aria-expanded={localeOpen}
                  aria-haspopup="menu"
                  onClick={() => {
                    closeMenu();
                    setLocaleOpen((prev) => !prev);
                  }}
                >
                  <Globe size={16} strokeWidth={1.75} />
                  <ChevronDown size={12} strokeWidth={2} />
                </button>
                {localeOpen && (
                  <div className="lp-nav-locale-panel" role="menu" aria-label="Language">
                    <p className="lp-nav-locale-heading">Language</p>
                    {LANGUAGES.map((item) => {
                      const selected = language === item.code;
                      return (
                        <button
                          key={item.code}
                          type="button"
                          role="menuitemradio"
                          aria-checked={selected}
                          className={`lp-nav-locale-option${selected ? " is-selected" : ""}`}
                          onClick={() => {
                            setLanguage(item.code);
                            setLocaleOpen(false);
                          }}
                        >
                          {selected ? (
                            <Check size={14} strokeWidth={2.5} className="lp-nav-locale-check" aria-hidden />
                          ) : null}
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              <button type="button" className="lp-nav-btn-ghost lp-nav-contact">
                Contact Sales
              </button>
              <button type="button" className="lp-nav-btn-ghost">
                Sign In
              </button>
              <Link href="/workspace" className="lp-btn-primary lp-nav-cta-primary">
                Sign Up for Free
              </Link>
            </div>
          </div>
        </nav>
      </header>
    </>
  );
}
