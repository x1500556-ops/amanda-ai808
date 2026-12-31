import { useState } from "react";
import { ChevronLeft, ChevronRight, Download, Plus } from "lucide-react";
import type { CreationMode, CueAgent, PillarDomain } from "../types";
import { downloadTextFile, extractCodeBlock } from "../utils/studio";

interface ArtifactPreviewProps {
  mode: CreationMode;
  content: string;
  onRegisterAgent?: (agent: CueAgent) => void;
}

interface SlideItem {
  title: string;
  kicker?: string;
  bullets?: string[];
  note?: string;
}

export function ArtifactPreview({ mode, content, onRegisterAgent }: ArtifactPreviewProps) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [registered, setRegistered] = useState(false);

  if (mode === "site") {
    const html = extractCodeBlock(content, "html");
    if (!html) return null;
    return (
      <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-white">
        <div className="flex items-center justify-between px-3.5 py-2 bg-slate-100 dark:bg-[#19212D] border-b border-slate-200 dark:border-slate-700 text-xs">
          <span className="font-medium text-slate-700 dark:text-slate-200">Live Site Preview</span>
          <button
            type="button"
            onClick={() => downloadTextFile("name808-site.html", html, "text/html")}
            className="inline-flex items-center gap-1 font-medium text-[#0F766E] dark:text-[#2DD4BF]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download .html</span>
          </button>
        </div>
        <iframe
          title="Generated Site Preview"
          sandbox=""
          srcDoc={html}
          className="w-full h-80 bg-white border-0"
        />
      </div>
    );
  }

  if (mode === "slides") {
    const rawJson = extractCodeBlock(content, "json");
    if (!rawJson) return null;
    let slides: SlideItem[] = [];
    try {
      const parsed = JSON.parse(rawJson);
      if (Array.isArray(parsed)) slides = parsed as SlideItem[];
    } catch {
      return null;
    }
    if (slides.length === 0) return null;
    const active = slides[Math.min(slideIdx, slides.length - 1)];

    const exportDeckHtml = () => {
      const body = slides
        .map(
          (s, i) =>
            `<section style="min-height:80vh;padding:48px;border-bottom:1px solid #e2e8f0;font-family:system-ui,sans-serif"><p style="font-size:12px;color:#0F766E">${i + 1} / ${slides.length} · ${s.kicker || ""}</p><h1>${s.title}</h1><ul>${(s.bullets || []).map((b) => `<li>${b}</li>`).join("")}</ul></section>`
        )
        .join("");
      downloadTextFile("name808-slides.html", `<!doctype html><html><body>${body}</body></html>`, "text/html");
    };

    return (
      <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-[#10151C]">
        <div className="flex items-center justify-between px-4 py-2 bg-slate-100 dark:bg-[#19212D] border-b border-slate-200 dark:border-slate-700 text-xs">
          <span className="font-medium text-slate-700 dark:text-slate-200 tabular-nums">
            Slide {slideIdx + 1} of {slides.length}
          </span>
          <button
            type="button"
            onClick={exportDeckHtml}
            className="inline-flex items-center gap-1 font-medium text-[#0F766E] dark:text-[#2DD4BF]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Deck</span>
          </button>
        </div>
        <div className="p-6 min-h-[190px] space-y-3">
          {active.kicker && (
            <p className="text-xs font-mono text-[#0F766E] dark:text-[#2DD4BF]">{active.kicker}</p>
          )}
          <h4 className="font-display font-bold text-xl text-slate-900 dark:text-white">
            {active.title}
          </h4>
          {active.bullets && (
            <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
              {active.bullets.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          )}
          {active.note && (
            <p className="text-xs text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800">
              Speaker note: {active.note}
            </p>
          )}
        </div>
        <div className="flex items-center justify-between px-4 py-2.5 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            disabled={slideIdx <= 0}
            onClick={() => setSlideIdx((v) => Math.max(0, v - 1))}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 disabled:opacity-30 min-h-[32px]"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Prev</span>
          </button>
          <button
            type="button"
            disabled={slideIdx >= slides.length - 1}
            onClick={() => setSlideIdx((v) => Math.min(slides.length - 1, v + 1))}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 disabled:opacity-30 min-h-[32px]"
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  if (mode === "image") {
    const svg = extractCodeBlock(content, "svg");
    if (!svg || !svg.includes("<svg")) return null;
    // Render safely inside an isolated img data URI (no script execution, no raw HTML injection)
    const dataUri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    return (
      <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-[#10151C]">
        <div className="flex items-center justify-between px-4 py-2 bg-slate-100 dark:bg-[#19212D] border-b border-slate-200 dark:border-slate-700 text-xs">
          <span className="font-medium text-slate-700 dark:text-slate-200">Vector Poster Preview</span>
          <button
            type="button"
            onClick={() => downloadTextFile("name808-visual.svg", svg, "image/svg+xml")}
            className="inline-flex items-center gap-1 font-medium text-[#0F766E] dark:text-[#2DD4BF]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download .svg</span>
          </button>
        </div>
        <div className="p-4 flex items-center justify-center bg-slate-50 dark:bg-[#0C1015]">
          <img src={dataUri} alt="Generated studio vector visual" className="w-full max-w-xl rounded-lg border border-slate-200 dark:border-slate-800" />
        </div>
      </div>
    );
  }

  if (mode === "agent" && onRegisterAgent) {
    const rawJson = extractCodeBlock(content, "json");
    if (!rawJson) return null;
    let parsed: Record<string, string> | null = null;
    try {
      parsed = JSON.parse(rawJson) as Record<string, string>;
    } catch {
      return null;
    }
    if (!parsed?.name) return null;

    return (
      <div className="border border-[#0F766E]/30 bg-[#0F766E]/[0.04] dark:bg-[#2DD4BF]/[0.06] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display font-semibold text-sm text-slate-900 dark:text-white">
            {parsed.name}
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
            {parsed.domain || "Agent Orchestration"} · {parsed.role || "Custom Cue slot"}
          </p>
        </div>
        <button
          type="button"
          disabled={registered}
          onClick={() => {
            onRegisterAgent({
              id: `cue-custom-${Date.now()}`,
              number: 200 + Math.floor(Math.random() * 99),
              code: `CST-${String(Date.now()).slice(-3)}`,
              name: parsed!.name,
              domain: (parsed!.domain as PillarDomain) || "Agent Orchestration",
              role: parsed!.role || "Custom modular agent built in Studio.",
              systemDirective: parsed!.systemDirective || "Deliver clean, license-respecting outputs.",
              defaultMode: "studio",
              voicePreset: "Charon",
              pillarRange: parsed!.pillarRange || "1–246",
              tier: "custom",
            });
            setRegistered(true);
          }}
          className="min-h-[38px] px-4 rounded-lg bg-[#0F766E] disabled:opacity-60 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{registered ? "Added to Cue Roster" : "Add to Cue Roster"}</span>
        </button>
      </div>
    );
  }

  return null;
}
