import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  MessageSquare,
  Layers,
  GitBranch,
  Store,
  DoorOpen,
  CornerDownLeft,
  X,
} from "lucide-react";
import type { CueAgent, NavSection, Pillar } from "../types";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  pillars: Pillar[];
  agents: CueAgent[];
  onNavigateTab: (tab: NavSection, subTab?: string) => void;
  onSelectPillar: (pillar: Pillar) => void;
  onSelectAgent: (agent: CueAgent) => void;
}

interface PaletteEntry {
  id: string;
  group: "Pages" | "Pillars" | "Cue Agents";
  label: string;
  meta: string;
  icon: typeof Search;
  action: () => void;
}

export function CommandPalette({
  open,
  onClose,
  pillars,
  agents,
  onNavigateTab,
  onSelectPillar,
  onSelectAgent,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const entries = useMemo<PaletteEntry[]>(() => {
    const pages: PaletteEntry[] = [
      { id: "p-studio", group: "Pages", label: "Studio — One-Chat Creation", meta: "Chat · Voice · OCR · Artifacts", icon: MessageSquare, action: () => onNavigateTab("studio") },
      { id: "p-pillars", group: "Pages", label: "Pillars — All 246+ Pillars", meta: "Catalog & search", icon: Layers, action: () => onNavigateTab("pillars", "catalog") },
      { id: "p-iop", group: "Pages", label: "Pillars — 8 Core IOP & Brain²", meta: "Standalone IOP-08", icon: Layers, action: () => onNavigateTab("pillars", "iop") },
      { id: "p-agents", group: "Pages", label: "Pillars — 135 Cue Agents", meta: "20 Core + 115 Extended", icon: Layers, action: () => onNavigateTab("pillars", "agents") },
      { id: "p-builder", group: "Pages", label: "Pillars — Build New Pillar", meta: "Modular builder", icon: Layers, action: () => onNavigateTab("pillars", "builder") },
      { id: "p-pipeline", group: "Pages", label: "Pipeline — Gates 1–7 & Proof", meta: "PASS/FAIL/UNKNOWN · QR · Ledger", icon: GitBranch, action: () => onNavigateTab("pipeline") },
      { id: "p-market", group: "Pages", label: "Market — BYOX GAS & Muse Spaces", meta: "5-file bundles", icon: Store, action: () => onNavigateTab("market") },
      { id: "p-doors", group: "Pages", label: "Doors — Obsidian Graph & Bridges", meta: "GitHub · GitMCP · Termux · NotebookLM", icon: DoorOpen, action: () => onNavigateTab("doors") },
    ];

    const q = query.trim().toLowerCase();
    const matchedPages = q
      ? pages.filter((p) => p.label.toLowerCase().includes(q) || p.meta.toLowerCase().includes(q))
      : pages;

    const matchedPillars: PaletteEntry[] = pillars
      .filter((p) =>
        !q
          ? p.number <= 8 || Boolean(p.isCustom)
          : p.title.toLowerCase().includes(q) ||
            p.code.toLowerCase().includes(q) ||
            p.domain.toLowerCase().includes(q)
      )
      .slice(0, 12)
      .map((p) => ({
        id: `pil-${p.id}`,
        group: "Pillars",
        label: `${p.code} · ${p.title}`,
        meta: `${p.domain} · ${p.license}`,
        icon: Layers,
        action: () => onSelectPillar(p),
      }));

    const matchedAgents: PaletteEntry[] = agents
      .filter((a) =>
        !q
          ? a.tier === "core20" || !a.tier
          : a.name.toLowerCase().includes(q) ||
            a.code.toLowerCase().includes(q) ||
            a.domain.toLowerCase().includes(q)
      )
      .slice(0, 12)
      .map((a) => ({
        id: `agt-${a.id}`,
        group: "Cue Agents",
        label: `${a.code} · ${a.name}`,
        meta: a.domain,
        icon: MessageSquare,
        action: () => onSelectAgent(a),
      }));

    return [...matchedPages, ...matchedPillars, ...matchedAgents];
  }, [query, pillars, agents, onNavigateTab, onSelectPillar, onSelectAgent]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => Math.min(i + 1, Math.max(entries.length - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && entries[activeIdx]) {
      e.preventDefault();
      entries[activeIdx].action();
      onClose();
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-start justify-center pt-[10vh] px-3 sm:px-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quick search command palette"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-white dark:bg-[#11161F] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden"
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Jump to page, pillar (e.g. IOP-08, GAS-069), or Cue agent…"
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick search"
            className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-md text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[56vh] overflow-y-auto py-2">
          {entries.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500">
              No matches for "{query}".
            </p>
          ) : (
            entries.map((entry, idx) => {
              const Icon = entry.icon;
              const prevGroup = idx > 0 ? entries[idx - 1].group : null;
              const isActive = idx === activeIdx;
              return (
                <div key={entry.id}>
                  {entry.group !== prevGroup && (
                    <div className="px-4 pt-2.5 pb-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {entry.group}
                    </div>
                  )}
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => {
                      entry.action();
                      onClose();
                    }}
                    className={`w-full text-left px-4 py-2.5 flex items-center justify-between gap-3 text-sm transition-colors ${
                      isActive
                        ? "bg-[#0F766E]/15 text-slate-900 dark:text-white"
                        : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF] shrink-0" />
                      <div className="min-w-0">
                        <p className="font-medium truncate">{entry.label}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {entry.meta}
                        </p>
                      </div>
                    </div>
                    {isActive && (
                      <CornerDownLeft className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span>↑↓ navigate · Enter open · Esc close</span>
          <span className="font-mono">name808</span>
        </div>
      </div>
    </div>
  );
}
