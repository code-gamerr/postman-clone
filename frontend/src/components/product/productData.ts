export type ProductIconName =
  | "activity"
  | "bar-chart-3"
  | "bot"
  | "boxes"
  | "code-2"
  | "cpu"
  | "file-text"
  | "git-branch"
  | "globe"
  | "layout-grid"
  | "leaf"
  | "library"
  | "lock"
  | "play"
  | "plug"
  | "send"
  | "server"
  | "sparkles"
  | "terminal"
  | "webhook";

export type ProductFeature = {
  title: string;
  desc: string;
  icon: ProductIconName;
};

export type ProductPage = {
  slug: string;
  category: string;
  eyebrow: string;
  title: string;
  tagline: string;
  description: string;
  accent: string;
  features: ProductFeature[];
  bullets: string[];
  heroCta?: { label: string; href: string };
  valueSection?: { title: string; items: { title: string; desc: string }[] };
  highlightSection?: { title: string; desc: string };
  capabilitiesSection?: {
    eyebrow: string;
    title: string;
    subtitle: string;
    items: { title: string; desc: string }[];
  };
  testimonial?: { quote: string; author: string };
  resourcesSection?: {
    eyebrow: string;
    title: string;
    items: { title: string; desc: string; href: string; linkLabel: string }[];
  };
  contactSection?: { title: string; desc: string };
};

export const PRODUCT_PAGES: Record<string, ProductPage> = {
  "spec-hub": {
    slug: "spec-hub",
    category: "Design & Build",
    eyebrow: "Design & Build",
    title: "Spec Hub",
    tagline: "Manage every API specification in one place.",
    description:
      "Author, review, and version your API specifications with a single source of truth. Keep OpenAPI, AsyncAPI, and GraphQL specs consistent across every team.",
    accent: "#ff6c37",
    features: [
      { title: "Single source of truth", desc: "Store and version all your specs alongside collections and docs.", icon: "file-text" },
      { title: "Design-first workflow", desc: "Draft specs, gather feedback, and validate before you write code.", icon: "git-branch" },
      { title: "Automatic validation", desc: "Catch breaking changes and standards violations as you edit.", icon: "activity" },
    ],
    bullets: [
      "Import existing OpenAPI, AsyncAPI, and GraphQL specifications",
      "Collaborative editing with inline comments and review",
      "Generate collections, mocks, and docs directly from a spec",
    ],
  },
  workspaces: {
    slug: "workspaces",
    category: "Design & Build",
    eyebrow: "Design & Build",
    title: "Workspaces",
    tagline: "Collaborate with your team in shared spaces.",
    description:
      "Workspaces bring specs, collections, mocks, and docs together with expanded access controls, so everyone can work from the same source of truth.",
    accent: "#ff6c37",
    features: [
      { title: "Team collaboration", desc: "Share collections, environments, and history in real time.", icon: "layout-grid" },
      { title: "Granular access", desc: "Control who can view, edit, and manage every workspace.", icon: "lock" },
      { title: "Git-native projects", desc: "Keep API changes connected to the same branches and PRs.", icon: "git-branch" },
    ],
    bullets: [
      "Personal, team, and public workspace types",
      "Role-based access control for enterprise governance",
      "Activity feed to track every change across the team",
    ],
  },
  "mock-servers": {
    slug: "mock-servers",
    category: "Design & Build",
    eyebrow: "Design & Build",
    title: "Mock Servers",
    tagline: "Simulate API behavior before you build it.",
    description:
      "Create mock servers from your collections and specs to prototype, test, and demo APIs without a live backend.",
    accent: "#ff6c37",
    features: [
      { title: "Instant mocks", desc: "Spin up a mock server from any collection in seconds.", icon: "server" },
      { title: "Dynamic responses", desc: "Return example responses based on requests and variables.", icon: "boxes" },
      { title: "Parallel development", desc: "Let frontend and backend teams build in parallel.", icon: "git-branch" },
    ],
    bullets: [
      "Generate mocks automatically from saved examples",
      "Simulate latency, errors, and edge cases",
      "Share mock URLs with your team and partners",
    ],
  },
  "sdk-generator": {
    slug: "sdk-generator",
    category: "Design & Build",
    eyebrow: "Design & Build",
    title: "SDK Generator",
    tagline: "Generate client SDKs in seconds.",
    description:
      "Turn your API specifications into idiomatic client SDKs across popular languages, so consumers can integrate faster.",
    accent: "#ff6c37",
    features: [
      { title: "Multi-language", desc: "Generate SDKs for TypeScript, Python, Go, Java, and more.", icon: "code-2" },
      { title: "Always in sync", desc: "Regenerate SDKs automatically when your spec changes.", icon: "activity" },
      { title: "Idiomatic code", desc: "Produce clean, typed clients that feel native to each language.", icon: "file-text" },
    ],
    bullets: [
      "Publish SDKs to package registries",
      "Customizable templates for your conventions",
      "Versioned releases tied to your API lifecycle",
    ],
  },
  flows: {
    slug: "flows",
    category: "Design & Build",
    eyebrow: "Design & Build",
    title: "Flows",
    tagline: "Visual workflow documentation your team can run.",
    description:
      "Postman Flows is visual workflow documentation for your APIs — live diagrams your team can inspect, run, debug, and clone, not just read.",
    accent: "#ff6c37",
    heroCta: { label: "Browse Templates", href: "https://www.postman.com/templates/flows/" },
    valueSection: {
      title: "Spend less time explaining and more time shipping",
      items: [
        {
          title: "Actionable, visual docs",
          desc: "Flows gives your team something they can inspect, execute, debug, and clone, not just read.",
        },
        {
          title: "Fast visual onboarding",
          desc: "New developers can open a Flow, execute it against a staging environment, and observe exactly how data moves before they've touched a single line of code.",
        },
        {
          title: "APIs that are AI-ready",
          desc: "Flows wraps your existing and legacy endpoints so every response is clean, typed, and predictable for AI agents to use.",
        },
      ],
    },
    highlightSection: {
      title: "Build your first Flow with a single prompt",
      desc: "See how your APIs connect in minutes. Postman AI reads your collections and generates a working Flow that maps data between steps and handles errors automatically.",
    },
    features: [
      { title: "Visual canvas", desc: "Drag and drop requests to build multi-step workflows.", icon: "git-branch" },
      { title: "Data transformation", desc: "Map, filter, and reshape responses between steps.", icon: "boxes" },
      { title: "No glue code", desc: "Automate processes without writing integration scripts.", icon: "sparkles" },
    ],
    capabilitiesSection: {
      eyebrow: "Capabilities",
      title: "Bring your API workflows to life",
      subtitle: "Flows replaces ambiguity at every stage of the API lifecycle with something everyone can run.",
      items: [
        {
          title: "Turn your APIs into business workflows anyone can follow",
          desc: "Connect blocks, run your workflow, and inspect exactly what each step received and produced in real time. For complex logic, run TypeScript inline on the canvas without leaving Postman.",
        },
        {
          title: "Catch what breaks between endpoints",
          desc: "Define conditional logic from API responses using built-in blocks, then run every scenario across a full range of inputs without building or maintaining separate test infrastructure.",
        },
        {
          title: "Keep your Flows alongside your code",
          desc: "Store Flows in your Git repo alongside collections and environments, allowing you to commit, review, and test Flows like any other code artifact. Use the Postman CLI to run Flows locally in your CI.",
        },
        {
          title: "Composable Flows",
          desc: "Embed Flows inside other Flows as reusable building blocks. Build the logic once and use it everywhere across your most complex multi-step pipelines.",
        },
        {
          title: "Easy to share",
          desc: "Share your Flows and embed them in your developer portal and docs to accelerate onboarding for partners and end users.",
        },
        {
          title: "Run as automations",
          desc: "Turn your visual API workflows into automations that run on a schedule, or as webhooks and MCP servers. Flows run in the Postman Cloud so any external service can call them directly.",
        },
      ],
    },
    testimonial: {
      quote:
        "Flows are a game changer. No custom scripts, no glue code. Just model complex API sequences, view real-time execution, and integrate AI request blocks directly. Save hours and gain confidence in your integration.",
      author: "PayPal Developer Experience Team",
    },
    resourcesSection: {
      eyebrow: "Resources",
      title: "Go deeper on building with Flows",
      items: [
        {
          title: "Flows Template Gallery",
          desc: "Explore our collection of over 100 pre-built Flow templates designed to address common use cases.",
          href: "https://www.postman.com/templates/flows/",
          linkLabel: "Browse templates",
        },
        {
          title: "Flows documentation",
          desc: "Get all the info you need to start building Flows—from creating your first canvas to deploying production workflows to the Postman Cloud.",
          href: "https://learning.postman.com/docs/postman-flows/overview",
          linkLabel: "Read docs",
        },
        {
          title: "Developer's guide to AI-ready APIs",
          desc: "Learn what it takes to build APIs that work reliably for both developers and AI agents.",
          href: "https://voyager.postman.com/pdf/developers-guide-to-ai-ready-apis.pdf",
          linkLabel: "Get guide",
        },
      ],
    },
    contactSection: {
      title: "Learn more about Flows",
      desc: "Chat with a Postman expert to learn how Flows can help your organization accelerate developer onboarding, boost collaboration with your API partners, and scale production workflows across your organization.",
    },
    bullets: [
      "Reuse collections and environments inside flows",
      "Conditional logic and loops for complex automation",
      "Deploy flows to run on a schedule or via webhook",
    ],
  },
  "api-client": {
    slug: "api-client",
    category: "Test & Validate",
    eyebrow: "Test & Validate",
    title: "API Client",
    tagline: "Send API requests across any protocol.",
    description:
      "The Postman API Client lets you build, send, and debug requests across HTTP, GraphQL, gRPC, WebSocket, MQTT, and more — all in one place.",
    accent: "#ff6c37",
    features: [
      { title: "Every protocol", desc: "HTTP, GraphQL, gRPC, WebSocket, MQTT, and AI in one client.", icon: "send" },
      { title: "Rich debugging", desc: "Inspect headers, cookies, timings, and the full response.", icon: "activity" },
      { title: "Scripting & tests", desc: "Add pre-request scripts and tests to every request.", icon: "code-2" },
    ],
    bullets: [
      "Save requests into organized collections",
      "Switch environments and variables instantly",
      "Generate code snippets in dozens of languages",
    ],
  },
  "collection-runner": {
    slug: "collection-runner",
    category: "Test & Validate",
    eyebrow: "Test & Validate",
    title: "Collection Runner",
    tagline: "Automate API testing at scale.",
    description:
      "Run entire collections to execute functional tests, validate responses, and drive data-driven testing across environments.",
    accent: "#ff6c37",
    features: [
      { title: "Automated runs", desc: "Execute collections sequentially with a single click.", icon: "play" },
      { title: "Data-driven", desc: "Iterate over CSV and JSON data files for coverage.", icon: "boxes" },
      { title: "CI ready", desc: "Run the same collections in CI with Newman and the CLI.", icon: "terminal" },
    ],
    bullets: [
      "Detailed pass/fail reports for every request",
      "Schedule runs to monitor APIs continuously",
      "Integrate results into your CI/CD pipeline",
    ],
  },
  monitors: {
    slug: "monitors",
    category: "Test & Validate",
    eyebrow: "Test & Validate",
    title: "Monitors",
    tagline: "Validate performance and uptime.",
    description:
      "Schedule collection runs from the cloud to continuously check your APIs for availability, correctness, and performance.",
    accent: "#ff6c37",
    features: [
      { title: "Scheduled checks", desc: "Run collections on an interval from global regions.", icon: "activity" },
      { title: "Alerting", desc: "Get notified the moment an API breaks or slows down.", icon: "bar-chart-3" },
      { title: "Trends", desc: "Track response times and error rates over time.", icon: "bar-chart-3" },
    ],
    bullets: [
      "Multi-region monitoring for global coverage",
      "Integrations with Slack, PagerDuty, and email",
      "Historical dashboards for every monitored API",
    ],
  },
  webhooks: {
    slug: "webhooks",
    category: "Test & Validate",
    eyebrow: "Test & Validate",
    title: "Webhooks",
    tagline: "Integrate via webhooks with ease.",
    description:
      "Trigger collections and flows from external events, and test incoming webhook payloads without leaving Postman.",
    accent: "#ff6c37",
    features: [
      { title: "Event-driven", desc: "Kick off flows and runs from any external event.", icon: "webhook" },
      { title: "Payload testing", desc: "Capture and inspect incoming webhook requests.", icon: "activity" },
      { title: "Secure delivery", desc: "Validate signatures and secrets on every call.", icon: "lock" },
    ],
    bullets: [
      "Generate unique webhook URLs instantly",
      "Replay captured payloads for debugging",
      "Chain webhooks into automated workflows",
    ],
  },
  "api-catalog": {
    slug: "api-catalog",
    category: "Manage & Operate",
    eyebrow: "Manage & Operate",
    title: "API Catalog",
    tagline: "Discover all your APIs and services.",
    description:
      "Get a continuous view of every API and service with the API Catalog. It brings ownership, specs, tests, CI activity, and monitoring into one place.",
    accent: "#ff6c37",
    features: [
      { title: "Single view", desc: "See every API, its owner, and its status at a glance.", icon: "library" },
      { title: "Ownership", desc: "Know who maintains each service and how to reach them.", icon: "layout-grid" },
      { title: "Live signals", desc: "Surface CI activity and production monitoring in context.", icon: "activity" },
    ],
    bullets: [
      "Automatically index APIs across your organization",
      "Search and filter by team, tag, and lifecycle stage",
      "Spot undocumented and orphaned APIs quickly",
    ],
  },
  insights: {
    slug: "insights",
    category: "Manage & Operate",
    eyebrow: "Manage & Operate",
    title: "Insights",
    tagline: "API analytics and reports at your fingertips.",
    description:
      "Gain visibility into API usage, failures, and performance across environments to understand bottlenecks and where you need to improve.",
    accent: "#ff6c37",
    features: [
      { title: "Usage analytics", desc: "Track calls, consumers, and adoption across APIs.", icon: "bar-chart-3" },
      { title: "Failure insights", desc: "Pinpoint errors and regressions before customers do.", icon: "activity" },
      { title: "Custom reports", desc: "Build dashboards tailored to your team's KPIs.", icon: "file-text" },
    ],
    bullets: [
      "Environment-level breakdowns of behavior",
      "Exportable reports for stakeholders",
      "Real-world signals from production traffic",
    ],
  },
  "whats-new": {
    slug: "whats-new",
    category: "Platform",
    eyebrow: "Platform",
    title: "What's New",
    tagline: "The latest from Postman.",
    description:
      "Explore the newest features, improvements, and releases across the Postman platform, all in one place.",
    accent: "#ff6c37",
    features: [
      { title: "Release notes", desc: "See what shipped in every Postman update.", icon: "file-text" },
      { title: "Feature spotlights", desc: "Deep dives into the newest capabilities.", icon: "sparkles" },
      { title: "Roadmap", desc: "Get a preview of what's coming next.", icon: "git-branch" },
    ],
    bullets: [
      "Subscribe to product update announcements",
      "Try new features as they roll out",
      "Share feedback that shapes the roadmap",
    ],
  },
  security: {
    slug: "security",
    category: "Platform",
    eyebrow: "Platform",
    title: "Security",
    tagline: "Enterprise-grade security for your APIs.",
    description:
      "Protect your API workflows with token scanning, access controls, and governance built into the Postman platform.",
    accent: "#ff6c37",
    features: [
      { title: "Token scanning", desc: "Detect and revoke exposed secrets automatically.", icon: "lock" },
      { title: "Access control", desc: "Enforce SSO, SCIM, and role-based permissions.", icon: "layout-grid" },
      { title: "Governance", desc: "Apply security rules across every API by default.", icon: "activity" },
    ],
    bullets: [
      "SOC 2 Type II and GDPR compliant",
      "Audit logs for every sensitive action",
      "Automated API security warnings",
    ],
  },
  integrations: {
    slug: "integrations",
    category: "Platform",
    eyebrow: "Platform",
    title: "Integrations",
    tagline: "Connect Postman to your toolchain.",
    description:
      "Integrate Postman with the tools you already use — CI/CD, source control, monitoring, and messaging — to fit into any workflow.",
    accent: "#ff6c37",
    features: [
      { title: "CI/CD", desc: "Plug into Jenkins, GitHub Actions, GitLab, and more.", icon: "terminal" },
      { title: "Source control", desc: "Sync collections and specs with your Git provider.", icon: "git-branch" },
      { title: "Notifications", desc: "Send alerts to Slack, Teams, and PagerDuty.", icon: "plug" },
    ],
    bullets: [
      "Dozens of first-party and community integrations",
      "Webhooks and APIs to build your own",
      "Keep Postman in sync with your systems",
    ],
  },
  "api-network": {
    slug: "api-network",
    category: "Explore",
    eyebrow: "Explore",
    title: "Postman API Network",
    tagline: "The world's largest public API hub.",
    description:
      "Discover and integrate thousands of public APIs from leading providers, all documented and ready to use in Postman.",
    accent: "#ff6c37",
    features: [
      { title: "Discover APIs", desc: "Browse thousands of public and partner APIs.", icon: "globe" },
      { title: "Ready to run", desc: "Fork collections and start calling APIs instantly.", icon: "play" },
      { title: "Publish yours", desc: "Share your APIs with millions of developers.", icon: "send" },
    ],
    bullets: [
      "Curated collections from top providers",
      "Private API Network for internal sharing",
      "Search by category, provider, and use case",
    ],
  },
  "mcp-catalog": {
    slug: "mcp-catalog",
    category: "Explore",
    eyebrow: "Explore",
    title: "MCP Server Catalog",
    tagline: "Discover Model Context Protocol servers.",
    description:
      "Browse and connect to MCP servers that let AI agents securely interact with your APIs and tools.",
    accent: "#ff6c37",
    features: [
      { title: "MCP directory", desc: "Find ready-to-use MCP servers for popular tools.", icon: "cpu" },
      { title: "Secure access", desc: "Connect AI agents with scoped, auditable access.", icon: "lock" },
      { title: "One-click connect", desc: "Wire MCP servers into your AI workflows fast.", icon: "plug" },
    ],
    bullets: [
      "Official and community MCP servers",
      "Test MCP tools directly in Postman",
      "Build and publish your own MCP servers",
    ],
  },
  "ai-engineer": {
    slug: "ai-engineer",
    category: "Featured",
    eyebrow: "Featured",
    title: "AI Engineer",
    tagline: "Build, test, and maintain APIs with AI.",
    description:
      "Postman's AI Engineer takes on the work of building, testing, and maintaining APIs across your organization, grounded in the context of every service you already run.",
    accent: "#9333ea",
    features: [
      { title: "Context-aware", desc: "Grounded in every API and service you already run.", icon: "sparkles" },
      { title: "Autonomous work", desc: "Builds, tests, and maintains APIs on your behalf.", icon: "bot" },
      { title: "Org-wide", desc: "Operates across your entire API landscape.", icon: "layout-grid" },
    ],
    bullets: [
      "Generate specs, tests, and fixes automatically",
      "Keep APIs healthy with continuous maintenance",
      "Works alongside your team inside Postman",
    ],
  },
  "agent-mode": {
    slug: "agent-mode",
    category: "Featured",
    eyebrow: "Featured",
    title: "Agent Mode",
    tagline: "Let AI work across your workflow.",
    description:
      "Design APIs, set up mocks, generate tests, and implement fixes without leaving Postman. Agent Mode works across your entire workflow.",
    accent: "#ea580c",
    features: [
      { title: "End-to-end", desc: "Design, mock, test, and fix from a single prompt.", icon: "bot" },
      { title: "In-context", desc: "Works directly on your collections and specs.", icon: "sparkles" },
      { title: "Hands-off", desc: "Automate repetitive API work across the lifecycle.", icon: "git-branch" },
    ],
    bullets: [
      "Natural-language control over your APIs",
      "Generates and runs tests automatically",
      "Implements fixes and commits results",
    ],
  },
  "postman-cli": {
    slug: "postman-cli",
    category: "Featured",
    eyebrow: "Featured",
    title: "Postman CLI",
    tagline: "Run collections from the command line.",
    description:
      "Automate Postman from your terminal and CI pipelines. Run collections, tests, and governance checks anywhere your code runs.",
    accent: "#ca8a04",
    features: [
      { title: "CI/CD native", desc: "Run collections and tests in any pipeline.", icon: "terminal" },
      { title: "Governance", desc: "Enforce API standards on every commit.", icon: "activity" },
      { title: "Secure auth", desc: "Sign in with API keys scoped to your team.", icon: "lock" },
    ],
    bullets: [
      "Single binary that installs in seconds",
      "Publish run results back to Postman",
      "Fail builds on failing API tests",
    ],
  },
  "mcp-server": {
    slug: "mcp-server",
    category: "Featured",
    eyebrow: "Featured",
    title: "Postman MCP Server",
    tagline: "Connect AI tools to Postman.",
    description:
      "Expose your Postman collections and APIs to AI agents through the Model Context Protocol, so assistants can act on your APIs safely.",
    accent: "#7c3aed",
    features: [
      { title: "AI-ready", desc: "Let assistants call your APIs through MCP.", icon: "cpu" },
      { title: "Scoped access", desc: "Grant agents only the permissions they need.", icon: "lock" },
      { title: "Plug and play", desc: "Connect to any MCP-compatible AI client.", icon: "plug" },
    ],
    bullets: [
      "Turn collections into MCP tools instantly",
      "Audit every action an agent takes",
      "Works with popular AI assistants",
    ],
  },
  "astro-ai": {
    slug: "astro-ai",
    category: "More from Postman",
    eyebrow: "More from Postman",
    title: "Astro AI",
    tagline: "Manage and control AI agents in production.",
    description:
      "Astro AI helps you deploy, observe, and govern AI agents that interact with your APIs and services in production.",
    accent: "#7c3aed",
    features: [
      { title: "Agent control", desc: "Manage AI agents across your production stack.", icon: "bot" },
      { title: "Observability", desc: "Monitor agent behavior and API usage in real time.", icon: "bar-chart-3" },
      { title: "Governance", desc: "Set guardrails and policies for autonomous agents.", icon: "lock" },
    ],
    bullets: [
      "Deploy agents with confidence",
      "Trace every agent-to-API interaction",
      "Enforce limits and safety policies",
    ],
  },
  fern: {
    slug: "fern",
    category: "More from Postman",
    eyebrow: "More from Postman",
    title: "Fern",
    tagline: "Instantly generate API docs and SDKs.",
    description:
      "Fern turns your API definitions into beautiful documentation and idiomatic SDKs, keeping everything in sync with your source of truth.",
    accent: "#16a34a",
    features: [
      { title: "Docs", desc: "Publish polished, always-current API docs.", icon: "file-text" },
      { title: "SDKs", desc: "Generate typed clients in every major language.", icon: "code-2" },
      { title: "In sync", desc: "Regenerate outputs whenever your API changes.", icon: "leaf" },
    ],
    bullets: [
      "Single definition drives docs and SDKs",
      "Customizable branding and themes",
      "Versioned releases tied to your API",
    ],
  },
};

export const PRODUCT_SLUGS = Object.keys(PRODUCT_PAGES);
