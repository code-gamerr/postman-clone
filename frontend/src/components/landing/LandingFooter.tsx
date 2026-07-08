import Link from "next/link";
import { ChevronDown } from "lucide-react";
import PostmanLogo from "../PostmanLogo";

const FOOTER = [
  { title: "Product", links: ["Postman Overview", "Enterprise", "Spec Hub", "Flows", "Agent Mode", "API Catalog", "Fern", "Postman CLI", "Integrations", "Workspaces", "Plans and Pricing"] },
  { title: "API Network", links: ["App Security", "Artificial Intelligence", "Communication", "Data Analytics", "Database", "Developer Productivity", "DevOps", "E-Commerce", "Financial Services", "Payments", "Travel"] },
  { title: "Resources", links: ["Postman Docs", "Academy", "Community", "Templates", "Intergalactic", "Videos", "MCP Servers"] },
  { title: "Legal and Security", links: ["Legal Terms Hub", "Terms of Service", "Postman Product Terms", "Security", "Website Terms of Use"] },
  { title: "Company", links: ["About", "Careers and Culture", "Contact Us", "Partner Program", "Customer Stories", "Press and Media", "Events"] },
];

export default function LandingFooter() {
  return (
    <footer className="lp-footer">
      <div className="lp-footer-inner">
        <div className="lp-footer-brand">
          <PostmanLogo size={48} />
          <span className="lp-footer-logo-text">POSTMAN</span>
        </div>
        <div className="lp-footer-cols">
          {FOOTER.map((col) => (
            <div key={col.title} className="lp-footer-col">
              <h4>{col.title}</h4>
              {col.links.map((l) => (
                <span key={l}>{l}</span>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="lp-footer-mid">
        <button type="button" className="lp-footer-lang">
          <span>🌐</span> English <ChevronDown size={12} />
        </button>
        <div className="lp-footer-social">
          {["X", "LinkedIn", "GitHub", "YouTube", "Instagram", "Discord"].map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
      </div>
      <div className="lp-footer-bottom">
        <Link href="/workspace" className="lp-footer-dl">Download Postman</Link>
        <div className="lp-footer-legal">
          <span>Cookie Preferences</span>
          <span>Privacy Policy</span>
        </div>
        <p>© 2026 Postman, Inc.</p>
      </div>
    </footer>
  );
}
