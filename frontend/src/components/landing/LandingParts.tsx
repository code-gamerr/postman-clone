"use client";

import { Settings, Sparkles } from "lucide-react";

export function HeroAppMockup() {
  return (
    <div className="lp-hero-video-wrap">
      <div className="lp-hero-video-glow" aria-hidden />
      <video
        className="lp-hero-video"
        src="https://voyager.postman.com/video/postman-v12-new-postman.mp4"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
      />
    </div>
  );
}

export function AIEngineerGraphic() {
  return (
    <div className="lp-ai-graphic" aria-hidden>
      <img src="/postman-ai-engineer-symbol-homepage-2026-06-02-1023.svg" alt="AI Engineer" style={{ width: '100%', maxWidth: '280px', filter: 'drop-shadow(0 0 24px rgba(124, 58, 237, 0.4))' }} />
    </div>
  );
}

export function AITestsMockup() {
  const tests = [
    "Status code is 2xx", "Response time is less than 1200ms",
    "Content type is application/json", "Product IDs are unique",
    "Response matches product array schema",
  ];
  return (
    <div className="lp-white-mock">
      <div className="lp-ai-prompt">
        <span className="lp-tag-get">GET Add as Context</span>
        <p>Run all tests and commit results to Git</p>
        <div className="lp-ai-prompt-bar">
          <Settings size={12} />
          <span>Auto ▾</span>
          <button type="button" className="lp-ai-send">↵</button>
        </div>
      </div>
      <div className="lp-test-panel">
        <div className="lp-test-head">Products / Get All Products</div>
        {tests.map((t) => (
          <div key={t} className="lp-test-row">
            <span className="lp-badge-pass">PASS</span>
            <span>{t}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function LocalClientMockup() {
  return (
    <div className="lp-white-mock lp-local-mock">
      <div className="lp-local-side">
        <div className="lp-local-heading">COLLECTIONS</div>
        <div className="lp-local-heading">ENVIRONMENTS</div>
        <div className="lp-local-heading">MOCKS</div>
        <div className="lp-local-folder">Local_Mock1</div>
        <div className="lp-local-req get">GET /users</div>
        <div className="lp-local-req post">POST /users/login</div>
        <div className="lp-local-req del">DEL /users/:id</div>
      </div>
      <div className="lp-local-code">
        <div className="lp-local-search">fleet-enterprise-monorepo</div>
        <code>&apos;http://localhost:3001/users&apos;).replace(/\/\$/, &apos;&apos;)</code>
      </div>
    </div>
  );
}

export function ProtocolMockup() {
  const items = ["HTTP", "GraphQL", "AI", "MCP", "gRPC", "WebSocket", "Socket.IO", "MQTT"];
  return (
    <div className="lp-white-mock lp-protocol-mock">
      {items.map((p) => (
        <div key={p} className={`lp-protocol-item${p === "AI" ? " active" : ""}`}>
          <span className="lp-protocol-dot" />
          {p}
        </div>
      ))}
    </div>
  );
}

export function WorkspacesMockup() {
  return (
    <div className="lp-white-mock lp-ws-mock">
      <div className="lp-ws-side">
        <div className="lp-local-heading">COLLECTIONS</div>
        <div className="lp-ws-item">Orders API</div>
        <div className="lp-ws-req">POST Create Order</div>
        <div className="lp-ws-req">GET Lists Order</div>
        <div className="lp-local-heading">SPECS</div>
        <div className="lp-local-heading">LOCAL MOCKS</div>
      </div>
      <div className="lp-ws-editor">
        <pre>{`openapi: 3.0.0
info:
  title: Orders API
  version: 1.0.0`}</pre>
      </div>
    </div>
  );
}

export function InsightsMockup() {
  return (
    <div className="lp-white-mock lp-insights-mock">
      <div className="lp-insight-stats">
        {[
          { l: "Errors", v: "93.6M" },
          { l: "Endpoints", v: "435.7K" },
          { l: "Total Requests", v: "8.7B" },
        ].map((s) => (
          <div key={s.l} className="lp-insight-stat">
            <div className="lp-insight-val">{s.v}</div>
            <div className="lp-insight-lbl">{s.l}</div>
          </div>
        ))}
      </div>
      <div className="lp-insight-table">
        {["GET /api/users", "POST /api/orders", "GET /api/products"].map((e) => (
          <div key={e} className="lp-insight-row">{e}</div>
        ))}
      </div>
    </div>
  );
}

export function CLIMockup() {
  return (
    <div className="lp-cli-mock">
      <div className="lp-cli-line"><span className="lp-cli-prompt">$</span> postman performance run</div>
      <div className="lp-cli-bar"><div className="lp-cli-progress" style={{ width: "12%" }} /></div>
      <div className="lp-cli-stats">
        <span>RPS: 42</span><span>Errors: <em>3</em></span><span>Avg: 245ms</span>
      </div>
    </div>
  );
}

export function CatalogTableMockup() {
  const rows = [
    { n: "email-service", s: "Passing", r: "92.8%", o: "Arvind P" },
    { n: "eco-service", s: "Failing", r: "12.5%", o: "Stacy R" },
    { n: "product-service", s: "Passing", r: "98.1%", o: "@eCom-eng" },
  ];
  return (
    <div className="lp-white-mock lp-catalog-mock">
      <div className="lp-catalog-title">API CATALOG</div>
      <table>
        <thead>
          <tr><th>Project Name</th><th>Status</th><th>Error Rate</th><th>Owner</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.n}>
              <td>{r.n}</td>
              <td><span className={r.s === "Passing" ? "lp-badge-pass" : "lp-badge-fail"}>{r.s}</span></td>
              <td>Pass rate {r.r}</td>
              <td>{r.o}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function HexagonGraphic() {
  return (
    <div className="lp-hex-graphic" aria-hidden style={{ display: 'flex', justifyContent: 'center' }}>
      <img src="/postman-v12-world.svg" alt="Postman World graphic" style={{ width: '100%', maxWidth: '400px' }} />
    </div>
  );
}
