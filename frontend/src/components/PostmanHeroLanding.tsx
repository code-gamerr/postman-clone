"use client";

import Link from "next/link";

const HERO_VIDEO =
  "https://voyager.postman.com/video/postman-v12-new-postman.mp4";
const STARBURST_MASK =
  "https://voyager.postman.com/icon/starburst-four-point.svg";

export default function PostmanHeroLanding() {
  return (
    <section className="lp-hero">
      <div className="lp-hero-bg" aria-hidden />
      <div className="lp-hero-content">
        <div className="lp-hero-eyebrow-wrap">
          <div className="lp-hero-starburst" aria-hidden>
            <div
              className="lp-hero-starburst-icon"
              style={{
                maskImage: `url(${STARBURST_MASK})`,
                WebkitMaskImage: `url(${STARBURST_MASK})`,
              }}
            />
          </div>
          <p className="lp-hero-eyebrow">A NEW POSTMAN IS HERE</p>
        </div>

        <h1 className="lp-hero-title">The AI-native API Platform</h1>

        <p className="lp-hero-sub">
          Develop, test, manage, and distribute APIs and services. Built for 
          <br />
          engineers. Designed for enterprise scale.
        </p>

        <div className="lp-hero-cta-wrap">
          <Link href="/workspace" className="lp-hero-btn">
            Try the New Postman
          </Link>
        </div>

        <div className="lp-hero-media">
          <div className="lp-hero-video-shell">
            <video
              className="lp-hero-video"
              src={HERO_VIDEO}
              autoPlay
              loop
              muted
              playsInline
              preload="auto"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
