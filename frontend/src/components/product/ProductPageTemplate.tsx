"use client";

import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bot,
  Boxes,
  Code2,
  Cpu,
  FileText,
  GitBranch,
  Globe,
  LayoutGrid,
  Leaf,
  Library,
  Lock,
  Play,
  Plug,
  Send,
  Server,
  Sparkles,
  Terminal,
  Webhook,
  type LucideIcon,
} from "lucide-react";
import LandingNav from "../landing/LandingNav";
import LandingFooter from "../landing/LandingFooter";
import SpotlightCard from "../landing/SpotlightCard";
import type { ProductIconName, ProductPage } from "./productData";
import "../../app/landing.css";

const PRODUCT_ICONS: Record<ProductIconName, LucideIcon> = {
  activity: Activity,
  "bar-chart-3": BarChart3,
  bot: Bot,
  boxes: Boxes,
  "code-2": Code2,
  cpu: Cpu,
  "file-text": FileText,
  "git-branch": GitBranch,
  globe: Globe,
  "layout-grid": LayoutGrid,
  leaf: Leaf,
  library: Library,
  lock: Lock,
  play: Play,
  plug: Plug,
  send: Send,
  server: Server,
  sparkles: Sparkles,
  terminal: Terminal,
  webhook: Webhook,
};

function ExternalOrInternalLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  if (href.startsWith("http")) {
    return (
      <a href={href} className={className} target="_blank" rel="noreferrer">
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

export default function ProductPageTemplate({ page }: { page: ProductPage }) {
  const isRich = Boolean(page.valueSection);

  return (
    <>
      <LandingNav />
      <div className="lp-page">
        <section className="lp-section lp-product-hero-section">
          <div className="lp-container">
            <div className="lp-product-hero">
              <p className="lp-sec-label">{page.eyebrow}</p>
              <h1 className="lp-product-hero-title">{page.title}</h1>
              <p className="lp-product-hero-tagline">{page.tagline}</p>
              <p className="lp-product-hero-desc">{page.description}</p>
              <div className="lp-product-hero-cta">
                {page.heroCta ? (
                  <ExternalOrInternalLink href={page.heroCta.href} className="lp-btn-primary lp-btn-lg">
                    {page.heroCta.label}
                  </ExternalOrInternalLink>
                ) : (
                  <Link href="/workspace" className="lp-btn-primary lp-btn-lg">
                    Get started
                  </Link>
                )}
                <Link href="/" className="lp-product-hero-link">
                  Back to home <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {isRich ? (
          <>
            {page.valueSection && (
              <section className="lp-section lp-product-value-section">
                <div className="lp-container">
                  <h2 className="lp-product-section-title">{page.valueSection.title}</h2>
                  <div className="lp-product-value-grid">
                    {page.valueSection.items.map((item) => (
                      <SpotlightCard
                        key={item.title}
                        shellClassName="lp-feat-shell"
                        innerClassName="lp-feat-card lp-product-feat"
                      >
                        <h3>{item.title}</h3>
                        <p>{item.desc}</p>
                      </SpotlightCard>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {page.highlightSection && (
              <section className="lp-section lp-product-highlight-section">
                <div className="lp-container">
                  <div className="lp-product-highlight">
                    <h2>{page.highlightSection.title}</h2>
                    <p>{page.highlightSection.desc}</p>
                  </div>
                </div>
              </section>
            )}

            {page.capabilitiesSection && (
              <section className="lp-section lp-product-capabilities-section">
                <div className="lp-container">
                  <p className="lp-product-eyebrow">{page.capabilitiesSection.eyebrow}</p>
                  <h2 className="lp-product-section-title">{page.capabilitiesSection.title}</h2>
                  <p className="lp-product-section-sub">{page.capabilitiesSection.subtitle}</p>
                  <div className="lp-product-capabilities-grid">
                    {page.capabilitiesSection.items.map((item) => (
                      <div key={item.title} className="lp-product-capability">
                        <h3>{item.title}</h3>
                        <p>{item.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {page.testimonial && (
              <section className="lp-section lp-product-testimonial-section">
                <div className="lp-container">
                  <blockquote className="lp-product-testimonial">
                    <p>&ldquo;{page.testimonial.quote}&rdquo;</p>
                    <footer>— {page.testimonial.author}</footer>
                  </blockquote>
                </div>
              </section>
            )}

            {page.resourcesSection && (
              <section className="lp-section lp-product-resources-section">
                <div className="lp-container">
                  <p className="lp-product-eyebrow">{page.resourcesSection.eyebrow}</p>
                  <h2 className="lp-product-section-title">{page.resourcesSection.title}</h2>
                  <div className="lp-product-resources-grid">
                    {page.resourcesSection.items.map((item) => (
                      <div key={item.title} className="lp-product-resource-card">
                        <h3>{item.title}</h3>
                        <p>{item.desc}</p>
                        <ExternalOrInternalLink href={item.href} className="lp-product-resource-link">
                          {item.linkLabel} <ArrowRight size={14} />
                        </ExternalOrInternalLink>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {page.contactSection && (
              <section className="lp-section lp-product-contact-section">
                <div className="lp-container">
                  <div className="lp-product-contact">
                    <h2>{page.contactSection.title}</h2>
                    <p>{page.contactSection.desc}</p>
                    <button type="button" className="lp-btn-primary lp-btn-lg">
                      Contact Sales
                    </button>
                  </div>
                </div>
              </section>
            )}
          </>
        ) : (
          <>
            <section className="lp-section lp-product-features-section">
              <div className="lp-container">
                <div className="lp-product-feature-grid">
                  {page.features.map((feature) => {
                    const Icon = PRODUCT_ICONS[feature.icon];
                    return (
                      <SpotlightCard
                        key={feature.title}
                        shellClassName="lp-feat-shell"
                        innerClassName="lp-feat-card lp-product-feat"
                      >
                        <span className="lp-product-feat-icon" style={{ color: page.accent }}>
                          <Icon size={22} strokeWidth={1.75} />
                        </span>
                        <h3>{feature.title}</h3>
                        <p>{feature.desc}</p>
                      </SpotlightCard>
                    );
                  })}
                </div>
              </div>
            </section>

            <section className="lp-section lp-product-detail-section">
              <div className="lp-container">
                <div className="lp-product-detail">
                  <div className="lp-product-detail-text">
                    <h2>Everything you need from {page.title}</h2>
                    <ul className="lp-product-bullets">
                      {page.bullets.map((bullet) => (
                        <li key={bullet}>{bullet}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="lp-product-detail-card" style={{ ["--accent" as string]: page.accent }}>
                    <span className="lp-product-detail-badge">{page.category}</span>
                    <p className="lp-product-detail-quote">{page.tagline}</p>
                    <Link href="/workspace" className="lp-btn-primary">
                      Try it now
                    </Link>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        <section className="lp-bottom-cta">
          <div className="lp-container lp-bottom-inner">
            <div>
              <h2>
                {page.slug === "flows"
                  ? "Broken collaboration leads to broken APIs."
                  : "The world's APIs are built and shipped on Postman."}
              </h2>
              {page.slug === "flows" ? (
                <p className="lp-product-bottom-sub">
                  Ninety-three percent of API teams still face collaboration blockers. The 2025 State of the API
                  report reveals how you can unlock the productivity gains that API-first promises.
                </p>
              ) : null}
              <ExternalOrInternalLink
                href={page.slug === "flows" ? "https://www.postman.com/state-of-api/2025/" : "/workspace"}
                className="lp-btn-primary lp-btn-lg"
              >
                {page.slug === "flows" ? "Read the Report" : "Sign Up for Free"}
              </ExternalOrInternalLink>
            </div>
          </div>
        </section>

        <LandingFooter />
      </div>
    </>
  );
}
