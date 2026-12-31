import { useMemo, useState } from "react";
import { ExternalLink, Download } from "lucide-react";
import type { DoorsConfig, Pillar } from "../types";
import { buildObsidianMarkdown, buildObsidianUri, downloadTextFile } from "../utils/studio";

interface ObsidianGraphProps {
  pillars: Pillar[];
  doors: DoorsConfig;
}

interface GraphNode {
  id: string;
  label: string;
  sub: string;
  x: number;
  y: number;
  group: "hub" | "iop" | "door" | "custom";
  summary: string;
  code: string;
}

export function ObsidianGraph({ pillars, doors }: ObsidianGraphProps) {
  const [selectedId, setSelectedId] = useState<string>("IOP-08");

  const { nodes, edges } = useMemo(() => {
    const cx = 360;
    const cy = 220;
    const list: GraphNode[] = [
      {
        id: "IOP-08",
        label: "IOP-08 Brain²",
        sub: "Standalone hub",
        x: cx,
        y: cy,
        group: "hub",
        code: "IOP-08",
        summary: "Central 8th IOP standalone playground linking all core pillars, modular extensions, and external doors.",
      },
    ];

    const iopOthers = pillars.filter((p) => p.number <= 7);
    iopOthers.forEach((p, i) => {
      const angle = (Math.PI * 2 * i) / iopOthers.length - Math.PI / 2;
      list.push({
        id: p.code,
        label: p.code,
        sub: p.title.split(" ").slice(0, 2).join(" "),
        x: cx + Math.cos(angle) * 125,
        y: cy + Math.sin(angle) * 105,
        group: "iop",
        code: p.code,
        summary: p.summary,
      });
    });

    const doorNodes: Array<{ id: string; label: string; sub: string; summary: string }> = [
      {
        id: "DOOR-OBS",
        label: "Obsidian APK",
        sub: doors.obsidianVault,
        summary: `Deep-link markdown sync into vault "${doors.obsidianVault}" (${doors.obsidianFolder}).`,
      },
      {
        id: "DOOR-GH-A",
        label: "GitHub A",
        sub: doors.githubA.username || "unset",
        summary: "Primary personal repositories and Obsidian backup mirror.",
      },
      {
        id: "DOOR-GH-B",
        label: "GitHub B",
        sub: doors.githubB.username || "unset",
        summary: "Studio BYOX GAS templates, public kits, and GitMCP targets.",
      },
      {
        id: "DOOR-TMX",
        label: "Termux",
        sub: "Android shell",
        summary: `Safe bash scripts in ${doors.termuxDir}.`,
      },
      {
        id: "DOOR-NLM",
        label: "NotebookLM",
        sub: "Source digest",
        summary: "Exports consolidated Markdown/TXT source packs for NotebookLM study.",
      },
      {
        id: "DOOR-GMCP",
        label: "GitMCP",
        sub: "MCP config",
        summary: "Generates read-only gitmcp.io server entries for loaded repositories.",
      },
    ];

    doorNodes.forEach((dn, i) => {
      const angle = (Math.PI * 2 * i) / doorNodes.length - Math.PI / 6;
      list.push({
        ...dn,
        x: cx + Math.cos(angle) * 248,
        y: cy + Math.sin(angle) * 172,
        group: "door",
        code: dn.id,
      });
    });

    const customs = pillars.filter((p) => p.isCustom).slice(0, 6);
    customs.forEach((p, i) => {
      const angle = (Math.PI * 2 * i) / Math.max(customs.length, 1) + 0.3;
      list.push({
        id: p.code,
        label: p.code,
        sub: p.title.slice(0, 14),
        x: cx + Math.cos(angle) * 188,
        y: cy + Math.sin(angle) * 145,
        group: "custom",
        code: p.code,
        summary: p.summary,
      });
    });

    const edgeList: Array<{ from: string; to: string }> = [
      ...iopOthers.map((p) => ({ from: "IOP-08", to: p.code })),
      ...doorNodes.map((dn) => ({ from: "IOP-08", to: dn.id })),
      ...customs.map((p) => ({ from: "IOP-08", to: p.code })),
      { from: "IOP-05", to: "DOOR-GMCP" },
      { from: "IOP-05", to: "DOOR-TMX" },
      { from: "IOP-06", to: "DOOR-OBS" },
      { from: "IOP-06", to: "DOOR-GH-A" },
      { from: "IOP-07", to: "DOOR-GH-B" },
      { from: "IOP-01", to: "DOOR-NLM" },
    ];

    return { nodes: list, edges: edgeList };
  }, [pillars, doors]);

  const activeNode = nodes.find((n) => n.id === selectedId) ?? nodes[0];
  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const noteMd = buildObsidianMarkdown({
    title: activeNode.label,
    pillarCode: activeNode.code,
    license: "MIT",
    body: `${activeNode.summary}\n\nConnected nodes: ${edges
      .filter((e) => e.from === activeNode.id || e.to === activeNode.id)
      .map((e) => `[[${e.from === activeNode.id ? e.to : e.from}]]`)
      .join(" · ")}`,
  });

  const obsidianUri = buildObsidianUri({
    vault: doors.obsidianVault,
    folder: doors.obsidianFolder,
    filename: activeNode.label,
    content: noteMd,
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.55fr_0.95fr] gap-5 items-stretch">
      <div className="bg-slate-50 dark:bg-[#0C1015] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <svg viewBox="0 0 720 440" className="w-full h-auto block" role="img" aria-label="Obsidian Vault Pillar Graph">
          {edges.map((e, i) => {
            const a = nodeMap.get(e.from);
            const b = nodeMap.get(e.to);
            if (!a || !b) return null;
            const highlighted = e.from === selectedId || e.to === selectedId;
            return (
              <line
                key={i}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={highlighted ? "#0F766E" : "#CBD5E1"}
                strokeOpacity={highlighted ? 0.85 : 0.45}
                strokeWidth={highlighted ? 2 : 1}
              />
            );
          })}

          {nodes.map((n) => {
            const isSelected = n.id === selectedId;
            const radius = n.group === "hub" ? 26 : n.group === "iop" ? 17 : n.group === "custom" ? 14 : 15;
            const fill =
              n.group === "hub"
                ? "#0F766E"
                : n.group === "iop"
                ? "#14181F"
                : n.group === "custom"
                ? "#B45309"
                : "#475569";
            return (
              <g
                key={n.id}
                onClick={() => setSelectedId(n.id)}
                className="cursor-pointer"
              >
                {isSelected && (
                  <circle
                    cx={n.x}
                    cy={n.y}
                    r={radius + 6}
                    fill="none"
                    stroke="#0F766E"
                    strokeWidth="2"
                  />
                )}
                <circle cx={n.x} cy={n.y} r={radius} fill={fill} />
                <text
                  x={n.x}
                  y={n.y + radius + 14}
                  textAnchor="middle"
                  className="fill-slate-700 dark:fill-slate-300 text-[10.5px] font-medium"
                >
                  {n.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="bg-white dark:bg-[#131922] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono text-[#0F766E] dark:text-[#2DD4BF]">{activeNode.code}</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>{activeNode.sub}</span>
          </div>
          <h3 className="font-display font-bold text-xl text-slate-900 dark:text-white">
            {activeNode.label}
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {activeNode.summary}
          </p>
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
            <p className="text-xs text-slate-500">Linked graph nodes</p>
            <p className="text-xs font-mono text-slate-700 dark:text-slate-300 leading-relaxed">
              {edges
                .filter((e) => e.from === activeNode.id || e.to === activeNode.id)
                .map((e) => `[[${e.from === activeNode.id ? e.to : e.from}]]`)
                .join("  ")}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={obsidianUri}
            className="flex-1 min-h-[40px] px-3.5 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open in Obsidian</span>
          </a>
          <button
            type="button"
            onClick={() => downloadTextFile(`${activeNode.code.toLowerCase()}.md`, noteMd, "text/markdown")}
            className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 text-slate-800 dark:text-slate-200"
          >
            <Download className="w-3.5 h-3.5" />
            <span>.md</span>
          </button>
        </div>
      </div>
    </div>
  );
}
