import { useEffect, useMemo, useState } from "react";
import {
  MessageSquare,
  Layers,
  GitBranch,
  Store,
  DoorOpen,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ChevronRight,
  ChevronDown,
  Menu,
  X,
  Moon,
  Sun,
  Terminal,
} from "lucide-react";
import { CUE_AGENTS } from "./data/cueAgents";
import { ALL_BASE_PILLARS } from "./data/pillars";
import {
  INITIAL_LEDGER_ENTRIES,
  INITIAL_PIPELINE_ITEMS,
  PRELOADED_MARKET_ITEMS,
} from "./data/marketplace";
import type {
  ChatMessage,
  CreationMode,
  CueAgent,
  DoorsConfig,
  FounderLedgerEntry,
  MarketItem,
  NavSection,
  Pillar,
  PipelineItem,
  StudioWorkspaceState,
} from "./types";
import { DEFAULT_DOORS, downloadTextFile } from "./utils/studio";
import { StudioView } from "./components/StudioView";
import { PillarsView } from "./components/PillarsView";
import { PipelineView } from "./components/PipelineView";
import { MarketplaceView } from "./components/MarketplaceView";
import { DoorsView } from "./components/DoorsView";
import { CommandPalette } from "./components/CommandPalette";
import { DfySetupPanel } from "./components/DfySetupPanel";

const STORAGE_KEY = "name808_workspace_v2";
const THEME_KEY = "name808_theme_v2";

interface ActivityLogItem {
  id: string;
  time: string;
  scope: string;
  message: string;
}

interface NavTreeEntry {
  id: NavSection;
  label: string;
  icon: typeof MessageSquare;
  subPages: Array<{ id: string; label: string }>;
}

const NAV_TREE: NavTreeEntry[] = [
  {
    id: "studio",
    label: "Studio",
    icon: MessageSquare,
    subPages: [
      { id: "studio", label: "One-Chat Creation" },
      { id: "byox_gas", label: "BYOX GAS Mode" },
      { id: "obsidian_note", label: "Obsidian Note Mode" },
    ],
  },
  {
    id: "pillars",
    label: "Pillars",
    icon: Layers,
    subPages: [
      { id: "catalog", label: "All 246+ Pillars" },
      { id: "iop", label: "8 Core IOP & Brain²" },
      { id: "agents", label: "135 Cue Agents" },
      { id: "builder", label: "Build New Pillar" },
    ],
  },
  {
    id: "pipeline",
    label: "Pipeline",
    icon: GitBranch,
    subPages: [
      { id: "gates", label: "Gates 1–7 & Proof" },
    ],
  },
  {
    id: "market",
    label: "Market",
    icon: Store,
    subPages: [
      { id: "all", label: "GAS & Muse Registry" },
    ],
  },
  {
    id: "doors",
    label: "Doors",
    icon: DoorOpen,
    subPages: [
      { id: "bridges", label: "Obsidian, GitHub & Termux" },
    ],
  },
];

function nowStamp(): string {
  return new Date().toLocaleTimeString("en-US", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function loadWorkspace(): StudioWorkspaceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem("name808_workspace_v1");
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StudioWorkspaceState>;
      return {
        messages: Array.isArray(parsed.messages) ? parsed.messages : [],
        customPillars: Array.isArray(parsed.customPillars) ? parsed.customPillars : [],
        customAgents: Array.isArray(parsed.customAgents) ? parsed.customAgents : [],
        pipelineItems:
          Array.isArray(parsed.pipelineItems) && parsed.pipelineItems.length > 0
            ? parsed.pipelineItems
            : INITIAL_PIPELINE_ITEMS,
        customMarketItems: Array.isArray(parsed.customMarketItems)
          ? parsed.customMarketItems
          : [],
        ledgerEntries:
          Array.isArray(parsed.ledgerEntries) && parsed.ledgerEntries.length > 0
            ? parsed.ledgerEntries
            : INITIAL_LEDGER_ENTRIES,
        doors: {
          ...DEFAULT_DOORS,
          ...(parsed.doors || {}),
          githubA: { ...DEFAULT_DOORS.githubA, ...(parsed.doors?.githubA || {}) },
          githubB: { ...DEFAULT_DOORS.githubB, ...(parsed.doors?.githubB || {}) },
        },
      };
    }
  } catch {
    // Fallback cleanly if storage is corrupted
  }
  return {
    messages: [],
    customPillars: [],
    customAgents: [],
    pipelineItems: INITIAL_PIPELINE_ITEMS,
    customMarketItems: [],
    ledgerEntries: INITIAL_LEDGER_ENTRIES,
    doors: DEFAULT_DOORS,
  };
}

export default function App() {
  const [section, setSection] = useState<NavSection>("studio");
  const [pillarsInitialTab, setPillarsInitialTab] = useState<
    "catalog" | "iop" | "agents" | "builder"
  >("catalog");
  const [subLabel, setSubLabel] = useState<string>("One-Chat Creation");

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Record<NavSection, boolean>>({
    studio: true,
    pillars: true,
    pipeline: false,
    market: false,
    doors: false,
  });
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [envMode, setEnvMode] = useState<"Preview" | "Production-local">("Preview");
  const [buildStatus, setBuildStatus] = useState<"Ready" | "Building">("Ready");

  const [activityLog, setActivityLog] = useState<ActivityLogItem[]>(() => [
    {
      id: "init-1",
      time: nowStamp(),
      scope: "workspace",
      message: "Loaded name808 workspace locally (8 IOP · 246 pillars · 135 Cue).",
    },
    {
      id: "init-2",
      time: nowStamp(),
      scope: "policy",
      message: "Private build mode active — external publish and spend remain disabled.",
    },
  ]);

  const [workspace, setWorkspace] = useState<StudioWorkspaceState>(() => loadWorkspace());
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      return saved === "light" ? "light" : "dark";
    } catch {
      return "dark";
    }
  });

  const [selectedAgentId, setSelectedAgentId] = useState("cue-02");
  const [selectedPillarId, setSelectedPillarId] = useState("pillar-8");
  const [mode, setMode] = useState<CreationMode>("studio");
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const allPillars = useMemo(
    () => [...ALL_BASE_PILLARS, ...workspace.customPillars],
    [workspace.customPillars]
  );

  const allAgents = useMemo(
    () => [...CUE_AGENTS, ...workspace.customAgents],
    [workspace.customAgents]
  );

  const allMarketItems = useMemo(
    () => [...workspace.customMarketItems, ...PRELOADED_MARKET_ITEMS],
    [workspace.customMarketItems]
  );

  const pushLog = (scope: string, message: string) => {
    setActivityLog((prev) =>
      [{ id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, time: nowStamp(), scope, message }, ...prev].slice(0, 40)
    );
  };

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore quota issues
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
    } catch {
      // Ignore quota issues
    }
  }, [workspace]);

  // Global Ctrl/Cmd+K quick search shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const showNotice = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  const navigateTo = (tab: NavSection, sub?: string) => {
    setSection(tab);
    setMobileDrawerOpen(false);
    if (tab === "studio") {
      if (sub === "byox_gas" || sub === "obsidian_note" || sub === "studio") {
        setMode(sub);
        setSubLabel(
          sub === "byox_gas"
            ? "BYOX GAS Mode"
            : sub === "obsidian_note"
            ? "Obsidian Note Mode"
            : "One-Chat Creation"
        );
      } else {
        setSubLabel("One-Chat Creation");
      }
    } else if (tab === "pillars") {
      const nextSub =
        sub === "iop" || sub === "agents" || sub === "builder" || sub === "catalog"
          ? sub
          : "catalog";
      setPillarsInitialTab(nextSub);
      setSubLabel(
        nextSub === "iop"
          ? "8 Core IOP & Brain²"
          : nextSub === "agents"
          ? "135 Cue Agents"
          : nextSub === "builder"
          ? "Build New Pillar"
          : "All 246+ Pillars"
      );
    } else if (tab === "pipeline") {
      setSubLabel("Gates 1–7 & Proof");
    } else if (tab === "market") {
      setSubLabel("GAS & Muse Registry");
    } else if (tab === "doors") {
      setSubLabel("Obsidian, GitHub & Termux");
    }
    pushLog("nav", `Opened ${tab}${sub ? ` / ${sub}` : ""}.`);
  };

  const handleDfyCopied = (tab: NavSection) => {
    setBuildStatus("Building");
    pushLog("dfy", `Copied one-shot setup command for ${tab}.`);
    showNotice(`Copied ${tab} DFY command.`);
    setTimeout(() => setBuildStatus("Ready"), 700);
  };

  const handleAddMessage = (msg: ChatMessage) => {
    setWorkspace((prev) => ({
      ...prev,
      messages: [...prev.messages, msg].slice(-80),
    }));
    if (msg.role === "assistant") {
      pushLog("studio", `${msg.agentName} responded on ${msg.pillarCode} (${msg.mode}).`);
    }
  };

  const handleClearMessages = () => {
    setWorkspace((prev) => ({ ...prev, messages: [] }));
    pushLog("studio", "Cleared chat thread.");
  };

  const handleAddCustomPillar = (pillar: Pillar) => {
    setWorkspace((prev) => ({
      ...prev,
      customPillars: [...prev.customPillars, pillar],
    }));
    pushLog("pillars", `Created custom pillar ${pillar.code} (${pillar.title}).`);
    showNotice(`Added ${pillar.code} to your pillars.`);
  };

  const handleRegisterAgent = (agent: CueAgent) => {
    setWorkspace((prev) => ({
      ...prev,
      customAgents: [...prev.customAgents, agent],
    }));
    setSelectedAgentId(agent.id);
    pushLog("agents", `Registered custom Cue slot ${agent.code} (${agent.name}).`);
    showNotice(`Added "${agent.name}" to your Cue roster.`);
  };

  const handleUpdateDoors = (patch: Partial<DoorsConfig>) => {
    setWorkspace((prev) => ({
      ...prev,
      doors: { ...prev.doors, ...patch },
    }));
  };

  const handleSendToPipeline = (
    title: string,
    content: string,
    pillarCode: string,
    agentName: string
  ) => {
    const newItem: PipelineItem = {
      id: `pipe-${Date.now()}`,
      title,
      summary: content.slice(0, 180).replace(/\s+/g, " "),
      pillarCode,
      agentName,
      currentStageIndex: 5,
      artifactText: content,
      sha256Hash: "",
      publicUrl: "",
      freeReleased: false,
      paidApproved: false,
      priceUsd: 29,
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
          stage: "ARTIFACT",
          note: "Imported directly from Studio chat output.",
          timestamp: new Date().toISOString(),
        },
      ],
    };
    setWorkspace((prev) => ({
      ...prev,
      pipelineItems: [newItem, ...prev.pipelineItems],
    }));
    navigateTo("pipeline");
    pushLog("pipeline", `Created artifact run "${title}" (${pillarCode}).`);
    showNotice("Saved draft to Pipeline Artifact stage.");
  };

  const handleStartPipelineFromPillar = (pillar: Pillar) => {
    const agent = allAgents.find((a) => a.id === pillar.linkedAgentId) ?? allAgents[0];
    const newItem: PipelineItem = {
      id: `pipe-${Date.now()}`,
      title: pillar.title,
      summary: pillar.summary,
      pillarCode: pillar.code,
      agentName: agent.name,
      currentStageIndex: 0,
      artifactText: "",
      sha256Hash: "",
      publicUrl: "",
      freeReleased: false,
      paidApproved: false,
      priceUsd: 29,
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
          note: `Started pipeline run from Pillar #${pillar.number} (${pillar.code}).`,
          timestamp: new Date().toISOString(),
        },
      ],
    };
    setWorkspace((prev) => ({
      ...prev,
      pipelineItems: [newItem, ...prev.pipelineItems],
    }));
    navigateTo("pipeline");
    pushLog("pipeline", `Started run for ${pillar.code}.`);
    showNotice(`Started pipeline for ${pillar.code}.`);
  };

  const handleUpdatePipelineItem = (
    id: string,
    updater: (item: PipelineItem) => PipelineItem
  ) => {
    setWorkspace((prev) => ({
      ...prev,
      pipelineItems: prev.pipelineItems.map((item) => (item.id === id ? updater(item) : item)),
    }));
  };

  const handleCreatePipelineItem = (item: PipelineItem) => {
    setWorkspace((prev) => ({
      ...prev,
      pipelineItems: [item, ...prev.pipelineItems],
    }));
    pushLog("pipeline", `Created pipeline run "${item.title}".`);
  };

  const handleAddLedgerEntry = (entry: FounderLedgerEntry) => {
    setWorkspace((prev) => ({
      ...prev,
      ledgerEntries: [entry, ...prev.ledgerEntries],
    }));
    pushLog("ledger", `Logged ${entry.tier} entry: $${Number(entry.amountUsd).toFixed(2)}.`);
    showNotice("Recorded entry in Founder Ledger.");
  };

  const handleRegisterMarketItem = (item: MarketItem) => {
    setWorkspace((prev) => ({
      ...prev,
      customMarketItems: [item, ...prev.customMarketItems],
    }));
    pushLog("market", `Registered "${item.title}" (${item.license}).`);
    showNotice(`Registered "${item.title}" in marketplace.`);
  };

  const handleLaunchInStudio = (
    pillarId: string,
    agentId?: string,
    starterPrompt?: string
  ) => {
    setSelectedPillarId(pillarId);
    if (agentId) setSelectedAgentId(agentId);
    if (starterPrompt) setPendingPrompt(starterPrompt);
    navigateTo("studio");
  };

  const handleLaunchSpaceInStudio = (pillarCode: string, starterPrompt: string) => {
    const matched = allPillars.find((p) => p.code === pillarCode);
    if (matched) setSelectedPillarId(matched.id);
    setPendingPrompt(starterPrompt);
    navigateTo("studio");
  };

  const handleExportWorkspace = () => {
    const json = JSON.stringify(workspace, null, 2);
    downloadTextFile(
      `name808-workspace-${new Date().toISOString().slice(0, 10)}.json`,
      json,
      "application/json"
    );
    pushLog("backup", "Exported workspace JSON backup.");
    showNotice("Exported workspace JSON backup.");
  };

  const handleImportWorkspace = (jsonText: string): { ok: boolean; message: string } => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<StudioWorkspaceState>;
      if (!parsed || typeof parsed !== "object") {
        return { ok: false, message: "Invalid JSON backup file." };
      }
      setWorkspace((prev) => ({
        messages: Array.isArray(parsed.messages) ? parsed.messages : prev.messages,
        customPillars: Array.isArray(parsed.customPillars)
          ? parsed.customPillars
          : prev.customPillars,
        customAgents: Array.isArray(parsed.customAgents)
          ? parsed.customAgents
          : prev.customAgents,
        pipelineItems: Array.isArray(parsed.pipelineItems)
          ? parsed.pipelineItems
          : prev.pipelineItems,
        customMarketItems: Array.isArray(parsed.customMarketItems)
          ? parsed.customMarketItems
          : prev.customMarketItems,
        ledgerEntries: Array.isArray(parsed.ledgerEntries)
          ? parsed.ledgerEntries
          : prev.ledgerEntries,
        doors: parsed.doors ? { ...prev.doors, ...parsed.doors } : prev.doors,
      }));
      pushLog("backup", "Imported workspace JSON backup.");
      return { ok: true, message: "Workspace backup imported." };
    } catch {
      return { ok: false, message: "Could not parse backup JSON." };
    }
  };

  const activeNavEntry = NAV_TREE.find((n) => n.id === section) ?? NAV_TREE[0];

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full">
      {/* Workspace switcher header */}
      <div className="h-14 px-3 border-b border-slate-200 dark:border-slate-800/90 flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={() => navigateTo("studio")}
          className="flex items-center gap-2.5 min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14B8A6] rounded-lg px-1 py-1"
        >
          <span className="w-7 h-7 rounded-lg bg-[#0F766E] text-white font-display font-bold text-xs flex items-center justify-center shrink-0">
            n8
          </span>
          {(!sidebarCollapsed || isMobile) && (
            <div className="min-w-0">
              <p className="font-display font-bold text-sm text-slate-900 dark:text-white leading-none truncate">
                name808
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                Brain² · Local
              </p>
            </div>
          )}
        </button>

        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(false)}
            aria-label="Close sidebar"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setSidebarCollapsed((v) => !v)}
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Quick Search Trigger */}
      <div className="p-2.5 shrink-0">
        <button
          type="button"
          onClick={() => {
            setMobileDrawerOpen(false);
            setPaletteOpen(true);
          }}
          className="w-full min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090C11] text-xs text-slate-500 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700 flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14B8A6]"
        >
          <span className="inline-flex items-center gap-2 truncate">
            <Search className="w-3.5 h-3.5 shrink-0" />
            {(!sidebarCollapsed || isMobile) && <span>Quick jump…</span>}
          </span>
          {(!sidebarCollapsed || isMobile) && (
            <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              ⌘K
            </kbd>
          )}
        </button>
      </div>

      {/* Page Tree */}
      <nav aria-label="Workspace pages" className="flex-1 overflow-y-auto px-2 py-1 space-y-1">
        {NAV_TREE.map((item) => {
          const Icon = item.icon;
          const isActive = section === item.id;
          const isExpanded = expandedGroups[item.id] && (!sidebarCollapsed || isMobile);
          return (
            <div key={item.id}>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`flex-1 min-h-[38px] px-2.5 rounded-lg flex items-center gap-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14B8A6] ${
                    isActive
                      ? "bg-[#0F766E]/12 text-[#0F766E] dark:bg-[#14B8A6]/15 dark:text-[#5EEAD4]"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {(!sidebarCollapsed || isMobile) && (
                    <span className="truncate">{item.label}</span>
                  )}
                </button>
                {(!sidebarCollapsed || isMobile) && item.subPages.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Toggle ${item.label} sub-pages`}
                    onClick={() =>
                      setExpandedGroups((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                    }
                    className="min-h-[32px] min-w-[28px] flex items-center justify-center rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>

              {isExpanded && item.subPages.length > 1 && (
                <div className="mt-0.5 ml-5 pl-2.5 border-l border-slate-200 dark:border-slate-800 space-y-0.5">
                  {item.subPages.map((sp) => (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => navigateTo(item.id, sp.id)}
                      className={`w-full text-left min-h-[32px] px-2 rounded-md text-xs transition-colors truncate ${
                        isActive && subLabel === sp.label
                          ? "text-slate-900 dark:text-white font-medium bg-slate-100 dark:bg-slate-800/60"
                          : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                      }`}
                    >
                      {sp.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Sidebar Footer */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800/90 space-y-2 shrink-0">
        {(!sidebarCollapsed || isMobile) && (
          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums px-1">
            8 IOP · {allPillars.length}P · {allAgents.length} Cue
          </p>
        )}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
            aria-label="Toggle color theme"
            className="flex-1 min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-1.5"
          >
            {theme === "dark" ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            {(!sidebarCollapsed || isMobile) && (
              <span>{theme === "dark" ? "Light" : "Dark"}</span>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileDrawerOpen(false);
              setConsoleOpen((v) => !v);
            }}
            aria-label="Toggle activity console"
            className="min-h-[34px] min-w-[34px] rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center"
          >
            <Terminal className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F4F6F8] dark:bg-[#090C11] text-[#14181F] dark:text-[#EEF1F4] overflow-x-clip">
      {/* Desktop Collapsible Left Sidebar */}
      <aside
        className={`hidden md:flex flex-col shrink-0 sticky top-0 h-screen bg-white dark:bg-[#0E131B] border-r border-slate-200 dark:border-slate-800/90 transition-[width] duration-200 ${
          sidebarCollapsed ? "w-16" : "w-60"
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileDrawerOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <aside
            className="w-72 max-w-[82vw] h-full bg-white dark:bg-[#0E131B] border-r border-slate-200 dark:border-slate-800 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Top Breadcrumb Bar */}
        <header className="sticky top-0 z-30 h-14 bg-white/95 dark:bg-[#0E131B]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/90 px-3 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open workspace menu"
              className="md:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs sm:text-sm min-w-0 truncate">
              <span className="font-display font-bold text-slate-900 dark:text-white shrink-0">
                name808
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="text-slate-600 dark:text-slate-300 shrink-0">
                {activeNavEntry.label}
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 hidden sm:block shrink-0" />
              <span className="text-slate-500 dark:text-slate-400 truncate hidden sm:block">
                {subLabel}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Open quick search"
              className="min-h-[36px] px-2.5 sm:px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090C11] text-xs text-slate-600 dark:text-slate-300 inline-flex items-center gap-1.5 hover:border-slate-300 dark:hover:border-slate-700"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden lg:inline font-mono text-[10px] px-1 py-0.5 rounded bg-slate-200 dark:bg-slate-800">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => navigateTo("pillars", "builder")}
              className="min-h-[36px] px-3.5 rounded-lg bg-[#0F766E] hover:bg-[#0D655E] text-white text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
            >
              New Pillar
            </button>
          </div>
        </header>

        {/* Scrollable Workspace Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 pt-4 sm:pt-6 pb-24 md:pb-12 space-y-5 min-w-0">
          {/* Deployment-Console Project Header Card */}
          <section className="bg-white dark:bg-[#11161F] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                <h1 className="font-display font-bold text-lg sm:text-xl text-slate-900 dark:text-white tracking-tight">
                  name808 workspace
                </h1>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
                    buildStatus === "Ready"
                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                      : "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30"
                  }`}
                >
                  {buildStatus}
                </span>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {(["Preview", "Production-local"] as const).map((env) => (
                  <button
                    key={env}
                    type="button"
                    onClick={() => {
                      setEnvMode(env);
                      pushLog("env", `Switched view context to ${env}.`);
                    }}
                    className={`min-h-[30px] px-2.5 rounded-md text-[11px] font-mono border transition-colors whitespace-nowrap ${
                      envMode === env
                        ? "bg-[#14181F] dark:bg-[#0F766E]/20 text-white dark:text-[#5EEAD4] border-[#14181F] dark:border-[#0F766E]/50"
                        : "bg-transparent text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    {env}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setConsoleOpen((v) => !v)}
                  className="min-h-[30px] px-2.5 rounded-md text-[11px] font-mono border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  {consoleOpen ? "Hide log" : "Activity log"}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              <div className="rounded-lg border border-slate-200/80 dark:border-slate-800/90 bg-slate-50/70 dark:bg-[#090C11]/60 px-3.5 py-2.5">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Core IOP</p>
                <p className="font-mono font-semibold text-base text-slate-900 dark:text-white tabular-nums mt-0.5">
                  8 IOP
                </p>
              </div>
              <div className="rounded-lg border border-slate-200/80 dark:border-slate-800/90 bg-slate-50/70 dark:bg-[#090C11]/60 px-3.5 py-2.5">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Pillars</p>
                <p className="font-mono font-semibold text-base text-slate-900 dark:text-white tabular-nums mt-0.5">
                  {allPillars.length} pillars
                </p>
              </div>
              <div className="rounded-lg border border-slate-200/80 dark:border-slate-800/90 bg-slate-50/70 dark:bg-[#090C11]/60 px-3.5 py-2.5">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Cue Agents</p>
                <p className="font-mono font-semibold text-base text-slate-900 dark:text-white tabular-nums mt-0.5">
                  {allAgents.length} Cue
                </p>
              </div>
              <div className="rounded-lg border border-slate-200/80 dark:border-slate-800/90 bg-slate-50/70 dark:bg-[#090C11]/60 px-3.5 py-2.5">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Market Registry</p>
                <p className="font-mono font-semibold text-base text-slate-900 dark:text-white tabular-nums mt-0.5">
                  {allMarketItems.length} items
                </p>
              </div>
            </div>
          </section>

          {/* DFY One-Shot Setup Panel (rendered at the top of ALL 5 tabs) */}
          <DfySetupPanel tab={section} onCopied={handleDfyCopied} />

          {/* Active Tab Content */}
          <div className="min-w-0">
            {section === "studio" && (
              <StudioView
                messages={workspace.messages}
                onAddMessage={handleAddMessage}
                onClearMessages={handleClearMessages}
                agents={allAgents}
                pillars={allPillars}
                selectedAgentId={selectedAgentId}
                onSelectAgentId={setSelectedAgentId}
                selectedPillarId={selectedPillarId}
                onSelectPillarId={setSelectedPillarId}
                mode={mode}
                onModeChange={setMode}
                doors={workspace.doors}
                onUpdateDoors={handleUpdateDoors}
                onSendToPipeline={handleSendToPipeline}
                onRegisterAgent={handleRegisterAgent}
                pendingPrompt={pendingPrompt}
                onClearPendingPrompt={() => setPendingPrompt(null)}
              />
            )}

            {section === "pillars" && (
              <PillarsView
                key={pillarsInitialTab}
                pillars={allPillars}
                agents={allAgents}
                onAddCustomPillar={handleAddCustomPillar}
                onLaunchInStudio={handleLaunchInStudio}
                onStartPipeline={handleStartPipelineFromPillar}
                initialTab={pillarsInitialTab}
              />
            )}

            {section === "pipeline" && (
              <PipelineView
                items={workspace.pipelineItems}
                ledgerEntries={workspace.ledgerEntries}
                pillarCount={allPillars.length}
                agentCount={allAgents.length}
                marketCount={allMarketItems.length}
                onCreateItem={handleCreatePipelineItem}
                onUpdateItem={handleUpdatePipelineItem}
                onAddLedgerEntry={handleAddLedgerEntry}
              />
            )}

            {section === "market" && (
              <MarketplaceView
                items={allMarketItems}
                onRegisterItem={handleRegisterMarketItem}
                onLaunchSpaceInStudio={handleLaunchSpaceInStudio}
              />
            )}

            {section === "doors" && (
              <DoorsView
                doors={workspace.doors}
                pillars={allPillars}
                messages={workspace.messages}
                onUpdateDoors={handleUpdateDoors}
                theme={theme}
                onToggleTheme={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
                onExportWorkspace={handleExportWorkspace}
                onImportWorkspace={handleImportWorkspace}
              />
            )}
          </div>

          {/* Collapsible Deployment-Style Activity Log Console */}
          {consoleOpen && (
            <section
              aria-label="Workspace activity console"
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#090C11] text-slate-200 overflow-hidden"
            >
              <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between text-xs font-mono">
                <span className="text-slate-300">Activity log · {envMode}</span>
                <button
                  type="button"
                  onClick={() => setActivityLog([])}
                  className="text-slate-400 hover:text-white"
                >
                  Clear
                </button>
              </div>
              <div className="p-3.5 max-h-48 overflow-y-auto space-y-1.5 font-mono text-[11.5px]">
                {activityLog.length === 0 ? (
                  <p className="text-slate-500">No session events logged yet.</p>
                ) : (
                  activityLog.map((entry) => (
                    <div key={entry.id} className="flex gap-3 leading-relaxed">
                      <span className="text-slate-500 tabular-nums shrink-0">{entry.time}</span>
                      <span className="text-[#2DD4BF] shrink-0 w-16">{entry.scope}</span>
                      <span className="text-slate-200 break-words min-w-0">{entry.message}</span>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}
        </main>

        <footer className="hidden md:block border-t border-slate-200/80 dark:border-slate-800/80 py-4 px-6">
          <div className="max-w-6xl mx-auto flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>name808 · Brain² Workspace (Private Local Build)</span>
            <span>Original BYOX patterns · MIT / Apache-2.0 / CC0-1.0</span>
          </div>
        </footer>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0E131B]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
      >
        <div className="grid grid-cols-5 h-14">
          {NAV_TREE.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-medium transition-colors ${
                  active
                    ? "text-[#0F766E] dark:text-[#2DD4BF]"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                <Icon className="w-[19px] h-[19px]" />
                <span className="leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        pillars={allPillars}
        agents={allAgents}
        onNavigateTab={navigateTo}
        onSelectPillar={(p) => {
          setSelectedPillarId(p.id);
          navigateTo("studio");
          pushLog("jump", `Selected pillar ${p.code} via quick search.`);
        }}
        onSelectAgent={(a) => {
          setSelectedAgentId(a.id);
          navigateTo("studio");
          pushLog("jump", `Selected Cue agent ${a.code} via quick search.`);
        }}
      />

      {toast && (
        <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#14181F] dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium shadow-lg whitespace-nowrap">
          {toast}
        </div>
      )}
    </div>
  );
}
