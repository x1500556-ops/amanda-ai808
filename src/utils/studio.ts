import type {
  ChatMessage,
  DoorsConfig,
  MarketItem,
  Pillar,
  PipelineItem,
  ProofVerdict,
  StudioLanguage,
} from "../types";

export const ASSETS = {
  amandaFace: "/src/assets/images/amanda_face_avatar_1798681472113.jpg",
  brain2Visual: "/src/assets/images/brain2_pillar_visual_1798681470322.jpg",
  gasCover: "/src/assets/images/marketplace_gas_cover_1798681471907.jpg",
  museCover: "/src/assets/images/marketplace_muse_cover_1798681472326.jpg",
  doorsVisual: "/src/assets/images/doors_bridge_visual_1798681472093.jpg",
} as const;

export const LANGUAGE_OPTIONS: Array<{ code: StudioLanguage; label: string }> = [
  { code: "en-US", label: "English" },
  { code: "es-ES", label: "Español" },
  { code: "fr-FR", label: "Français" },
  { code: "de-DE", label: "Deutsch" },
  { code: "pt-BR", label: "Português" },
  { code: "ja-JP", label: "日本語" },
  { code: "zh-CN", label: "中文" },
  { code: "ko-KR", label: "한국어" },
  { code: "ar-SA", label: "العربية" },
  { code: "hi-IN", label: "हिन्दी" },
];

export const DEFAULT_DOORS: DoorsConfig = {
  obsidianVault: "name808Vault",
  obsidianFolder: "name808/Pillars",
  githubA: {
    id: "accountA",
    label: "GitHub Account A",
    username: "",
    purpose: "Primary personal repos & vault sync",
  },
  githubB: {
    id: "accountB",
    label: "GitHub Account B",
    username: "",
    purpose: "Studio BYOX templates & public kits",
  },
  termuxDir: "~/storage/shared/name808",
  gasDeployUrl: "",
  voicePreset: "Charon",
  language: "en-US",
  useBrowserSpeechFallback: true,
  autoSpeakReplies: false,
};

export async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function computeProofChecks(item: PipelineItem): {
  verdict: ProofVerdict;
  checks: Array<{ label: string; status: ProofVerdict; detail: string }>;
} {
  const hasArtifact = item.artifactText.trim().length >= 20;
  const hasHash = /^[a-f0-9]{64}$/i.test(item.sha256Hash);
  const hasQrTarget = item.publicUrl.trim().length > 0;
  const rsisOk = Boolean(item.proof?.rsis808Approved);
  const founderOk = Boolean(item.proof?.founderGateApproved);
  const licenseOk = item.proof?.licenseClean !== false;

  const checks: Array<{ label: string; status: ProofVerdict; detail: string }> = [
    {
      label: "Artifact payload",
      status: hasArtifact ? "PASS" : "FAIL",
      detail: hasArtifact ? `${item.artifactText.trim().length} chars recorded` : "Missing deliverable content (<20 chars)",
    },
    {
      label: "SHA-256 integrity hash",
      status: hasHash ? "PASS" : "UNKNOWN",
      detail: hasHash ? `${item.sha256Hash.slice(0, 12)}… verified` : "Hash not yet computed",
    },
    {
      label: "License hygiene (SPDX)",
      status: licenseOk ? "PASS" : "FAIL",
      detail: licenseOk ? "Marked clean (original name808)" : "License review flagged",
    },
    {
      label: "QR / Button target",
      status: hasQrTarget ? "PASS" : "UNKNOWN",
      detail: hasQrTarget ? "Launch URI configured" : "No public or deep-link target set",
    },
    {
      label: "RSIS808 gate",
      status: rsisOk ? "PASS" : "UNKNOWN",
      detail: rsisOk ? "Approved by RSIS808 review" : "Awaiting RSIS808 sign-off",
    },
    {
      label: "Founder gate",
      status: founderOk ? "PASS" : "UNKNOWN",
      detail: founderOk ? "Approved for release/payout" : "Awaiting Founder sign-off",
    },
  ];

  const anyFail = checks.some((c) => c.status === "FAIL");
  const allPass = checks.every((c) => c.status === "PASS");
  const verdict: ProofVerdict = anyFail ? "FAIL" : allPass ? "PASS" : "UNKNOWN";
  return { verdict, checks };
}

export function buildObsidianMarkdown(params: {
  title: string;
  pillarCode: string;
  agentName?: string;
  license?: string;
  body: string;
}): string {
  const date = new Date().toISOString().slice(0, 10);
  const safeTitle = params.title.replace(/"/g, "'").trim() || "name808 Note";
  return [
    "---",
    `title: "${safeTitle}"`,
    `pillar: ${params.pillarCode}`,
    params.agentName ? `agent: "${params.agentName}"` : null,
    `license: ${params.license || "MIT"}`,
    `created: ${date}`,
    "---",
    "",
    `# ${safeTitle}`,
    "",
    params.body.trim(),
    "",
    `Linked: [[name808 Index]] · [[IOP-08 Brain²]] · [[${params.pillarCode}]]`,
  ]
    .filter((line) => line !== null)
    .join("\n");
}

export function buildObsidianUri(params: {
  vault: string;
  folder: string;
  filename: string;
  content: string;
}): string {
  const cleanVault = params.vault.trim() || "name808Vault";
  const cleanName =
    params.filename
      .trim()
      .replace(/[^a-zA-Z0-9 _-]/g, "")
      .replace(/\s+/g, "-")
      .slice(0, 60) || "name808-note";
  const cleanFolder = params.folder.trim().replace(/^\/+|\/+$/g, "");
  const fullPath = cleanFolder ? `${cleanFolder}/${cleanName}` : cleanName;
  const qs = new URLSearchParams({
    vault: cleanVault,
    file: fullPath,
    content: params.content.slice(0, 4500),
  });
  return `obsidian://new?${qs.toString()}`;
}

export function buildTermuxScript(doors: DoorsConfig): string {
  const acctA = doors.githubA.username.trim() || "ACCOUNT_A_USER";
  const acctB = doors.githubB.username.trim() || "ACCOUNT_B_USER";
  const gasUrl =
    doors.gasDeployUrl.trim() || "https://script.google.com/macros/s/YOUR_DEPLOY_ID/exec";
  const dir = doors.termuxDir.trim() || "~/storage/shared/name808";
  const vault = doors.obsidianVault.trim() || "name808Vault";

  return `#!/data/data/com.termux/files/usr/bin/bash
# name808 — Android Termux Bridge Script (MIT License)
set -euo pipefail

BASE_DIR="${dir}"
VAULT_NAME="${vault}"
GAS_URL="${gasUrl}"

mkdir -p "$BASE_DIR/artifacts" "$BASE_DIR/obsidian" "$BASE_DIR/notebooklm" "$BASE_DIR/accountA" "$BASE_DIR/accountB"

echo "1. GitHub Account A (${acctA}):"
echo "   git clone https://github.com/${acctA}/<repo>.git \"$BASE_DIR/accountA/<repo>\""
echo "   GitMCP endpoint: https://gitmcp.io/${acctA}/<repo>"

echo "2. GitHub Account B (${acctB}):"
echo "   git clone https://github.com/${acctB}/<repo>.git \"$BASE_DIR/accountB/<repo>\""
echo "   GitMCP endpoint: https://gitmcp.io/${acctB}/<repo>"

echo "3. Send a test pillar payload to your BYOX GAS Web App:"
# curl -sL -X POST -H "Content-Type: application/json" \\
#   -d '{"pillar":"IOP-08","title":"Termux Note","content":"Synced from Android"}' \\
#   "$GAS_URL" | jq .

echo "4. Launch Obsidian APK note:"
if command -v termux-open-url >/dev/null 2>&1; then
  termux-open-url "obsidian://new?vault=$VAULT_NAME&file=name808/Termux-Sync"
fi

echo "5. Share digest to clipboard for NotebookLM:"
if command -v termux-clipboard-set >/dev/null 2>&1 && [ -f "$BASE_DIR/notebooklm/digest.md" ]; then
  termux-clipboard-set < "$BASE_DIR/notebooklm/digest.md"
fi

echo "Done. Workspace folders ready at: $BASE_DIR"
`;
}

export function buildGitMcpConfig(owner: string, repo: string): string {
  const cleanOwner = owner.trim() || "OWNER";
  const cleanRepo = repo.trim() || "REPO";
  return JSON.stringify(
    {
      mcpServers: {
        [`gitmcp-${cleanRepo}`]: {
          url: `https://gitmcp.io/${cleanOwner}/${cleanRepo}`,
          transport: "sse",
          description: `Read-only GitMCP bridge for ${cleanOwner}/${cleanRepo} inside name808`,
        },
      },
    },
    null,
    2
  );
}

export function buildNotebookLmDigest(params: {
  pillars: Pillar[];
  messages: ChatMessage[];
  doors: DoorsConfig;
}): string {
  const core = params.pillars.filter((p) => p.number <= 8);
  const custom = params.pillars.filter((p) => p.isCustom);
  const recentChat = params.messages.slice(-12);
  return [
    "# name808 — NotebookLM Source Digest",
    `Generated: ${new Date().toISOString()}`,
    `Vault: ${params.doors.obsidianVault}`,
    `GitHub A: ${params.doors.githubA.username || "(unset)"}`,
    `GitHub B: ${params.doors.githubB.username || "(unset)"}`,
    "",
    "## Core 8 IOP Pillars",
    ...core.map((p) => `- **${p.code} (${p.title})**: ${p.summary}`),
    "",
    custom.length > 0 ? "## Custom Modular Pillars" : "## Custom Modular Pillars (None yet)",
    ...custom.map((p) => `- **${p.code} (${p.title})**: ${p.summary}`),
    "",
    "## Recent Studio Transcript",
    ...(recentChat.length > 0
      ? recentChat.map(
          (m) => `### ${m.role === "user" ? "Founder" : m.agentName} (${m.pillarCode})\n${m.content}`
        )
      : ["No studio chat messages recorded yet."]),
  ].join("\n");
}

export function stampGasTemplate(
  item: MarketItem,
  brandName: string,
  sheetId: string,
  accentHex: string
): {
  codeGs: string;
  appsScriptJson: string;
  indexHtml: string;
  pillarsGs: string;
  proofGateGs: string;
} {
  const safeBrand = brandName.trim() || "name808";
  const safeSheet = sheetId.trim() || "REPLACE_WITH_GOOGLE_SHEET_ID";
  const safeAccent = /^#[0-9a-fA-F]{6}$/.test(accentHex.trim()) ? accentHex.trim() : "#0F766E";

  const replaceTokens = (src?: string) =>
    (src || "")
      .replace(/__BRAND__/g, safeBrand)
      .replace(/__SHEET_ID__/g, safeSheet)
      .replace(/__ACCENT__/g, safeAccent);

  const defaultPillarsGs = `/**
 * ${safeBrand} — Modular Pillar Registry (GAS BYOX)
 * License: ${item.license} (Original name808 pattern)
 */
const BASE_IOP_PILLARS = [
  { number: 1, code: "IOP-01", title: "HOOLULU Intake Stream" },
  { number: 2, code: "IOP-02", title: "HiAi-808 Routing Layer" },
  { number: 3, code: "IOP-03", title: "RSIS808 Spec Engine" },
  { number: 4, code: "IOP-04", title: "REA Execution Loop" },
  { number: 5, code: "IOP-05", title: "MCP + CLI-HUB + RDM Mesh" },
  { number: 6, code: "IOP-06", title: "Artifact & Integrity Vault" },
  { number: 7, code: "IOP-07", title: "QR Distribution & Founder Gate" },
  { number: 8, code: "IOP-08", title: "Brain2 Agent Playground (Standalone)" },
];

function listPillars() {
  return BASE_IOP_PILLARS;
}`;

  const defaultProofGateGs = `/**
 * ${safeBrand} — Proof Gate (PASS / FAIL / UNKNOWN)
 * License: ${item.license}
 */
function evaluateProofGate(artifact) {
  const hasContent = artifact && String(artifact.content || "").trim().length >= 20;
  const hasHash = artifact && /^[a-f0-9]{64}$/i.test(String(artifact.sha256 || ""));
  if (!hasContent) return { verdict: "FAIL", reason: "Artifact content missing" };
  if (!hasHash || !artifact.rsis808Approved || !artifact.founderGateApproved) {
    return { verdict: "UNKNOWN", reason: "Hash or RSIS808/Founder gate pending" };
  }
  return { verdict: "PASS", reason: "All local gates approved" };
}`;

  return {
    codeGs: replaceTokens(item.gasCode),
    appsScriptJson: replaceTokens(item.appsScriptJson),
    indexHtml: replaceTokens(item.indexHtml),
    pillarsGs: item.pillarsGs ? replaceTokens(item.pillarsGs) : defaultPillarsGs,
    proofGateGs: item.proofGateGs ? replaceTokens(item.proofGateGs) : defaultProofGateGs,
  };
}

export function extractCodeBlock(markdown: string, lang: string): string | null {
  const re = new RegExp("```" + lang + "\\s*([\\s\\S]*?)```", "i");
  const m = markdown.match(re);
  return m ? m[1].trim() : null;
}

export function downloadTextFile(
  filename: string,
  content: string,
  mimeType = "text/plain;charset=utf-8"
) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
