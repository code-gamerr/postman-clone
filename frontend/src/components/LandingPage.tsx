"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";
import LogoMarquee from "./LogoMarquee";
import LandingNav from "./landing/LandingNav";
import PostmanHeroLanding from "./PostmanHeroLanding";
import {
  AIEngineerGraphic,
  HexagonGraphic,
} from "./landing/LandingParts";
import LandingFooter from "./landing/LandingFooter";
import SpotlightCard from "./landing/SpotlightCard";
import "../app/landing.css";

function SectionHeader({ label, title, link }: { label: string; title: string; link?: string }) {
  return (
    <div className="lp-sec-header">
      <p className="lp-sec-label">{label}</p>
      <h2 className="lp-sec-title">{title}</h2>
      {link && <span className="lp-sec-link">{link}</span>}
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  desc,
  children,
  glow,
  horizontal,
  stacked,
}: {
  icon?: React.ReactNode;
  title: string;
  desc: string;
  children?: React.ReactNode;
  glow?: "purple" | "orange";
  horizontal?: boolean;
  stacked?: boolean;
}) {
  return (
    <SpotlightCard
      shellClassName="lp-feat-shell"
      innerClassName={`lp-feat-card${glow ? ` glow-${glow}` : ""}${horizontal ? " lp-feat-card-horizontal" : ""}${stacked ? " lp-feat-card-stacked" : ""}`}
    >
      <div className="lp-feat-card-text">
        {icon && <span className="lp-feat-icon">{icon}</span>}
        <h3>{title}</h3>
        <p>{desc}</p>
      </div>
      {children}
    </SpotlightCard>
  );
}

export default function LandingPage() {
  return (
    <>
      <LandingNav />
      <div className="lp-page">
        <PostmanHeroLanding />

      <LogoMarquee />

      {/* AI Engineer */}
      <section className="lp-ai-section">
        <div className="lp-container">
          <SpotlightCard>
            <div className="lp-ai-card-inner">
              <div className="lp-ai-card-content">
                <h2>Meet the AI Engineer</h2>
                <p>
                  Postman&apos;s AI Engineer takes on the work of building, testing, and maintaining APIs
                  across your organization, grounded in the context of every service you already run.
                </p>
                <button type="button" className="lp-btn-primary">Meet the AI Engineer</button>
              </div>
              <AIEngineerGraphic />
            </div>
          </SpotlightCard>
        </div>
      </section>

      {/* For Developers */}
      <section className="lp-section">
        <div className="lp-container">
          <SectionHeader
            label="For Developers"
            title="Build any type of API, mock and match production, and let AI handle the rest."
            link="Learn more →"
          />
          <FeatureCard
            horizontal
            icon={<img src="/icons/postman-agent-mode-icon-2.svg" alt="AI Agent" width="28" height="28" />}
            title="Put Postman AI to work for you"
            desc="Design APIs, set up mocks, generate tests, and implement fixes without leaving Postman. Agent Mode works across your entire workflow."
          >
            <div className="lp-feat-graphic">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://voyager.postman.com/graphics/home/postman-v12-developer-put-postman-ai.png"
                alt="Postman AI running tests and committing results"
                loading="lazy"
              />
            </div>
          </FeatureCard>
          <div className="lp-two-col lp-two-col-uneven">
            <FeatureCard
              stacked
              icon={
                <img
                  src="https://voyager.postman.com/icon/v12/postman-v12-do-more-locally-icon.svg"
                  alt="Local Client"
                  width="40"
                  height="40"
                />
              }
              title="Do more locally in the client"
              desc="Work in Postman on the same branch you're writing code on, with specs, tests, and mocks versioned alongside your code. Run Postman Collection tests in your CI to boost confidence before merge."
            >
              <div className="lp-feat-graphic lp-feat-graphic-stacked">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://voyager.postman.com/graphics/home/postman-v12-developer-work-with-apis.png"
                  alt="Postman local client with collections, mocks, and code editor"
                  loading="lazy"
                />
              </div>
            </FeatureCard>
            <FeatureCard
              stacked
              icon={
                <img
                  src="https://voyager.postman.com/icon/v12/postman-v12-develop-against-production-icon.svg"
                  alt="Protocols"
                  width="40"
                  height="40"
                />
              }
              title="Every protocol in one place"
              desc="Test any API you work with, across HTTP, GraphQL, gRPC, MCP, MQTT, WebSockets, and AI, in a single collection. Automate workflows and run CI tests across protocols without stitching together separate tools."
            >
              <div className="lp-feat-graphic lp-feat-graphic-stacked">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://voyager.postman.com/graphics/home/postman-v12-developer-do-more-locally.png"
                  alt="Postman protocol selector for HTTP, GraphQL, gRPC, and more"
                  loading="lazy"
                />
              </div>
            </FeatureCard>
          </div>
        </div>
      </section>

      {/* For Teams */}
      <section className="lp-section">
        <div className="lp-container">
          <SectionHeader
            label="For Teams"
            title="Keep everything and everyone connected, get actual insights, and never ask 'who owns this?' again."
            link="Learn more →"
          />
          <FeatureCard
            horizontal
            icon={
              <img
                src="https://voyager.postman.com/icon/v12/postman-v12-workspaces-icon.svg"
                alt="Workspaces"
                width="40"
                height="40"
              />
            }
            title="Workspaces that work for you"
            desc="Workspaces now bring specs, collections, mocks, and docs together with expanded access controls, so everyone can work from the same source of truth. New Git-native project workspaces also help keep API changes connected to the same branches and Pull Requests you use to review code."
          >
            <div className="lp-feat-graphic">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://voyager.postman.com/graphics/home/postman-v12-teams-workspaces.png"
                alt="Postman workspaces bringing specs, collections, mocks, and docs together"
                loading="lazy"
              />
            </div>
          </FeatureCard>
          <div className="lp-two-col lp-two-col-uneven">
            <FeatureCard
              stacked
              icon={
                <img
                  src="https://voyager.postman.com/icon/v12/postman-v12-production-insights-icon.svg"
                  alt="Insights"
                  width="40"
                  height="40"
                />
              }
              title="Real insights at your fingertips"
              desc="Gain visibility into API usage, failures, and performance across environments, understanding bottlenecks, real world behavior, and where you need to improve."
            >
              <div className="lp-feat-graphic lp-feat-graphic-stacked">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://voyager.postman.com/graphics/home/postman-v12-teams-production-insights.png"
                  alt="Postman production insights dashboard"
                  loading="lazy"
                />
              </div>
            </FeatureCard>
            <FeatureCard
              stacked
              icon={
                <img
                  src="https://voyager.postman.com/icon/v12/postman-v12-insights.svg"
                  alt="Platform"
                  width="40"
                  height="40"
                />
              }
              title="A platform for every stage of development"
              desc="Teams can now run collections, tests, and mocks from CI and all the way to production, without maintaining separate configurations or test frameworks."
            >
              <div className="lp-feat-graphic lp-feat-graphic-stacked">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://voyager.postman.com/graphics/home/postman-v12-teams-platform-every-stage.png"
                  alt="Postman platform running from CI to production"
                  loading="lazy"
                />
              </div>
            </FeatureCard>
          </div>
        </div>
      </section>

      {/* For Enterprise */}
      <section className="lp-section lp-section-enterprise">
        <div className="lp-container">
          <SectionHeader
            label="For Enterprise"
            title="Understand, distribute, and govern all your APIs, even the ones nobody's documented."
            link="Learn more →"
          />
          <FeatureCard
            horizontal
            icon={
              <img
                src="https://voyager.postman.com/icon/v12/postman-v12-catalog-icon.svg"
                alt="API Catalog"
                width="40"
                height="40"
              />
            }
            title="Catalog all your APIs and services"
            desc="Get a continuous view of every API and service with the API Catalog. It brings data on ownership, specs, tests, CI activity, and production monitoring into one place so you can know what exists and what's actually working."
          >
            <div className="lp-feat-graphic">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://voyager.postman.com/graphics/home/postman-v12-enterprise-catalog-all-your-apis-and-services.png"
                alt="Postman API Catalog showing ownership, specs, tests, and monitoring"
                loading="lazy"
              />
            </div>
          </FeatureCard>
          <div className="lp-two-col lp-two-col-uneven">
            <FeatureCard
              stacked
              icon={
                <img
                  src="https://voyager.postman.com/icon/v12/postman-v12-api-distribution-icon.svg"
                  alt="API Distribution"
                  width="40"
                  height="40"
                />
              }
              title="Dead simple API distribution"
              desc="Publish documentation, workflows, sandboxes, and SDKs through the Private API Network, so everyone can discover the right APIs, integrate them quickly, and avoid breaking changes when things evolve."
            >
              <div className="lp-feat-graphic lp-feat-graphic-stacked">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://voyager.postman.com/graphics/home/postman-v12-enterprise-dead-simple-api-distribution.png"
                  alt="Postman Private API Network for API distribution"
                  loading="lazy"
                />
              </div>
            </FeatureCard>
            <FeatureCard
              stacked
              icon={
                <img
                  src="https://voyager.postman.com/icon/v12/postman-v12-teams-icon.svg"
                  alt="Organizations"
                  width="40"
                  height="40"
                />
              }
              title="Clear boundaries for actual teams"
              desc="Use Organizations to manage teams and access according to your actual org structure. This way teams can work as they need to without confusing access maps or brittle permission models."
            >
              <div className="lp-feat-graphic lp-feat-graphic-stacked">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://voyager.postman.com/graphics/home/postman-v12-enterprise-clear-boundaries-for-actual-teams.png"
                  alt="Postman organizations with clear team boundaries"
                  loading="lazy"
                />
              </div>
            </FeatureCard>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="lp-bottom-cta">
        <div className="lp-container lp-bottom-inner">
          <div>
            <h2>The world&apos;s APIs are built and shipped on Postman.</h2>
            <Link href="/workspace" className="lp-btn-primary lp-btn-lg">Sign Up for Free</Link>
          </div>
          <HexagonGraphic />
        </div>
      </section>

      <LandingFooter />
      </div>
    </>
  );
}
