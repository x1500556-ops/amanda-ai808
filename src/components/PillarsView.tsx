import { useMemo, useState } from "react";
import { Search, Plus, ArrowUpRight, Download, X, Layers } from "lucide-react";
import type { CueAgent, Pillar, PillarDomain } from "../types";
import { PILLAR_DOMAINS } from "../data/pillars";
import { ASSETS, buildObsidianMarkdown, downloadTextFile } from "../utils/studio";

interface PillarsViewProps {
  pillars: Pillar[];
  agents: CueAgent[];
  onAddCustomPillar: (pillar: Pillar) => void;
  onLaunchInStudio: (pillarId: string, agentId?: string, starterPrompt?: string) => void;
  onStartPipeline: (pillar: Pillar) => void;
  initialTab?: "catalog" | "iop" | "agents" | "builder";
}

export function PillarsView({
  pillars,
  agents,
  onAddCustomPillar,
  onLaunchInStudio,
  onStartPipeline,
  initialTab = "catalog",
}: PillarsViewProps) {
  const [tab, setTab] = useState<"catalog" | "iop" | "agents" | "builder">(initialTab);
  const [search, setSearch] = useState("");
  const [selectedDomain, setSelectedDomain] = useState<string>("All");
  const [agentTierFilter, setAgentTierFilter] = useState<"all" | "core20" | "slot115" | "custom">("all");
  const [agentSearch, setAgentSearch] = useState("");
  const [activePillar, setActivePillar] = useState<Pillar | null>(null);
  const [brainMode, setBrainMode] = useState<"synthesize" | "architect" | "verify" | "gas">("synthesize");
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const [title, setTitle] = useState("");
  const [domain, setDomain] = useState<PillarDomain>("GAS & BYOX Builders");
  const [summary, setSummary] = useState("");
  const [license, setLicense] = useState<"MIT" | "Apache-2.0" | "CC0-1.0">("MIT");
  const [linkedAgentId, setLinkedAgentId] = useState("cue-02");
  const [triggerType, setTriggerType] = useState<Pillar["triggerType"]>("chat");
  const [gasHandler, setGasHandler] = useState("");
  const [inputSchema, setInputSchema] = useState("title: string, context: string");
  const [outputSchema, setOutputSchema] = useState("artifact: markdown | gasCode");
  const [builderNotice, setBuilderNotice] = useState<string | null>(null);

  const iopPillars = useMemo(() => pillars.filter((p) => p.number <= 8), [pillars]);
  const iop8 = iopPillars.find((p) => p.isStandaloneIop8) ?? iopPillars[7];
  const core20Count = agents.filter((a) => a.tier === "core20" || !a.tier).length;
  const slot115Count = agents.filter((a) => a.tier === "slot115").length;
  const customAgentCount = agents.filter((a) => a.tier === "custom").length;

  const filteredPillars = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pillars.filter((p) => {
      if (selectedDomain !== "All" && p.domain !== selectedDomain) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.domain.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q)
      );
    });
  }, [pillars, search, selectedDomain]);

  const filteredAgents = useMemo(() => {
    const q = agentSearch.trim().toLowerCase();
    return agents.filter((a) => {
      if (agentTierFilter !== "all" && (a.tier || "core20") !== agentTierFilter) return false;
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.code.toLowerCase().includes(q) ||
        a.domain.toLowerCase().includes(q) ||
        a.role.toLowerCase().includes(q)
      );
    });
  }, [agents, agentTierFilter, agentSearch]);

  const customCount = pillars.filter((p) => p.isCustom).length;

  const brainModePrompts: Record<typeof brainMode, string> = {
    synthesize: "Synthesize a fresh phone-first creation concept using the 8th IOP Brain² Playground and link it to 2 relevant pillars.",
    architect: "Architect a modular 3-pillar workflow (input, execution, verification) with clean SPDX license headers.",
    verify: "Audit my current idea through the REA verification lens and list concrete PASS/FAIL/UNKNOWN checks before publishing.",
    gas: "Generate a standalone MIT-licensed Google Apps Script BYOX template for the Brain² Playground.",
  };

  const handleCreatePillar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) return;
    const nextNum = Math.max(...pillars.map((p) => p.number), 246) + 1;
    const prefix = domain.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, "X");
    const code = `${prefix}-${nextNum}`;
    const handler =
      gasHandler.trim() ||
      `run${title
        .replace(/[^a-zA-Z0-9\s]/g, "")
        .split(/\s+/)
        .slice(0, 3)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join("")}`;

    const newPillar: Pillar = {
      id: `pillar-custom-${Date.now()}`,
      number: nextNum,
      code,
      title: title.trim(),
      domain,
      summary: summary.trim(),
      license,
      linkedAgentId,
      gasHandler: handler,
      triggerType,
      isCustom: true,
      inputSchema: inputSchema.trim(),
      outputSchema: outputSchema.trim(),
    };

    onAddCustomPillar(newPillar);
    setBuilderNotice(`Created Pillar #${nextNum} (${code}) — ready in Studio, Obsidian Graph, and Pipeline.`);
    setTitle("");
    setSummary("");
    setGasHandler("");
    setActivePillar(newPillar);
    setTab("catalog");
  };

  return (
    <div className="space-y-8">
      {iop8 && (
        <section className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] items-stretch bg-white dark:bg-[#131922] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                <span>Standalone 8th IOP Pillar</span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span className="font-mono">IOP-08</span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span>{pillars.length} Pillars · {core20Count}+{slot115Count} Cue Slots</span>
              </div>
              <h1 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-slate-900 dark:text-white text-balance">
                Brain² Agent Playground
              </h1>
              <p className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
                Run multi-agent experiments in isolation, forge modular pillars past #246, and explore {core20Count} core Cue agents plus {slot115Count} extended specialist slots.
              </p>
            </div>

            <div className="space-y-3">
              <div className="inline-flex flex-wrap gap-1 p-1 bg-slate-100 dark:bg-[#0C1015] rounded-lg">
                {(
                  [
                    ["synthesize", "Synthesize"],
                    ["architect", "Architect"],
                    ["verify", "Verify"],
                    ["gas", "GAS Export"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setBrainMode(id)}
                    className={`min-h-[36px] px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      brainMode === id
                        ? "bg-white dark:bg-[#1A222E] text-slate-900 dark:text-white shadow-sm"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onLaunchInStudio(iop8.id, iop8.linkedAgentId, brainModePrompts[brainMode])}
                  className="min-h-[44px] px-5 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <span>Open in Studio</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setTab("builder")}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>Build New Pillar</span>
                </button>
              </div>
            </div>
          </div>

          <div className="bg-slate-100 dark:bg-[#0C1015] min-h-[220px] lg:min-h-full relative overflow-hidden">
            {!heroImgFailed ? (
              <img
                src={ASSETS.brain2Visual}
                alt="Isometric architectural model representing the 8th IOP Brain² modular pillar"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-slate-500">
                <Layers className="w-10 h-10 mb-2" />
                <span className="font-display font-semibold">IOP-08 Brain²</span>
              </div>
            )}
          </div>
        </section>
      )}

      {builderNotice && (
        <div className="rounded-xl border border-[#0F766E]/30 bg-[#0F766E]/5 dark:bg-[#2DD4BF]/10 px-4 py-3 text-sm text-[#0F766E] dark:text-[#5EEAD4] flex items-center justify-between gap-4">
          <span>{builderNotice}</span>
          <button type="button" onClick={() => setBuilderNotice(null)} className="text-xs underline shrink-0">
            Dismiss
          </button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-[#131922] rounded-xl overflow-x-auto no-scrollbar">
          {[
            { id: "catalog" as const, label: `All Pillars (${pillars.length})` },
            { id: "iop" as const, label: "8 Core IOP" },
            { id: "agents" as const, label: `Cue Agents (${agents.length})` },
            { id: "builder" as const, label: "Build Pillar" },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[38px] px-3.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                tab === item.id
                  ? "bg-white dark:bg-[#1D2634] text-slate-900 dark:text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          <span>246+ pillars ({customCount} custom)</span>
          <span className="mx-1.5" aria-hidden="true">·</span>
          <span>{core20Count} Core + {slot115Count} X115{customAgentCount > 0 ? ` + ${customAgentCount}` : ""}</span>
        </div>
      </div>

      {tab === "catalog" && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search all 246+ pillars by code, title, or domain…"
                className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131922] text-sm text-slate-900 dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
              />
            </div>

            <select
              value={selectedDomain}
              onChange={(e) => setSelectedDomain(e.target.value)}
              aria-label="Filter pillars by domain"
              className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131922] text-sm text-slate-900 dark:text-white"
            >
              <option value="All">All domains ({pillars.length})</option>
              {PILLAR_DOMAINS.map((d) => (
                <option key={d} value={d}>
                  {d} ({pillars.filter((p) => p.domain === d).length})
                </option>
              ))}
            </select>
          </div>

          <div className="bg-white dark:bg-[#131922] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="hidden md:grid grid-cols-[76px_110px_1.5fr_1fr_90px_100px] gap-4 px-5 py-3 text-xs font-medium text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
              <span>#</span>
              <span>Code</span>
              <span>Pillar</span>
              <span>Domain</span>
              <span>License</span>
              <span className="text-right">Action</span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[600px] overflow-y-auto">
              {filteredPillars.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  No pillars match "{search}". Clear the filter or build a custom pillar.
                </div>
              ) : (
                filteredPillars.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setActivePillar(p)}
                    className="w-full text-left px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-[#19212D] transition-colors grid grid-cols-1 md:grid-cols-[76px_110px_1.5fr_1fr_90px_100px] gap-1 md:gap-4 items-center min-h-[56px]"
                  >
                    <span className="hidden md:block font-mono text-xs text-slate-400 tabular-nums">
                      {String(p.number).padStart(3, "0")}
                    </span>
                    <span className="font-mono text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
                      {p.code}
                      {p.isCustom ? " · Custom" : p.isStandaloneIop8 ? " · Standalone" : ""}
                    </span>
                    <span className="font-medium text-sm text-slate-900 dark:text-white truncate">
                      {p.title}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {p.domain}
                    </span>
                    <span className="hidden md:block text-xs text-slate-500 dark:text-slate-400">
                      {p.license}
                    </span>
                    <span className="hidden md:block text-right text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF]">
                      Inspect
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </section>
      )}

      {tab === "iop" && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {iopPillars.map((p) => {
            const agent = agents.find((a) => a.id === p.linkedAgentId);
            return (
              <div
                key={p.id}
                className={`rounded-2xl border p-6 flex flex-col justify-between gap-4 ${
                  p.isStandaloneIop8
                    ? "bg-[#0F766E]/[0.04] dark:bg-[#2DD4BF]/[0.06] border-[#0F766E]/40 dark:border-[#2DD4BF]/40"
                    : "bg-white dark:bg-[#131922] border-slate-200 dark:border-slate-800"
                }`}
              >
                <div className="space-y-2">
                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span className="font-mono font-medium text-[#0F766E] dark:text-[#2DD4BF]">{p.code}</span>
                    <span className="mx-2" aria-hidden="true">·</span>
                    <span>{p.isStandaloneIop8 ? "Standalone Playground" : `Core IOP ${p.number}`}</span>
                    <span className="mx-2" aria-hidden="true">·</span>
                    <span>{p.license}</span>
                  </div>
                  <h3 className="font-display font-semibold text-lg text-slate-900 dark:text-white">
                    {p.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{p.summary}</p>
                </div>
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    Agent: {agent?.name ?? "Studio"}
                  </span>
                  <button
                    type="button"
                    onClick={() => onLaunchInStudio(p.id, p.linkedAgentId)}
                    className="text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:underline whitespace-nowrap min-h-[32px] inline-flex items-center gap-1"
                  >
                    <span>Run in Studio</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {tab === "agents" && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="inline-flex gap-1 p-1 bg-slate-200/70 dark:bg-[#131922] rounded-xl overflow-x-auto no-scrollbar">
              {[
                { id: "all" as const, label: `All (${agents.length})` },
                { id: "core20" as const, label: `20 Core Cue` },
                { id: "slot115" as const, label: `115 Cue Slots` },
                { id: "custom" as const, label: `Custom (${customAgentCount})` },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setAgentTierFilter(f.id)}
                  className={`min-h-[36px] px-3 text-xs font-medium rounded-lg whitespace-nowrap ${
                    agentTierFilter === f.id
                      ? "bg-white dark:bg-[#1D2634] text-slate-900 dark:text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="relative sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={agentSearch}
                onChange={(e) => setAgentSearch(e.target.value)}
                placeholder="Search Cue agents…"
                className="w-full min-h-[40px] pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131922] text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[680px] overflow-y-auto pr-1">
            {filteredAgents.map((a) => (
              <div
                key={a.id}
                className="bg-white dark:bg-[#131922] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span className="font-mono font-medium text-[#0F766E] dark:text-[#2DD4BF]">{a.code}</span>
                    <span className="mx-2" aria-hidden="true">·</span>
                    <span>{a.tier === "slot115" ? "X115 Slot" : a.tier === "custom" ? "Custom" : "Core 20"}</span>
                  </div>
                  <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                    {a.name}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{a.role}</p>
                </div>
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-500 dark:text-slate-400 truncate">{a.domain}</span>
                  <button
                    type="button"
                    onClick={() => onLaunchInStudio("pillar-8", a.id)}
                    className="font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:underline whitespace-nowrap min-h-[32px] inline-flex items-center gap-1"
                  >
                    <span>Chat</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === "builder" && (
        <section className="max-w-2xl bg-white dark:bg-[#131922] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            <h2 className="font-display font-semibold text-2xl text-slate-900 dark:text-white">
              Build Modular Pillar #{Math.max(...pillars.map((p) => p.number), 246) + 1}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Extend name808 with reusable in-app pillars synced straight to Studio, Pipeline, and your Obsidian Graph.
            </p>
          </div>
          <form onSubmit={handleCreatePillar} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="p-title" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Pillar title
                </label>
                <input
                  id="p-title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Voice Invoice Sheet Sync"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="p-domain" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Domain
                </label>
                <select
                  id="p-domain"
                  value={domain}
                  onChange={(e) => setDomain(e.target.value as PillarDomain)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-sm text-slate-900 dark:text-white"
                >
                  {PILLAR_DOMAINS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="p-agent" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Linked Cue agent
                </label>
                <select
                  id="p-agent"
                  value={linkedAgentId}
                  onChange={(e) => setLinkedAgentId(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-sm text-slate-900 dark:text-white"
                >
                  {agents.slice(0, 20).map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.code} · {a.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="p-summary" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Purpose & deliverable summary
                </label>
                <textarea
                  id="p-summary"
                  required
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Describe what this pillar takes in, transforms, and ships…"
                  className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="p-license" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  License
                </label>
                <select
                  id="p-license"
                  value={license}
                  onChange={(e) => setLicense(e.target.value as "MIT" | "Apache-2.0" | "CC0-1.0")}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-sm text-slate-900 dark:text-white"
                >
                  <option value="MIT">MIT</option>
                  <option value="Apache-2.0">Apache-2.0</option>
                  <option value="CC0-1.0">CC0-1.0</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="p-trigger" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Trigger type
                </label>
                <select
                  id="p-trigger"
                  value={triggerType}
                  onChange={(e) => setTriggerType(e.target.value as Pillar["triggerType"])}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-sm text-slate-900 dark:text-white"
                >
                  <option value="chat">Chat</option>
                  <option value="manual">Manual</option>
                  <option value="webhook">Webhook</option>
                  <option value="schedule">Schedule</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="p-in" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Input schema
                </label>
                <input
                  id="p-in"
                  value={inputSchema}
                  onChange={(e) => setInputSchema(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-sm font-mono text-slate-900 dark:text-white"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="p-out" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Output schema
                </label>
                <input
                  id="p-out"
                  value={outputSchema}
                  onChange={(e) => setOutputSchema(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-sm font-mono text-slate-900 dark:text-white"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="p-gas" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  GAS handler function name (optional)
                </label>
                <input
                  id="p-gas"
                  value={gasHandler}
                  onChange={(e) => setGasHandler(e.target.value)}
                  placeholder="runVoiceInvoiceSync"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-sm font-mono text-slate-900 dark:text-white"
                />
              </div>
            </div>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="submit"
                className="min-h-[44px] px-6 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white text-sm font-medium"
              >
                Save Pillar
              </button>
              <button
                type="button"
                onClick={() => setTab("catalog")}
                className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {activePillar && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setActivePillar(null)}
        >
          <div
            className="w-full sm:max-w-lg bg-white dark:bg-[#131922] rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5 max-h-[88vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto sm:hidden" />
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  <span className="font-mono font-medium text-[#0F766E] dark:text-[#2DD4BF]">
                    #{activePillar.number} {activePillar.code}
                  </span>
                  <span className="mx-2" aria-hidden="true">·</span>
                  <span>{activePillar.domain}</span>
                  <span className="mx-2" aria-hidden="true">·</span>
                  <span>{activePillar.license}</span>
                </div>
                <h3 className="font-display font-bold text-xl text-slate-900 dark:text-white">
                  {activePillar.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivePillar(null)}
                aria-label="Close pillar detail"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{activePillar.summary}</p>
            <div className="bg-slate-50 dark:bg-[#0C1015] rounded-xl p-4 space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">GAS handler</span>
                <span className="font-mono text-slate-800 dark:text-slate-200">{activePillar.gasHandler}()</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Trigger</span>
                <span className="capitalize text-slate-800 dark:text-slate-200">{activePillar.triggerType}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Cue agent</span>
                <span className="text-slate-800 dark:text-slate-200">
                  {agents.find((a) => a.id === activePillar.linkedAgentId)?.name ?? "Hoolulu Intake"}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  onLaunchInStudio(activePillar.id, activePillar.linkedAgentId);
                  setActivePillar(null);
                }}
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white text-sm font-medium inline-flex items-center justify-center gap-1.5"
              >
                <span>Open in Studio</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  onStartPipeline(activePillar);
                  setActivePillar(null);
                }}
                className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                Start Pipeline
              </button>
              <button
                type="button"
                onClick={() => {
                  const md = buildObsidianMarkdown({
                    title: activePillar.title,
                    pillarCode: activePillar.code,
                    agentName: agents.find((a) => a.id === activePillar.linkedAgentId)?.name,
                    license: activePillar.license,
                    body: `${activePillar.summary}\n\n## GAS Handler\n\`\`\`javascript\nfunction ${activePillar.gasHandler}(input) {\n  return { ok: true, pillar: "${activePillar.code}", input };\n}\n\`\`\``,
                  });
                  downloadTextFile(`${activePillar.code.toLowerCase()}.md`, md, "text/markdown");
                }}
                className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5 text-sm"
              >
                <Download className="w-4 h-4" />
                <span>.md</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
