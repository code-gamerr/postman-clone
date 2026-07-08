"use client";

import Link from "next/link";
import {
  Activity,
  BarChart3,
  Bot,
  Code2,
  Cpu,
  FileText,
  GitBranch,
  LayoutGrid,
  Leaf,
  Library,
  Play,
  Send,
  Server,
  Sparkles,
  Terminal,
  Webhook,
  type LucideIcon,
} from "lucide-react";

type MenuLink = { label: string; href?: string; external?: boolean };
type MenuColumn = { title: string; links: MenuLink[] };

type ProductItem = {
  label: string;
  desc: string;
  icon: LucideIcon;
  href?: string;
};

const PRODUCT_ICON_COLS: { title: string; items: ProductItem[] }[] = [
  {
    title: "Design & Build",
    items: [
      { label: "Spec Hub", desc: "Manage specifications", icon: FileText, href: "/product/spec-hub" },
      { label: "Workspaces", desc: "Collaborate with teams", icon: LayoutGrid, href: "/product/workspaces" },
      { label: "Mock Servers", desc: "Simulate API behavior", icon: Server, href: "/product/mock-servers" },
      { label: "SDK Generator", desc: "Generate client SDKs", icon: Code2, href: "/product/sdk-generator" },
      { label: "Flows", desc: "Build API workflows", icon: GitBranch, href: "/product/flows" },
    ],
  },
  {
    title: "Test & Validate",
    items: [
      { label: "API Client", desc: "Send API requests", icon: Send, href: "/product/api-client" },
      { label: "Collection Runner", desc: "Automate API testing", icon: Play, href: "/product/collection-runner" },
      { label: "Monitors", desc: "Validate performance", icon: Activity, href: "/product/monitors" },
      { label: "Webhooks", desc: "Integrate via webhooks", icon: Webhook, href: "/product/webhooks" },
    ],
  },
  {
    title: "Manage & Operate",
    items: [
      { label: "API Catalog", desc: "Discover all your APIs", icon: Library, href: "/product/api-catalog" },
      { label: "Insights", desc: "API analytics and reports", icon: BarChart3, href: "/product/insights" },
    ],
  },
];

const PRODUCT_PLATFORM: { label: string; href: string }[] = [
  { label: "What's New", href: "/product/whats-new" },
  { label: "Security", href: "/product/security" },
  { label: "Integrations", href: "/product/integrations" },
];
const PRODUCT_EXPLORE: { label: string; href: string }[] = [
  { label: "Postman API Network", href: "/product/api-network" },
  { label: "MCP Server Catalog", href: "/product/mcp-catalog" },
];

const PRODUCT_MORE = [
  {
    label: "Astro AI",
    desc: "Manage and control AI agents in production",
    icon: Sparkles,
    iconColor: "#7c3aed",
    iconBg: "#ede9fe",
    href: "/product/astro-ai",
  },
  {
    label: "Fern",
    desc: "Instantly generate API docs and SDKs",
    icon: Leaf,
    iconColor: "#16a34a",
    iconBg: "#dcfce7",
    href: "/product/fern",
  },
];

const PRODUCT_FEATURED = [
  {
    label: "AI Engineer",
    desc: "Build, test, and maintain APIs with AI.",
    icon: Sparkles,
    bg: "#f3e8ff",
    color: "#9333ea",
    href: "/product/ai-engineer",
  },
  {
    label: "Agent Mode",
    desc: "Let AI work across your workflow.",
    icon: Bot,
    bg: "#ffedd5",
    color: "#ea580c",
    href: "/product/agent-mode",
  },
  {
    label: "Postman CLI",
    desc: "Run collections from the command line.",
    icon: Terminal,
    bg: "#fef9c3",
    color: "#ca8a04",
    href: "/product/postman-cli",
  },
  {
    label: "Postman MCP Server",
    desc: "Connect AI tools to Postman.",
    icon: Cpu,
    bg: "#ede9fe",
    color: "#7c3aed",
    href: "/product/mcp-server",
  },
];

export const SOLUTIONS_ITEMS = [
  { title: "API Governance", desc: "Enforce API standards at scale." },
  { title: "Partner API Management", desc: "Onboard partners in days, not months." },
  { title: "API Lifecycle Management", desc: "Run every stage as one connected system." },
  { title: "SDLC Automation", desc: "Embed quality into every delivery stage." },
];

export const RESOURCES_COLUMNS: MenuColumn[] = [
  {
    title: "Learn",
    links: [
      { label: "Learning Hub" },
      { label: "Docs" },
      { label: "Enterprise Onboarding" },
      { label: "Postman Academy" },
      { label: "Templates" },
      { label: "Customer Stories" },
      { label: "Postman Best Practices" },
    ],
  },
  {
    title: "Connect",
    links: [
      { label: "Community" },
      { label: "Events" },
      { label: "Discord" },
      { label: "Postman MCP Server" },
    ],
  },
  {
    title: "Get Support",
    links: [
      { label: "Support Center" },
      { label: "Release Notes" },
      { label: "Postman Status" },
      { label: "Security" },
    ],
  },
  {
    title: "Postman",
    links: [
      { label: "Blog" },
      { label: "Press and Media" },
      { label: "About Postman" },
    ],
  },
];

function ProductRichItem({ item }: { item: ProductItem }) {
  const Icon = item.icon;
  const inner = (
    <>
      <span className="lp-product-item-icon">
        <Icon size={16} strokeWidth={1.75} />
      </span>
      <span className="lp-product-item-text">
        <span className="lp-product-item-title">{item.label}</span>
        <span className="lp-product-item-desc">{item.desc}</span>
      </span>
    </>
  );
  if (item.href) {
    return (
      <Link href={item.href} className="lp-product-item">
        {inner}
      </Link>
    );
  }
  return (
    <button type="button" className="lp-product-item">
      {inner}
    </button>
  );
}

function MenuLinkItem({ link }: { link: MenuLink }) {
  const className = "lp-nav-menu-link";
  if (link.href) {
    if (link.href.startsWith("http")) {
      return (
        <a className={className} href={link.href} target="_blank" rel="noreferrer">
          {link.label}
        </a>
      );
    }
    return (
      <Link className={className} href={link.href}>
        {link.label}
      </Link>
    );
  }
  return (
    <button type="button" className={className}>
      {link.label}
      {link.external && <span className="lp-nav-ext">↗</span>}
    </button>
  );
}

export function ProductDropdown() {
  return (
    <div className="lp-product-menu">
      <div className="lp-product-body">
        <div className="lp-product-left">
          <div className="lp-product-top">
            <div className="lp-product-icon-cols">
              {PRODUCT_ICON_COLS.map((col) => (
                <div key={col.title} className="lp-product-col">
                  <p className="lp-product-heading">{col.title}</p>
                  {col.items.map((item) => (
                    <ProductRichItem key={item.label} item={item} />
                  ))}
                </div>
              ))}
            </div>

            <div className="lp-product-platform">
              <p className="lp-product-heading">Platform</p>
              {PRODUCT_PLATFORM.map((item) => (
                <Link key={item.label} href={item.href} className="lp-product-plain-link">
                  {item.label}
                </Link>
              ))}
              <p className="lp-product-heading lp-product-heading-spaced">Explore</p>
              {PRODUCT_EXPLORE.map((item) => (
                <Link key={item.label} href={item.href} className="lp-product-plain-link">
                  {item.label}
                </Link>
              ))}
              <a
                className="lp-product-download"
                href="https://www.postman.com/downloads/"
                target="_blank"
                rel="noreferrer"
              >
                Download Postman
                <span aria-hidden>→</span>
              </a>
            </div>
          </div>

          <div className="lp-product-featured">
            {PRODUCT_FEATURED.map(({ label, desc, icon: Icon, bg, color, href }) => (
              <Link key={label} href={href} className="lp-product-feature-card" style={{ background: bg }}>
                <span className="lp-product-feature-icon" style={{ color }}>
                  <Icon size={18} strokeWidth={1.75} />
                </span>
                <span className="lp-product-feature-title">{label}</span>
                <span className="lp-product-feature-desc">{desc}</span>
              </Link>
            ))}
          </div>
        </div>

        <aside className="lp-product-more-sidebar">
          <p className="lp-product-heading">More from Postman</p>
          {PRODUCT_MORE.map(({ label, desc, icon: Icon, iconColor, iconBg, href }) => (
            <Link key={label} href={href} className="lp-product-more-item">
              <span className="lp-product-more-icon" style={{ background: iconBg, color: iconColor }}>
                <Icon size={16} strokeWidth={1.75} />
              </span>
              <span className="lp-product-more-text">
                <span className="lp-product-more-title">
                  {label}
                  <span className="lp-nav-ext">↗</span>
                </span>
                <span className="lp-product-more-desc">{desc}</span>
              </span>
            </Link>
          ))}
        </aside>
      </div>
    </div>
  );
}

export function SolutionsDropdown() {
  return (
    <div className="lp-nav-panel lp-nav-panel-solutions">
      {SOLUTIONS_ITEMS.map((item) => (
        <button key={item.title} type="button" className="lp-nav-solution-item">
          <span className="lp-nav-solution-title">{item.title}</span>
          <span className="lp-nav-solution-desc">{item.desc}</span>
        </button>
      ))}
    </div>
  );
}

export function ResourcesDropdown() {
  return (
    <div className="lp-nav-panel lp-nav-panel-resources">
      {RESOURCES_COLUMNS.map((col) => (
        <div key={col.title} className="lp-nav-panel-col">
          <p className="lp-nav-panel-heading">{col.title}</p>
          {col.links.map((link) => (
            <MenuLinkItem key={link.label} link={link} />
          ))}
        </div>
      ))}
    </div>
  );
}
