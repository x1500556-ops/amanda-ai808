import { useState } from "react";
import { Check, Copy, Terminal } from "lucide-react";
import type { NavSection } from "../types";
import { DFY_SCRIPTS } from "../data/dfyScripts";

interface DfySetupPanelProps {
  tab: NavSection;
  onCopied?: (tab: NavSection) => void;
}

function fallbackCopy(text: string): boolean {
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-9999px";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function DfySetupPanel({ tab, onCopied }: DfySetupPanelProps) {
  const script = DFY_SCRIPTS[tab];
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    let success = false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(script.command);
        success = true;
      } catch {
        success = fallbackCopy(script.command);
      }
    } else {
      success = fallbackCopy(script.command);
    }

    if (success) {
      setCopied(true);
      onCopied?.(tab);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <section
      aria-label={`${tab} DFY setup command`}
      className="bg-white dark:bg-[#11161F] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-3"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF] shrink-0" />
            <h2 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
              {script.title}
            </h2>
            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 hidden sm:inline">
              · {script.targetPath}
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {script.description}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleCopy()}
          className={`min-h-[40px] px-4 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14B8A6] ${
            copied
              ? "bg-emerald-600 text-white"
              : "bg-[#0F766E] hover:bg-[#0D655E] text-white"
          }`}
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5" />
              <span>Copied ✓</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy command</span>
            </>
          )}
        </button>
      </div>

      <div
        tabIndex={0}
        aria-label="Single-line Termux setup command"
        className="w-full overflow-x-auto rounded-lg bg-[#090C11] border border-slate-800 px-3.5 py-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14B8A6]"
      >
        <code className="block font-mono text-[11.5px] text-slate-200 whitespace-nowrap select-all">
          {script.command}
        </code>
      </div>
    </section>
  );
}
