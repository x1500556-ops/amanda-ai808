export type NavSection = "studio" | "pillars" | "pipeline" | "market" | "doors";

export type PillarDomain =
  | "Core IOP"
  | "Agent Orchestration"
  | "Knowledge & Obsidian"
  | "GAS & BYOX Builders"
  | "MCP, CLI & RDM"
  | "Termux & Mobile"
  | "Verification & Trust"
  | "Muse & Marketplace"
  | "Founder & Revenue";

export interface Pillar {
  id: string;
  number: number;
  code: string;
  title: string;
  domain: PillarDomain;
  summary: string;
  license: "MIT" | "Apache-2.0" | "CC0-1.0";
  linkedAgentId: string;
  gasHandler: string;
  triggerType: "manual" | "chat" | "webhook" | "schedule";
  isStandaloneIop8?: boolean;
  isCustom?: boolean;
  inputSchema?: string;
  outputSchema?: string;
}

export interface CueAgent {
  id: string;
  number: number;
  code: string;
  name: string;
  domain: PillarDomain;
  role: string;
  systemDirective: string;
  defaultMode: CreationMode;
  voicePreset: VoicePreset;
  pillarRange: string;
  tier?: "core20" | "slot115" | "custom";
}

export type CreationMode =
  | "studio"
  | "byox_gas"
  | "obsidian_note"
  | "termux_script"
  | "doc"
  | "site"
  | "slides"
  | "image"
  | "agent";

export type VoicePreset = "Charon" | "Kore" | "Fenrir" | "Puck" | "Zephyr";

export type StudioLanguage =
  | "en-US"
  | "es-ES"
  | "fr-FR"
  | "de-DE"
  | "pt-BR"
  | "ja-JP"
  | "zh-CN"
  | "ko-KR"
  | "ar-SA"
  | "hi-IN";

export type ProofVerdict = "PASS" | "FAIL" | "UNKNOWN";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  agentId: string;
  agentName: string;
  pillarCode: string;
  mode: CreationMode;
  language?: StudioLanguage;
  attachedImageName?: string;
  artifactKind?: "doc" | "site" | "slides" | "image" | "agent";
  artifactData?: string;
}

export const PIPELINE_STAGES = [
  "HOOLULU",
  "HiAi-808",
  "RSIS808",
  "REA",
  "MCP+CLI-HUB+RDM",
  "ARTIFACT",
  "VERIFIED",
  "QR/Button",
  "Free",
  "Paid Yes",
  "Founder Money",
] as const;

export type PipelineStage = (typeof PIPELINE_STAGES)[number];

export interface StageLog {
  stage: PipelineStage;
  note: string;
  timestamp: string;
  checks?: string[];
  nextDoorAction?: string;
}

export interface ProofGateState {
  verdict: ProofVerdict;
  rsis808Approved: boolean;
  founderGateApproved: boolean;
  licenseClean: boolean;
  notes: string;
  checkedAt?: string;
}

export interface PipelineItem {
  id: string;
  title: string;
  summary: string;
  pillarCode: string;
  agentName: string;
  currentStageIndex: number;
  artifactText: string;
  sha256Hash: string;
  publicUrl: string;
  freeReleased: boolean;
  paidApproved: boolean;
  priceUsd: number;
  founderLoggedUsd: number;
  createdAt: string;
  updatedAt: string;
  logs: StageLog[];
  proof?: ProofGateState;
}

export interface FounderLedgerEntry {
  id: string;
  pipelineId?: string;
  label: string;
  tier: "Free" | "Paid";
  amountUsd: number;
  channel: string;
  recordedAt: string;
}

export interface MarketItem {
  id: string;
  kind: "gas_template" | "muse_space";
  title: string;
  subtitle: string;
  category: string;
  license: "MIT" | "Apache-2.0" | "CC0-1.0";
  author: string;
  version: string;
  registered: boolean;
  isCustom?: boolean;
  coverType: "gas" | "muse" | "typographic";
  priceTier: "Free" | "Paid";
  priceUsd?: number;
  description: string;
  features: string[];
  gasCode?: string;
  appsScriptJson?: string;
  indexHtml?: string;
  pillarsGs?: string;
  proofGateGs?: string;
  spaceBlueprint?: string;
  pillarCode: string;
}

export interface GitHubAccountSlot {
  id: "accountA" | "accountB";
  label: string;
  username: string;
  purpose: string;
}

export interface DoorsConfig {
  obsidianVault: string;
  obsidianFolder: string;
  githubA: GitHubAccountSlot;
  githubB: GitHubAccountSlot;
  termuxDir: string;
  gasDeployUrl: string;
  voicePreset: VoicePreset;
  language: StudioLanguage;
  useBrowserSpeechFallback: boolean;
  autoSpeakReplies: boolean;
}

export interface StudioWorkspaceState {
  messages: ChatMessage[];
  customPillars: Pillar[];
  customAgents: CueAgent[];
  pipelineItems: PipelineItem[];
  customMarketItems: MarketItem[];
  ledgerEntries: FounderLedgerEntry[];
  doors: DoorsConfig;
}
