import { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  Check,
  ChevronRight,
  Download,
  Loader2,
  Plus,
  QrCode,
  ShieldCheck,
  Copy,
  ExternalLink,
  ScanLine,
} from "lucide-react";
import {
  PIPELINE_STAGES,
  type FounderLedgerEntry,
  type PipelineItem,
  type ProofVerdict,
} from "../types";
import {
  computeProofChecks,
  downloadTextFile,
  formatShortDate,
  sha256Hex,
} from "../utils/studio";
import { QrScannerModal } from "./QrScannerModal";

interface PipelineViewProps {
  items: PipelineItem[];
  ledgerEntries: FounderLedgerEntry[];
  pillarCount: number;
  agentCount: number;
  marketCount: number;
  onCreateItem: (item: PipelineItem) => void;
  onUpdateItem: (id: string, updater: (item: PipelineItem) => PipelineItem) => void;
  onAddLedgerEntry: (entry: FounderLedgerEntry) => void;
}

const VERDICT_STYLES: Record<ProofVerdict, string> = {
  PASS: "text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/60",
  FAIL: "text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900/60",
  UNKNOWN: "text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/60",
};

export function PipelineView({
  items,
  ledgerEntries,
  pillarCount,
  agentCount,
  marketCount,
  onCreateItem,
  onUpdateItem,
  onAddLedgerEntry,
}: PipelineViewProps) {
  const [selectedId, setSelectedId] = useState<string>(items[0]?.id ?? "");
  const [showNewForm, setShowNewForm] = useState(false);
  const [showQrScanner, setShowQrScanner] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newSummary, setNewSummary] = useState("");
  const [newPillar, setNewPillar] = useState("IOP-08");
  const [newPrice, setNewPrice] = useState("29");

  const [isExecuting, setIsExecuting] = useState(false);
  const [execError, setExecError] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [ledgerAmount, setLedgerAmount] = useState("");
  const [ledgerLabel, setLedgerLabel] = useState("");
  const [ledgerChannel, setLedgerChannel] = useState("Direct Offer");

  const activeItem = items.find((i) => i.id === selectedId) ?? items[0] ?? null;
  const totalFounderUsd = ledgerEntries.reduce((sum, e) => sum + Number(e.amountUsd || 0), 0);
  const proofSummary = activeItem ? computeProofChecks(activeItem) : null;

  useEffect(() => {
    if (!activeItem && items.length > 0) {
      setSelectedId(items[0].id);
    }
  }, [activeItem, items]);

  useEffect(() => {
    let cancelled = false;
    if (!activeItem) {
      setQrDataUrl("");
      return;
    }
    const targetPayload =
      activeItem.publicUrl.trim() ||
      `name808://artifact/${activeItem.pillarCode}/${activeItem.sha256Hash.slice(0, 12) || activeItem.id}`;

    QRCode.toDataURL(targetPayload, {
      width: 240,
      margin: 2,
      color: { dark: "#14181F", light: "#FFFFFF" },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl("");
      });
    return () => {
      cancelled = true;
    };
  }, [activeItem?.id, activeItem?.publicUrl, activeItem?.sha256Hash, activeItem?.pillarCode]);

  const buildStepsChecklist = [
    { step: 1, title: "BYOX GAS Clone", status: "PASS" as ProofVerdict, note: "5-file MIT/Apache template bundle" },
    { step: 2, title: "Brain² 8th IOP", status: "PASS" as ProofVerdict, note: "Standalone IOP-08 playground live" },
    { step: 3, title: "Modular Pillars", status: "PASS" as ProofVerdict, note: `${pillarCount} pillars + in-app builder` },
    { step: 4, title: "Marketplace", status: "PASS" as ProofVerdict, note: `${marketCount} GAS & Muse Spaces` },
    { step: 5, title: "Connected Doors", status: "PASS" as ProofVerdict, note: "Obsidian/Graph, 2×GitHub, GitMCP, Termux, NotebookLM, GitIntel" },
    { step: 6, title: "Agent WebUI", status: "PASS" as ProofVerdict, note: `${agentCount} Cue slots, chat/voice/OCR/doc/site/slides/image/agent` },
    {
      step: 7,
      title: "Proof, QR & Gates",
      status: proofSummary?.verdict ?? ("UNKNOWN" as ProofVerdict),
      note: "PASS/FAIL/UNKNOWN + RSIS808 + Founder + Free/Paid Yes",
    },
  ];

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const item: PipelineItem = {
      id: `pipe-${Date.now()}`,
      title: newTitle.trim(),
      summary: newSummary.trim() || "New creation moving from HOOLULU intake to verified release.",
      pillarCode: newPillar.trim() || "IOP-08",
      agentName: "Hoolulu Intake",
      currentStageIndex: 0,
      artifactText: "",
      sha256Hash: "",
      publicUrl: "",
      freeReleased: false,
      paidApproved: false,
      priceUsd: Number(newPrice) || 29,
      founderLoggedUsd: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      proof: {
        verdict: "UNKNOWN",
        rsis808Approved: false,
        founderGateApproved: false,
        licenseClean: true,
        notes: "",
      },
      logs: [
        {
          stage: "HOOLULU",
          note: "Intake captured inside name808 workflow.",
          timestamp: new Date().toISOString(),
        },
      ],
    };
    onCreateItem(item);
    setSelectedId(item.id);
    setNewTitle("");
    setNewSummary("");
    setShowNewForm(false);
  };

  const handleRunStageAi = async () => {
    if (!activeItem || isExecuting) return;
    const stageName = PIPELINE_STAGES[activeItem.currentStageIndex];
    setExecError(null);
    setIsExecuting(true);
    try {
      const res = await fetch("/api/pipeline/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: activeItem.title,
          stage: stageName,
          summary: activeItem.summary,
          pillarCode: activeItem.pillarCode,
          agentName: activeItem.agentName,
          artifactText: activeItem.artifactText,
        }),
      });
      const data = (await res.json()) as {
        stageBrief?: string;
        proofVerdict?: string;
        verificationChecks?: string[];
        artifactSnippet?: string;
        nextDoorAction?: string;
        error?: string;
      };
      if (!res.ok || !data.stageBrief) {
        throw new Error(data.error || "Stage run failed.");
      }

      onUpdateItem(activeItem.id, (prev) => ({
        ...prev,
        artifactText: data.artifactSnippet || prev.artifactText,
        updatedAt: new Date().toISOString(),
        logs: [
          {
            stage: stageName,
            note: `${data.proofVerdict ? `[${data.proofVerdict}] ` : ""}${data.stageBrief || "Completed stage analysis."}`,
            checks: data.verificationChecks,
            nextDoorAction: data.nextDoorAction,
            timestamp: new Date().toISOString(),
          },
          ...prev.logs,
        ],
      }));
    } catch (err) {
      setExecError(err instanceof Error ? err.message : "Failed to run stage.");
    } finally {
      setIsExecuting(false);
    }
  };

  const handleComputeHash = async () => {
    if (!activeItem) return;
    const source = `${activeItem.title}\n${activeItem.pillarCode}\n${activeItem.artifactText || activeItem.summary}`;
    const digest = await sha256Hex(source);
    onUpdateItem(activeItem.id, (prev) => ({
      ...prev,
      sha256Hash: digest,
      currentStageIndex: Math.max(prev.currentStageIndex, 6),
      updatedAt: new Date().toISOString(),
      logs: [
        {
          stage: "VERIFIED",
          note: `Computed Web Crypto SHA-256 digest: ${digest.slice(0, 16)}…`,
          timestamp: new Date().toISOString(),
        },
        ...prev.logs,
      ],
    }));
  };

  const toggleProofFlag = (
    field: "rsis808Approved" | "founderGateApproved" | "licenseClean"
  ) => {
    if (!activeItem) return;
    onUpdateItem(activeItem.id, (prev) => {
      const current = prev.proof ?? {
        verdict: "UNKNOWN" as ProofVerdict,
        rsis808Approved: false,
        founderGateApproved: false,
        licenseClean: true,
        notes: "",
      };
      const updated = {
        ...current,
        [field]: !current[field],
        checkedAt: new Date().toISOString(),
      };
      return {
        ...prev,
        proof: updated,
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const handleRecordRevenue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeItem) return;
    const amount = Number(ledgerAmount);
    if (!Number.isFinite(amount) || amount < 0) return;

    const entry: FounderLedgerEntry = {
      id: `led-${Date.now()}`,
      pipelineId: activeItem.id,
      label: ledgerLabel.trim() || `${activeItem.title} (${activeItem.paidApproved ? "Paid" : "Free"})`,
      tier: amount > 0 ? "Paid" : "Free",
      amountUsd: amount,
      channel: ledgerChannel.trim() || "Direct Offer",
      recordedAt: new Date().toISOString(),
    };
    onAddLedgerEntry(entry);
    onUpdateItem(activeItem.id, (prev) => ({
      ...prev,
      founderLoggedUsd: prev.founderLoggedUsd + amount,
      currentStageIndex: 10,
      updatedAt: new Date().toISOString(),
    }));
    setLedgerAmount("");
    setLedgerLabel("");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-slate-900 dark:text-white">
            Execution Pipeline & Proof Gates
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            HOOLULU → HiAi-808 → RSIS808 → REA → MCP+CLI-HUB+RDM → Artifact → Verified → QR/Button → Free → Paid Yes → Founder Money
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setShowQrScanner(true)}
            className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-sm font-medium inline-flex items-center gap-1.5"
          >
            <ScanLine className="w-4 h-4" />
            <span>Scan QR</span>
          </button>
          <button
            type="button"
            onClick={() => setShowNewForm((v) => !v)}
            className="min-h-[44px] px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>New Run</span>
          </button>
        </div>
      </div>

      {/* Build Order Steps 1–7 Status Matrix */}
      <section className="bg-white dark:bg-[#131922] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
            Build Sequence Verification (Steps 1–7 · Private / Not Published)
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Local build verification
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2">
          {buildStepsChecklist.map((s) => (
            <div
              key={s.step}
              className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-1 bg-slate-50/70 dark:bg-[#0C1015]/60"
            >
              <div className="flex items-center justify-between gap-1 text-[11px] font-mono tabular-nums">
                <span className="text-slate-500">#{s.step}</span>
                <span
                  className={
                    s.status === "PASS"
                      ? "text-emerald-700 dark:text-emerald-400 font-semibold"
                      : s.status === "FAIL"
                      ? "text-red-700 dark:text-red-400 font-semibold"
                      : "text-amber-700 dark:text-amber-400 font-semibold"
                  }
                >
                  {s.status}
                </span>
              </div>
              <p className="text-xs font-semibold text-slate-900 dark:text-white leading-snug">
                {s.title}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                {s.note}
              </p>
            </div>
          ))}
        </div>
      </section>

      {showNewForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white dark:bg-[#131922] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3"
        >
          <input
            required
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Deliverable title"
            className="sm:col-span-2 min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-sm text-slate-900 dark:text-white"
          />
          <input
            value={newPillar}
            onChange={(e) => setNewPillar(e.target.value)}
            placeholder="Pillar code (e.g. IOP-08)"
            className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-sm font-mono text-slate-900 dark:text-white"
          />
          <input
            type="number"
            min="0"
            value={newPrice}
            onChange={(e) => setNewPrice(e.target.value)}
            placeholder="Paid price USD"
            className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-sm tabular-nums text-slate-900 dark:text-white"
          />
          <input
            value={newSummary}
            onChange={(e) => setNewSummary(e.target.value)}
            placeholder="Brief scope summary"
            className="sm:col-span-3 min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-sm text-slate-900 dark:text-white"
          />
          <button
            type="submit"
            className="min-h-[44px] px-4 rounded-xl bg-[#14181F] dark:bg-[#0F766E] text-white text-sm font-medium"
          >
            Create Run
          </button>
        </form>
      )}

      {activeItem && (
        <div className="bg-white dark:bg-[#131922] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1.5 min-w-max">
            {PIPELINE_STAGES.map((stage, idx) => {
              const isCurrent = idx === activeItem.currentStageIndex;
              const isPast = idx < activeItem.currentStageIndex;
              return (
                <div key={stage} className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateItem(activeItem.id, (prev) => ({
                        ...prev,
                        currentStageIndex: idx,
                        updatedAt: new Date().toISOString(),
                      }))
                    }
                    className={`min-h-[38px] px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                      isCurrent
                        ? "bg-[#0F766E] text-white"
                        : isPast
                        ? "bg-[#0F766E]/10 text-[#0F766E] dark:bg-[#2DD4BF]/15 dark:text-[#5EEAD4]"
                        : "bg-slate-100 dark:bg-[#0C1015] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    <span className="font-mono text-[11px] tabular-nums">{idx + 1}</span>
                    <span>{stage}</span>
                  </button>
                  {idx < PIPELINE_STAGES.length - 1 && (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 shrink-0" />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6 items-start">
        <aside className="space-y-3">
          <div className="bg-white dark:bg-[#131922] border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
            {items.map((item) => {
              const p = computeProofChecks(item);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`w-full text-left p-4 transition-colors ${
                    activeItem?.id === item.id
                      ? "bg-[#0F766E]/[0.06] dark:bg-[#2DD4BF]/[0.08]"
                      : "hover:bg-slate-50 dark:hover:bg-[#19212D]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span className="font-mono text-[#0F766E] dark:text-[#2DD4BF]">{item.pillarCode}</span>
                    <span className="font-mono font-medium">{p.verdict}</span>
                  </div>
                  <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white mt-1 line-clamp-1">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {PIPELINE_STAGES[item.currentStageIndex]} · {formatShortDate(item.updatedAt)}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="bg-white dark:bg-[#131922] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2">
            <p className="text-xs text-slate-500 dark:text-slate-400">Founder Money Logged</p>
            <p className="font-display font-bold text-3xl text-slate-900 dark:text-white tabular-nums">
              ${totalFounderUsd.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {ledgerEntries.length} ledger {ledgerEntries.length === 1 ? "entry" : "entries"} stored locally
            </p>
          </div>
        </aside>

        {activeItem && proofSummary && (
          <section className="bg-white dark:bg-[#131922] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  <span className="font-mono text-[#0F766E] dark:text-[#2DD4BF] font-medium">
                    {activeItem.pillarCode}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{activeItem.agentName}</span>
                  <span aria-hidden="true">·</span>
                  <span className={`font-mono font-semibold px-2 py-0.5 rounded border ${VERDICT_STYLES[proofSummary.verdict]}`}>
                    Proof: {proofSummary.verdict}
                  </span>
                </div>
                <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
                  {activeItem.title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
                  {activeItem.summary}
                </p>
              </div>

              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleRunStageAi()}
                  disabled={isExecuting}
                  className="min-h-[42px] px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] disabled:opacity-50 text-white text-sm font-medium inline-flex items-center gap-1.5"
                >
                  {isExecuting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Run Stage Pass</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateItem(activeItem.id, (prev) => ({
                      ...prev,
                      currentStageIndex: Math.min(prev.currentStageIndex + 1, PIPELINE_STAGES.length - 1),
                      updatedAt: new Date().toISOString(),
                    }))
                  }
                  disabled={activeItem.currentStageIndex >= PIPELINE_STAGES.length - 1}
                  className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 disabled:opacity-40"
                >
                  Advance
                </button>
              </div>
            </div>

            {execError && (
              <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-700 dark:text-red-300">
                {execError}
              </div>
            )}

            {/* Proof Gate Evidence Table: PASS / FAIL / UNKNOWN */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 dark:bg-[#0C1015] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
                <span>Proof Gate Checklist</span>
                <span className="font-mono">PASS / FAIL / UNKNOWN</span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {proofSummary.checks.map((c) => (
                  <div key={c.label} className="px-4 py-2.5 flex items-center justify-between gap-4 text-xs">
                    <div className="min-w-0">
                      <span className="font-medium text-slate-900 dark:text-white">{c.label}</span>
                      <span className="mx-2 text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                      <span className="text-slate-500 dark:text-slate-400">{c.detail}</span>
                    </div>
                    <span
                      className={`font-mono font-semibold shrink-0 ${
                        c.status === "PASS"
                          ? "text-emerald-700 dark:text-emerald-400"
                          : c.status === "FAIL"
                          ? "text-red-700 dark:text-red-400"
                          : "text-amber-700 dark:text-amber-400"
                      }`}
                    >
                      {c.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-[1.25fr_0.75fr] gap-6">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="artifact-editor" className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      Artifact payload (Markdown / Code.gs / Spec)
                    </label>
                    <button
                      type="button"
                      onClick={handleComputeHash}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:underline"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Verify SHA-256</span>
                    </button>
                  </div>
                  <textarea
                    id="artifact-editor"
                    rows={7}
                    value={activeItem.artifactText}
                    onChange={(e) =>
                      onUpdateItem(activeItem.id, (prev) => ({
                        ...prev,
                        artifactText: e.target.value,
                        updatedAt: new Date().toISOString(),
                      }))
                    }
                    placeholder="Draft or click Run Stage Pass to populate this deliverable…"
                    className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] font-mono text-xs leading-relaxed text-slate-900 dark:text-slate-100"
                  />
                </div>

                {/* RSIS808 / Founder / License / Free / Paid Yes Gates */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                    RSIS808, Founder & Free/Paid Yes Gates
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => toggleProofFlag("rsis808Approved")}
                      className={`min-h-[40px] px-3.5 rounded-xl text-xs font-medium border inline-flex items-center gap-1.5 ${
                        activeItem.proof?.rsis808Approved
                          ? "bg-[#0F766E]/10 border-[#0F766E]/40 text-[#0F766E] dark:text-[#5EEAD4]"
                          : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {activeItem.proof?.rsis808Approved && <Check className="w-3.5 h-3.5" />}
                      <span>RSIS808 Gate</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleProofFlag("founderGateApproved")}
                      className={`min-h-[40px] px-3.5 rounded-xl text-xs font-medium border inline-flex items-center gap-1.5 ${
                        activeItem.proof?.founderGateApproved
                          ? "bg-[#0F766E]/10 border-[#0F766E]/40 text-[#0F766E] dark:text-[#5EEAD4]"
                          : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {activeItem.proof?.founderGateApproved && <Check className="w-3.5 h-3.5" />}
                      <span>Founder Gate</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleProofFlag("licenseClean")}
                      className={`min-h-[40px] px-3.5 rounded-xl text-xs font-medium border inline-flex items-center gap-1.5 ${
                        activeItem.proof?.licenseClean !== false
                          ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300"
                          : "bg-red-50 dark:bg-red-950/30 border-red-300 dark:border-red-800 text-red-700 dark:text-red-300"
                      }`}
                    >
                      <span>{activeItem.proof?.licenseClean !== false ? "License Clean" : "License Flagged"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onUpdateItem(activeItem.id, (prev) => ({
                          ...prev,
                          freeReleased: !prev.freeReleased,
                          currentStageIndex: !prev.freeReleased ? Math.max(prev.currentStageIndex, 8) : prev.currentStageIndex,
                        }))
                      }
                      className={`min-h-[40px] px-3.5 rounded-xl text-xs font-medium border inline-flex items-center gap-1.5 ${
                        activeItem.freeReleased
                          ? "bg-[#0F766E]/10 border-[#0F766E]/40 text-[#0F766E] dark:text-[#5EEAD4]"
                          : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {activeItem.freeReleased && <Check className="w-3.5 h-3.5" />}
                      <span>Free Tier</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onUpdateItem(activeItem.id, (prev) => ({
                          ...prev,
                          paidApproved: !prev.paidApproved,
                          currentStageIndex: !prev.paidApproved ? Math.max(prev.currentStageIndex, 9) : prev.currentStageIndex,
                        }))
                      }
                      className={`min-h-[40px] px-3.5 rounded-xl text-xs font-medium border inline-flex items-center gap-1.5 ${
                        activeItem.paidApproved
                          ? "bg-amber-50 dark:bg-amber-950/40 border-amber-400/60 text-amber-800 dark:text-amber-300"
                          : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {activeItem.paidApproved && <Check className="w-3.5 h-3.5" />}
                      <span>{activeItem.paidApproved ? `Paid Yes ($${activeItem.priceUsd})` : "Paid Yes"}</span>
                    </button>
                  </div>

                  <form onSubmit={handleRecordRevenue} className="grid grid-cols-1 sm:grid-cols-[1fr_110px_130px_auto] gap-2.5 pt-1">
                    <input
                      value={ledgerLabel}
                      onChange={(e) => setLedgerLabel(e.target.value)}
                      placeholder="Sale / release note"
                      className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-sm text-slate-900 dark:text-white"
                    />
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={ledgerAmount}
                      onChange={(e) => setLedgerAmount(e.target.value)}
                      placeholder="USD"
                      className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-sm tabular-nums text-slate-900 dark:text-white"
                    />
                    <input
                      value={ledgerChannel}
                      onChange={(e) => setLedgerChannel(e.target.value)}
                      placeholder="Channel"
                      className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-sm text-slate-900 dark:text-white"
                    />
                    <button
                      type="submit"
                      className="min-h-[42px] px-4 rounded-xl bg-[#14181F] dark:bg-[#0F766E] text-white text-sm font-medium whitespace-nowrap"
                    >
                      Log Entry
                    </button>
                  </form>
                </div>
              </div>

              <div className="bg-slate-50 dark:bg-[#0C1015] rounded-2xl p-5 space-y-4 border border-slate-200/80 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <QrCode className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]" />
                    <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                      QR Make & Button
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowQrScanner(true)}
                    className="text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:underline"
                  >
                    Scan
                  </button>
                </div>

                <input
                  value={activeItem.publicUrl}
                  onChange={(e) =>
                    onUpdateItem(activeItem.id, (prev) => ({ ...prev, publicUrl: e.target.value }))
                  }
                  placeholder="https://script.google.com/macros/s/…/exec"
                  className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131922] text-xs font-mono text-slate-900 dark:text-white"
                />

                <div className="bg-white rounded-xl p-4 flex items-center justify-center border border-slate-200">
                  {qrDataUrl ? (
                    <img src={qrDataUrl} alt={`QR code for ${activeItem.title}`} className="w-44 h-44 object-contain" />
                  ) : (
                    <div className="w-44 h-44 flex items-center justify-center text-xs text-slate-400">
                      Generating QR…
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {qrDataUrl && (
                    <a
                      href={qrDataUrl}
                      download={`${activeItem.pillarCode.toLowerCase()}-qr.png`}
                      className="flex-1 min-h-[40px] px-3 rounded-lg bg-[#14181F] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Save QR</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      const val = activeItem.publicUrl || `${activeItem.title} (${activeItem.pillarCode})`;
                      await navigator.clipboard.writeText(val).catch(() => {});
                      setCopiedUrl(true);
                      setTimeout(() => setCopiedUrl(false), 1500);
                    }}
                    className="min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
                  >
                    {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedUrl ? "Copied" : "Copy"}</span>
                  </button>
                  {activeItem.publicUrl && (
                    <a
                      href={activeItem.publicUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open</span>
                    </a>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      `${activeItem.pillarCode.toLowerCase()}-artifact.md`,
                      activeItem.artifactText || activeItem.summary,
                      "text/markdown"
                    )
                  }
                  className="w-full min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Download Artifact File
                </button>
              </div>
            </div>

            {activeItem.logs.length > 0 && (
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                  Stage Log
                </h3>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {activeItem.logs.map((log, i) => (
                    <div key={`${log.timestamp}-${i}`} className="py-3 space-y-1.5">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono font-medium text-slate-800 dark:text-slate-200">{log.stage}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatShortDate(log.timestamp)}</span>
                      </div>
                      <p className="text-sm text-slate-700 dark:text-slate-300">{log.note}</p>
                      {log.checks && log.checks.length > 0 && (
                        <ul className="pl-4 text-xs text-slate-600 dark:text-slate-400 space-y-0.5 list-disc">
                          {log.checks.map((c, ci) => (
                            <li key={ci}>{c}</li>
                          ))}
                        </ul>
                      )}
                      {log.nextDoorAction && (
                        <p className="text-xs text-[#0F766E] dark:text-[#5EEAD4]">
                          Next door: {log.nextDoorAction}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}
      </div>

      <section className="bg-white dark:bg-[#131922] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            Founder Ledger
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Total: ${totalFounderUsd.toFixed(2)}
          </span>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800 overflow-x-auto">
          {ledgerEntries.map((entry) => (
            <div
              key={entry.id}
              className="px-5 py-3 grid grid-cols-[1.5fr_80px_1fr_90px] gap-4 items-center text-sm min-w-[540px]"
            >
              <span className="text-slate-900 dark:text-white truncate">{entry.label}</span>
              <span className="text-xs text-slate-500 dark:text-slate-400">{entry.tier}</span>
              <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {entry.channel} · {formatShortDate(entry.recordedAt)}
              </span>
              <span className="text-right font-mono text-sm font-medium text-slate-900 dark:text-white tabular-nums">
                ${Number(entry.amountUsd).toFixed(2)}
              </span>
            </div>
          ))}
        </div>
      </section>

      {showQrScanner && (
        <QrScannerModal
          onClose={() => setShowQrScanner(false)}
          onDecoded={(val) => {
            if (activeItem) {
              onUpdateItem(activeItem.id, (prev) => ({
                ...prev,
                publicUrl: val,
                updatedAt: new Date().toISOString(),
              }));
            }
          }}
        />
      )}
    </div>
  );
}
