import type { MarketItem, PipelineItem, FounderLedgerEntry } from "../types";

export const PRELOADED_MARKET_ITEMS: MarketItem[] = [
  {
    id: "mkt-gas-byox-core",
    kind: "gas_template",
    title: "BYOX Studio Shell (GAS Web App)",
    subtitle: "Complete original Google Apps Script starter replacing boilerplate with a clean modular pillar router.",
    category: "Core Studio",
    license: "MIT",
    author: "name808",
    version: "1.0.0",
    registered: true,
    coverType: "gas",
    priceTier: "Free",
    pillarCode: "IOP-08",
    description:
      "Deploy your own standalone creation studio directly on Google Apps Script. Includes clean doGet/doPost JSON endpoints, PropertiesService configuration, and a mobile-ready HTML card shell — zero external hosting bills.",
    features: [
      "Original name808 modular pillar router",
      "Safe JSON API responses via ContentService",
      "Customizable brand name, sheet ID, and accent",
      "MIT licensed — clean for personal or client forks",
    ],
    appsScriptJson: JSON.stringify(
      {
        timeZone: "Etc/UTC",
        dependencies: {},
        exceptionLogging: "STACKDRIVER",
        runtimeVersion: "V8",
        webapp: {
          executeAs: "USER_DEPLOYING",
          access: "ANYONE_ANONYMOUS",
        },
      },
      null,
      2
    ),
    gasCode: `/**
 * __BRAND__ — BYOX Core Studio Web App
 * License: MIT (Original pattern, zero copied branding)
 */

const CONFIG = {
  APP_NAME: "__BRAND__",
  SHEET_ID: "__SHEET_ID__",
  ACCENT_HEX: "__ACCENT__",
  DEFAULT_PILLAR: "IOP-08",
};

function doGet(e) {
  const view = (e && e.parameter && e.parameter.view) || "ui";
  if (view === "health") {
    return jsonResponse({ ok: true, app: CONFIG.APP_NAME, pillar: CONFIG.DEFAULT_PILLAR });
  }
  const tpl = HtmlService.createTemplateFromFile("Index");
  tpl.appName = CONFIG.APP_NAME;
  tpl.accentHex = CONFIG.ACCENT_HEX;
  return tpl
    .evaluate()
    .setTitle(CONFIG.APP_NAME + " — Creation Studio")
    .addMetaTag("viewport", "width=device-width, initial-scale=1");
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    const payload = JSON.parse(e.postData.contents || "{}");
    const entry = {
      id: Utilities.getUuid(),
      createdAt: new Date().toISOString(),
      pillar: String(payload.pillar || CONFIG.DEFAULT_PILLAR).slice(0, 32),
      title: String(payload.title || "Untitled Artifact").slice(0, 140),
      content: String(payload.content || "").slice(0, 8000),
    };
    saveToSheet_(entry);
    return jsonResponse({ ok: true, entry });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message });
  } finally {
    lock.releaseLock();
  }
}

function saveToSheet_(entry) {
  if (!CONFIG.SHEET_ID || CONFIG.SHEET_ID.indexOf("REPLACE_") === 0) return;
  const ss = SpreadsheetApp.openById(CONFIG.SHEET_ID);
  const sheet = ss.getSheetByName("Artifacts") || ss.insertSheet("Artifacts");
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["ID", "CreatedAt", "Pillar", "Title", "Content"]);
  }
  sheet.appendRow([entry.id, entry.createdAt, entry.pillar, entry.title, entry.content]);
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}`,
    indexHtml: `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      body { font-family: system-ui, sans-serif; margin: 0; padding: 24px; background: #f6f7f8; color: #14181f; }
      .card { max-width: 560px; margin: 0 auto; background: #fff; border: 1px solid #e2e6ec; border-radius: 14px; padding: 24px; }
      button { background: <?= accentHex ?>; color: #fff; border: 0; border-radius: 8px; padding: 10px 18px; font-weight: 600; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1><?= appName ?></h1>
      <p>Your standalone Google Apps Script BYOX shell is live on IOP-08.</p>
      <button onclick="google.script.run.doGet({parameter:{view:'health'}})">Check Health</button>
    </div>
  </body>
</html>`,
  },
  {
    id: "mkt-gas-pillar-ledger",
    kind: "gas_template",
    title: "Sheet-Backed Pillar & Founder Ledger",
    subtitle: "Append-only GAS database for tracking custom pillars, verified hashes, and Free → Paid revenue.",
    category: "Data & Revenue",
    license: "Apache-2.0",
    author: "name808",
    version: "1.1.0",
    registered: true,
    coverType: "gas",
    priceTier: "Free",
    pillarCode: "FND-239",
    description:
      "Use any Google Sheet as a clean, auditable ledger for your studio offerings. Supports idempotent creation, tier filtering, and automatic CSV snapshot export.",
    features: [
      "LockService concurrency guard",
      "Free vs Paid Yes approval column",
      "SHA-256 verification digest column",
      "Apache-2.0 compliant header",
    ],
    appsScriptJson: JSON.stringify(
      {
        timeZone: "Etc/UTC",
        runtimeVersion: "V8",
        webapp: { executeAs: "USER_DEPLOYING", access: "MYSELF" },
      },
      null,
      2
    ),
    gasCode: `/**
 * __BRAND__ — Pillar & Founder Revenue Ledger
 * License: Apache-2.0
 */

function recordFounderOffer(offer) {
  const sheetId = "__SHEET_ID__";
  const ss = SpreadsheetApp.openById(sheetId);
  const sheet = ss.getSheetByName("FounderLedger") || ss.insertSheet("FounderLedger");
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["Date", "Pillar", "Title", "Tier", "AmountUSD", "Hash"]);
  }
  sheet.appendRow([
    new Date().toISOString(),
    offer.pillarCode || "IOP-08",
    offer.title || "Offer",
    offer.tier || "Free",
    Number(offer.amountUsd || 0),
    offer.sha256Hash || "",
  ]);
  return { ok: true };
}`,
    indexHtml: `<!DOCTYPE html><html><body><h2>__BRAND__ Ledger</h2><p>Run recordFounderOffer() from GAS triggers or Web App.</p></body></html>`,
  },
  {
    id: "mkt-gas-obsidian-relay",
    kind: "gas_template",
    title: "Obsidian Note Capture Relay (GAS)",
    subtitle: "Receives mobile shortcuts and outputs ready-to-save Obsidian APK markdown notes.",
    category: "Knowledge Bridge",
    license: "MIT",
    author: "name808",
    version: "1.0.2",
    registered: true,
    coverType: "gas",
    priceTier: "Free",
    pillarCode: "OBS-039",
    description:
      "Lightweight Google Apps Script inbox that normalizes incoming voice transcripts and links into YAML-frontmatter Markdown files compatible with Obsidian APK.",
    features: [
      "Clean YAML frontmatter generator",
      "Automatic [[wikilink]] pillar tag insertion",
      "Optional Google Drive backup folder",
    ],
    appsScriptJson: JSON.stringify(
      { timeZone: "Etc/UTC", runtimeVersion: "V8" },
      null,
      2
    ),
    gasCode: `/**
 * __BRAND__ — Obsidian Note Capture Relay
 * License: MIT
 */

function buildObsidianMarkdown(title, body, pillarCode) {
  const safeTitle = String(title || "Capture").trim();
  const iso = new Date().toISOString().slice(0, 10);
  return [
    "---",
    'title: "' + safeTitle.replace(/"/g, "'") + '"',
    "pillar: " + (pillarCode || "IOP-08"),
    "license: MIT",
    "created: " + iso,
    "---",
    "",
    "# " + safeTitle,
    "",
    String(body || ""),
    "",
    "Linked: [[name808 Index]] · [[" + (pillarCode || "IOP-08") + "]]",
  ].join("\\n");
}`,
    indexHtml: `<!DOCTYPE html><html><body><h2>__BRAND__ Obsidian Relay</h2></body></html>`,
  },
  {
    id: "mkt-gas-qr-gate",
    kind: "gas_template",
    title: "QR Launch & Entitlement Gate",
    subtitle: "Serves a clean free-demo landing card and gates paid downloads behind explicit approval.",
    category: "Distribution",
    license: "MIT",
    author: "name808",
    version: "1.0.0",
    registered: true,
    coverType: "gas",
    priceTier: "Paid",
    priceUsd: 29,
    pillarCode: "FND-223",
    description:
      "Ideal for solo creators moving from verified artifact to paid offer. Includes clean mobile buttons, license summary, and optional redemption code check stored in Script Properties.",
    features: [
      "Instant mobile QR target page",
      "Free vs Paid Yes toggle in PropertiesService",
      "Clean SPDX license disclosure block",
    ],
    appsScriptJson: JSON.stringify(
      { timeZone: "Etc/UTC", runtimeVersion: "V8" },
      null,
      2
    ),
    gasCode: `/**
 * __BRAND__ — QR Launch & Entitlement Gate
 * License: MIT
 */

function checkAccess(tier, code) {
  if (tier === "Free") return { allowed: true, tier: "Free" };
  const expected = PropertiesService.getScriptProperties().getProperty("PAID_ACCESS_CODE");
  if (!expected) return { allowed: false, reason: "Paid gate not yet configured." };
  return { allowed: String(code || "") === expected, tier: "Paid" };
}`,
    indexHtml: `<!DOCTYPE html><html><body><h2>__BRAND__ Access Gate</h2></body></html>`,
  },
  {
    id: "mkt-muse-founder-one",
    kind: "muse_space",
    title: "Solo Founder One-Chat Studio",
    subtitle: "Preloaded Muse Space pairing HOOLULU Intake, Brain² Architect, and Offer Strategist.",
    category: "Muse Space",
    license: "CC0-1.0",
    author: "name808",
    version: "1.0.0",
    registered: true,
    coverType: "muse",
    priceTier: "Free",
    pillarCode: "MUS-197",
    description:
      "A calm single-thread workspace designed for phone-first creators turning daily voice thoughts into verified templates, Obsidian notes, and paid offers.",
    features: [
      "3 chained Cue agent presets",
      "Built-in daily voice review prompt",
      "Zero distraction card layout",
    ],
    spaceBlueprint: `# Solo Founder One-Chat Studio
Active Pillars: IOP-01, IOP-08, FND-223
Default Agents: Hoolulu Intake -> Brain² Architect -> Offer Strategist
Daily Loop:
1. Speak 1 raw idea via Jarvis voice input.
2. Convert to RSIS808 spec + Artifact.
3. Push to Obsidian APK and generate QR launch button.`,
  },
  {
    id: "mkt-muse-gas-lab",
    kind: "muse_space",
    title: "BYOX GAS Template Lab",
    subtitle: "Focused build space for crafting, auditing, and shipping original Google Apps Script modules.",
    category: "Muse Space",
    license: "MIT",
    author: "name808",
    version: "1.2.0",
    registered: true,
    coverType: "muse",
    priceTier: "Free",
    pillarCode: "GAS-069",
    description:
      "Preloaded workspace centered on Google Apps Script engineering, Sheet schema hygiene, and clean MIT/Apache-2.0 release packaging.",
    features: [
      "BYOX GAS Engineer default persona",
      "License Steward verification prompt",
      "Direct Code.gs + manifest export flow",
    ],
    spaceBlueprint: `# BYOX GAS Template Lab
Active Pillars: GAS-069, GAS-085, VER-170
Checklist:
- Replace __BRAND__ and __SHEET_ID__ tokens
- Verify LockService on every write endpoint
- Include SPDX license header before publishing`,
  },
  {
    id: "mkt-muse-termux-field",
    kind: "muse_space",
    title: "Android Field Kit (Obsidian + Termux)",
    subtitle: "Mobile companion space linking dual GitHub accounts, Termux scripts, and vault sync.",
    category: "Muse Space",
    license: "MIT",
    author: "name808",
    version: "1.0.1",
    registered: true,
    coverType: "typographic",
    priceTier: "Free",
    pillarCode: "TMX-139",
    description:
      "Keep your phone productive on the move. Bundles safe Termux helper scripts, dual-account GitHub push hygiene, and Obsidian deep-link note capture.",
    features: [
      "Dual GitHub Account A/B separation",
      "Safe POSIX/Termux shell templates",
      "One-tap obsidian://new note bridges",
    ],
    spaceBlueprint: `# Android Field Kit
Active Pillars: OBS-039, TMX-139, TMX-153
Doors:
- Obsidian APK vault note exporter
- GitHub Account A (Personal) / Account B (Studio)
- Termux script bundle generator`,
  },
  {
    id: "mkt-muse-paid-kit",
    kind: "muse_space",
    title: "Creator Launch & Revenue Desk",
    subtitle: "Turn verified artifacts into clean free-to-paid launch shelves and QR product cards.",
    category: "Muse Space",
    license: "Apache-2.0",
    author: "name808",
    version: "1.0.0",
    registered: true,
    coverType: "muse",
    priceTier: "Paid",
    priceUsd: 49,
    pillarCode: "FND-231",
    description:
      "Structured launch desk guiding every artifact across VERIFIED → QR/Button → Free → Paid Yes → Founder Money with transparent checklist gates.",
    features: [
      "SHA-256 verification checklist",
      "Free vs Paid scope boundary canvas",
      "Founder revenue ledger template",
    ],
    spaceBlueprint: `# Creator Launch & Revenue Desk
Active Pillars: VER-169, FND-223, FND-239
Gate Order:
1. Build Artifact in Studio
2. Compute SHA-256 digest
3. Publish Free QR demo
4. Approve Paid Yes upgrade
5. Log revenue in Founder Ledger`,
  },
];

export const INITIAL_PIPELINE_ITEMS: PipelineItem[] = [
  {
    id: "pipe-seed-1",
    title: "name808 BYOX GAS Core Starter",
    summary: "Standalone Google Apps Script shell powering mobile-first modular pillars with own branding.",
    pillarCode: "IOP-08",
    agentName: "BYOX GAS Engineer",
    currentStageIndex: 7, // QR/Button ready!
    artifactText: `# name808 BYOX GAS Core Starter\n\n- License: MIT (original pattern, zero copied branding)\n- Entry: doGet(e) & doPost(e)\n- Storage: Google Sheets Artifacts tab with LockService\n- Doors: Obsidian APK note export + Termux curl trigger`,
    sha256Hash: "",
    publicUrl: "https://script.google.com/macros/s/BYOX-DEMO/exec",
    freeReleased: true,
    paidApproved: false,
    priceUsd: 29,
    founderLoggedUsd: 0,
    createdAt: "2026-12-28T10:15:00.000Z",
    updatedAt: "2026-12-30T09:00:00.000Z",
    logs: [
      {
        stage: "HOOLULU",
        note: "Captured goal: Build own BYOX Google Apps Script studio with clean modular pillars.",
        timestamp: "2026-12-28T10:15:00.000Z",
      },
      {
        stage: "HiAi-808",
        note: "Routed to BYOX GAS Engineer on standalone pillar IOP-08.",
        timestamp: "2026-12-28T11:00:00.000Z",
      },
      {
        stage: "ARTIFACT",
        note: "Packaged Code.gs, appsscript.json, and Index.html under MIT license.",
        timestamp: "2026-12-29T16:40:00.000Z",
      },
    ],
  },
  {
    id: "pipe-seed-2",
    title: "Obsidian APK Daily Pillar Index",
    summary: "Frontmatter-ready Markdown Map of Content linking all 246 pillars and 20 Cue agents inside Obsidian.",
    pillarCode: "OBS-039",
    agentName: "Vault Curator",
    currentStageIndex: 3, // REA stage ready to execute
    artifactText: `---\ntitle: "name808 Pillar Index"\npillar: IOP-08\nlicense: CC0-1.0\n---\n\n# name808 Pillar Index\n\n- [[IOP-01 HOOLULU Intake]]\n- [[IOP-08 Brain² Agent Playground]]\n- [[GAS-069 BYOX Shell]]`,
    sha256Hash: "",
    publicUrl: "obsidian://new?vault=name808Vault&file=name808/Index",
    freeReleased: false,
    paidApproved: false,
    priceUsd: 19,
    founderLoggedUsd: 0,
    createdAt: "2026-12-29T14:20:00.000Z",
    updatedAt: "2026-12-30T11:30:00.000Z",
    logs: [
      {
        stage: "HOOLULU",
        note: "Captured need for fast mobile index of 246 pillars inside Obsidian APK.",
        timestamp: "2026-12-29T14:20:00.000Z",
      },
    ],
  },
];

export const INITIAL_LEDGER_ENTRIES: FounderLedgerEntry[] = [
  {
    id: "led-seed-1",
    pipelineId: "pipe-seed-1",
    label: "BYOX Studio Shell — Free Community Release",
    tier: "Free",
    amountUsd: 0,
    channel: "name808 Marketplace",
    recordedAt: "2026-12-29T18:00:00.000Z",
  },
];
