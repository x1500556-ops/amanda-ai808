import type { Pillar, PillarDomain } from "../types";

export const CORE_IOP_PILLARS: Pillar[] = [
  {
    id: "pillar-1",
    number: 1,
    code: "IOP-01",
    title: "HOOLULU Intake Stream",
    domain: "Core IOP",
    summary: "Single-capture mobile intake converting voice notes, links, and rough goals into clean creation briefs.",
    license: "MIT",
    linkedAgentId: "cue-01",
    gasHandler: "handleHooluluIntake",
    triggerType: "chat",
  },
  {
    id: "pillar-2",
    number: 2,
    code: "IOP-02",
    title: "HiAi-808 Routing Layer",
    domain: "Core IOP",
    summary: "Assigns the right Cue agent, pillar context, and output mode to each incoming creator prompt.",
    license: "MIT",
    linkedAgentId: "cue-03",
    gasHandler: "routeHiAiRequest",
    triggerType: "chat",
  },
  {
    id: "pillar-3",
    number: 3,
    code: "IOP-03",
    title: "RSIS808 Spec Engine",
    domain: "Core IOP",
    summary: "Structures goals into explicit JSON contracts, module boundaries, and reusable templates.",
    license: "Apache-2.0",
    linkedAgentId: "cue-04",
    gasHandler: "compileRsisSpec",
    triggerType: "manual",
  },
  {
    id: "pillar-4",
    number: 4,
    code: "IOP-04",
    title: "REA Execution Loop",
    domain: "Core IOP",
    summary: "Reasons over specs, drafts real deliverables, and performs iterative quality checks before publishing.",
    license: "MIT",
    linkedAgentId: "cue-14",
    gasHandler: "runReaVerification",
    triggerType: "manual",
  },
  {
    id: "pillar-5",
    number: 5,
    code: "IOP-05",
    title: "MCP + CLI-HUB + RDM Mesh",
    domain: "Core IOP",
    summary: "Connects typed tool schemas, shell commands, and portable JSON data models into one clean surface.",
    license: "Apache-2.0",
    linkedAgentId: "cue-09",
    gasHandler: "dispatchMeshBridge",
    triggerType: "webhook",
  },
  {
    id: "pillar-6",
    number: 6,
    code: "IOP-06",
    title: "Artifact & Integrity Vault",
    domain: "Core IOP",
    summary: "Packages built outputs with SHA-256 verification digests, SPDX license headers, and export targets.",
    license: "MIT",
    linkedAgentId: "cue-15",
    gasHandler: "sealArtifactDigest",
    triggerType: "manual",
  },
  {
    id: "pillar-7",
    number: 7,
    code: "IOP-07",
    title: "QR Distribution & Founder Gate",
    domain: "Core IOP",
    summary: "Turns verified artifacts into scannable QR launches flowing from free demo to paid founder offers.",
    license: "MIT",
    linkedAgentId: "cue-18",
    gasHandler: "publishQrGate",
    triggerType: "manual",
  },
  {
    id: "pillar-8",
    number: 8,
    code: "IOP-08",
    title: "Brain² Agent Playground",
    domain: "Core IOP",
    summary: "Standalone 8th IOP pillar for rapid multi-agent prototyping, modular pillar forging, and live BYOX GAS sandbox runs.",
    license: "MIT",
    linkedAgentId: "cue-02",
    gasHandler: "openBrain2Playground",
    triggerType: "chat",
    isStandaloneIop8: true,
  },
];

interface DomainSeed {
  domain: PillarDomain;
  prefix: string;
  start: number;
  end: number;
  agentIds: string[];
  license: "MIT" | "Apache-2.0" | "CC0-1.0";
  topics: string[];
  actions: string[];
}

const DOMAIN_SEEDS: DomainSeed[] = [
  {
    domain: "Agent Orchestration",
    prefix: "AGT",
    start: 9,
    end: 38,
    agentIds: ["cue-02", "cue-03", "cue-04"],
    license: "MIT",
    topics: [
      "Intent Classifier",
      "Multi-Cue Handoff",
      "Context Window Slicer",
      "Retry Policy Guard",
      "Prompt Variant Matrix",
      "Structured Output Gate",
      "Persona Registry",
      "Memory Snapshot",
      "Task Decomposition",
      "Parallel Fan-Out",
      "Draft Critique Loop",
      "Token Budget Guard",
      "Decision Rubric Node",
      "Voice Turn Router",
      "Mobile Command Parser",
    ],
    actions: [
      "Router",
      "Composer",
      "Supervisor",
      "Planner",
      "Validator",
      "Relay",
    ],
  },
  {
    domain: "Knowledge & Obsidian",
    prefix: "OBS",
    start: 39,
    end: 68,
    agentIds: ["cue-05", "cue-06"],
    license: "CC0-1.0",
    topics: [
      "Daily Capture Note",
      "Map of Content Index",
      "YAML Frontmatter",
      "Wikilink Graph Bridge",
      "Voice Memo Transcript",
      "Research Digest",
      "Project Brief Card",
      "Decision Log Entry",
      "Atomic Concept Note",
      "Reading Highlights",
      "Meeting Action Table",
      "Weekly Review Rollup",
      "Snippet Reference",
      "Vault Folder Taxonomy",
      "Deep-Link URI Builder",
    ],
    actions: [
      "Exporter",
      "Indexer",
      "Linker",
      "Template",
      "Formatter",
      "Archive",
    ],
  },
  {
    domain: "GAS & BYOX Builders",
    prefix: "GAS",
    start: 69,
    end: 104,
    agentIds: ["cue-07", "cue-08"],
    license: "Apache-2.0",
    topics: [
      "Web App doGet Shell",
      "JSON doPost Endpoint",
      "Sheets Row Ledger",
      "Properties Config Store",
      "LockService Write Guard",
      "CacheService Layer",
      "HtmlService Card UI",
      "Drive Artifact Writer",
      "Gmail Digest Trigger",
      "Calendar Slot Hook",
      "Form Intake Adapter",
      "Script Manifest Builder",
      "BYOX Clone Scaffolder",
      "App Theme Injector",
      "CSV Import Pipeline",
      "Webhook Secret Verifier",
      "Sheet Schema Migrator",
      "Batch Queue Runner",
    ],
    actions: [
      "Template",
      "Adapter",
      "Service",
      "Controller",
      "Bridge",
      "Module",
    ],
  },
  {
    domain: "MCP, CLI & RDM",
    prefix: "MCR",
    start: 105,
    end: 138,
    agentIds: ["cue-09", "cue-10", "cue-11"],
    license: "Apache-2.0",
    topics: [
      "MCP Tool Contract",
      "Resource URI Resolver",
      "Prompt Capability Spec",
      "JSON Schema Registry",
      "CLI Flag Parser",
      "jq Transform Recipe",
      "curl Webhook Probe",
      "Node Script Runner",
      "RDM Entity Mapper",
      "Backup Snapshot Diff",
      "Migration Checksum",
      "ID Normalization",
      "Rate Limit Backoff",
      "Local Cache Index",
      "Audit Trail Record",
      "Structured Error Envelope",
      "Batch Payload Chunking",
    ],
    actions: [
      "Schema",
      "Bridge",
      "Runner",
      "Connector",
      "Registry",
      "Spec",
    ],
  },
  {
    domain: "Termux & Mobile",
    prefix: "TMX",
    start: 139,
    end: 168,
    agentIds: ["cue-12", "cue-13"],
    license: "MIT",
    topics: [
      "Clipboard Pipe Helper",
      "Android Intent Launcher",
      "Storage Grant Setup",
      "Dual-Git SSH Switcher",
      "Account A Push Script",
      "Account B Sync Script",
      "Repo Mirror Backup",
      "Obsidian Vault Pull",
      "GAS Curl Dispatcher",
      "Offline Queue Folder",
      "Battery-Safe Cron Job",
      "Termux Notification Hook",
      "Quick Alias Bundle",
      "Local HTTP Preview",
      "Archive Tarball Maker",
    ],
    actions: [
      "Script",
      "Launcher",
      "Helper",
      "Workflow",
      "Watcher",
      "Hook",
    ],
  },
  {
    domain: "Verification & Trust",
    prefix: "VER",
    start: 169,
    end: 196,
    agentIds: ["cue-14", "cue-15"],
    license: "MIT",
    topics: [
      "SHA-256 Artifact Hash",
      "SPDX License Check",
      "Originality Brand Gate",
      "Dependency Audit Note",
      "XSS Safe Rendering",
      "Input Bounds Check",
      "Schema Conformance",
      "Broken Link Scanner",
      "GAS Quota Checklist",
      "Mobile Touch Audit",
      "Accessibility Contrast",
      "Offline State Check",
      "Export Round-Trip Test",
      "Release Readiness Card",
    ],
    actions: [
      "Verifier",
      "Checklist",
      "Guard",
      "Audit",
      "Gate",
      "Inspector",
    ],
  },
  {
    domain: "Muse & Marketplace",
    prefix: "MUS",
    start: 197,
    end: 222,
    agentIds: ["cue-16", "cue-17"],
    license: "MIT",
    topics: [
      "Space Cover Identity",
      "Template Registry Entry",
      "Starter Prompt Deck",
      "Setup Guide Card",
      "Remix Fork Manifest",
      "Version Changelog",
      "Category Tag Index",
      "Creator Attribution",
      "Screenshot Frame Spec",
      "Bundle Manifest JSON",
      "Demo Mode Walkthrough",
      "Curated Shelf Collection",
      "Space Import Package",
    ],
    actions: [
      "Space",
      "Listing",
      "Pack",
      "Shelf",
      "Catalog",
      "Kit",
    ],
  },
  {
    domain: "Founder & Revenue",
    prefix: "FND",
    start: 223,
    end: 246,
    agentIds: ["cue-18", "cue-19", "cue-20"],
    license: "MIT",
    topics: [
      "QR Launch Card",
      "One-Tap Demo Button",
      "Free Tier Value Gate",
      "Paid Upgrade Offer",
      "Entitlement Check Note",
      "Invoice Reference Stub",
      "Founder Ledger Row",
      "Release Cadence Plan",
      "Customer Intake Form",
      "Onboarding Note Pack",
      "Retention Check-In",
      "Quarterly Margin Sheet",
    ],
    actions: [
      "Gate",
      "Tracker",
      "Offer",
      "Ledger",
      "Playbook",
      "Card",
    ],
  },
];

function toCamelHandler(code: string, title: string): string {
  const words = `${code} ${title}`
    .replace(/[^a-zA-Z0-9\s]/g, "")
    .trim()
    .split(/\s+/)
    .slice(0, 4);
  return words
    .map((w, idx) =>
      idx === 0
        ? w.toLowerCase()
        : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
    )
    .join("");
}

function buildGeneratedPillars(): Pillar[] {
  const list: Pillar[] = [];
  for (const seed of DOMAIN_SEEDS) {
    const count = seed.end - seed.start + 1;
    for (let i = 0; i < count; i++) {
      const num = seed.start + i;
      const topic = seed.topics[i % seed.topics.length];
      const action = seed.actions[Math.floor(i / seed.topics.length) % seed.actions.length];
      const title =
        i < seed.topics.length ? `${topic}` : `${topic} ${action}`;
      const code = `${seed.prefix}-${String(num).padStart(3, "0")}`;
      const agentId = seed.agentIds[i % seed.agentIds.length];
      const triggerTypes: Pillar["triggerType"][] = ["chat", "manual", "webhook", "schedule"];
      list.push({
        id: `pillar-${num}`,
        number: num,
        code,
        title,
        domain: seed.domain,
        summary: `Modular ${seed.domain.toLowerCase()} building block for ${title.toLowerCase()}, scoped for license-clean reuse across GAS templates, Obsidian notes, and mobile workflows.`,
        license: seed.license,
        linkedAgentId: agentId,
        gasHandler: toCamelHandler("run", title),
        triggerType: triggerTypes[i % triggerTypes.length],
      });
    }
  }
  return list;
}

export const ALL_BASE_PILLARS: Pillar[] = [
  ...CORE_IOP_PILLARS,
  ...buildGeneratedPillars(),
];

export const PILLAR_DOMAINS: PillarDomain[] = [
  "Core IOP",
  "Agent Orchestration",
  "Knowledge & Obsidian",
  "GAS & BYOX Builders",
  "MCP, CLI & RDM",
  "Termux & Mobile",
  "Verification & Trust",
  "Muse & Marketplace",
  "Founder & Revenue",
];
