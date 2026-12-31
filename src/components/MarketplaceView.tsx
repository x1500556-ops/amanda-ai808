import { useMemo, useState } from "react";
import { ArrowUpRight, Check, Copy, Download, Plus, X, FileCode2, LayoutGrid } from "lucide-react";
import type { MarketItem } from "../types";
import { ASSETS, downloadTextFile, stampGasTemplate } from "../utils/studio";

interface MarketplaceViewProps {
  items: MarketItem[];
  onRegisterItem: (item: MarketItem) => void;
  onLaunchSpaceInStudio: (pillarCode: string, starterPrompt: string) => void;
}

type GasFileTab = "code" | "pillars" | "proof" | "manifest" | "html";

export function MarketplaceView({
  items,
  onRegisterItem,
  onLaunchSpaceInStudio,
}: MarketplaceViewProps) {
  const [filter, setFilter] = useState<"all" | "gas_template" | "muse_space" | "custom">("all");
  const [activeItem, setActiveItem] = useState<MarketItem | null>(null);
  const [showRegister, setShowRegister] = useState(false);
  const [gasTab, setGasTab] = useState<GasFileTab>("code");

  const [customBrand, setCustomBrand] = useState("name808");
  const [customSheetId, setCustomSheetId] = useState("REPLACE_WITH_GOOGLE_SHEET_ID");
  const [customAccent, setCustomAccent] = useState("#0F766E");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const [regKind, setRegKind] = useState<MarketItem["kind"]>("gas_template");
  const [regTitle, setRegTitle] = useState("");
  const [regSubtitle, setRegSubtitle] = useState("");
  const [regCategory, setRegCategory] = useState("Custom Module");
  const [regLicense, setRegLicense] = useState<MarketItem["license"]>("MIT");
  const [regPillar, setRegPillar] = useState("IOP-08");
  const [regPriceTier, setRegPriceTier] = useState<"Free" | "Paid">("Free");
  const [regCode, setRegCode] = useState("");

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (filter === "gas_template") return item.kind === "gas_template";
      if (filter === "muse_space") return item.kind === "muse_space";
      if (filter === "custom") return Boolean(item.isCustom);
      return true;
    });
  }, [items, filter]);

  const stamped = activeItem
    ? stampGasTemplate(activeItem, customBrand, customSheetId, customAccent)
    : null;

  const getGasTabText = (tab: GasFileTab): { filename: string; content: string } => {
    if (!stamped) return { filename: "Code.gs", content: "" };
    switch (tab) {
      case "pillars":
        return { filename: "Pillars.gs", content: stamped.pillarsGs };
      case "proof":
        return { filename: "ProofGate.gs", content: stamped.proofGateGs };
      case "manifest":
        return { filename: "appsscript.json", content: stamped.appsScriptJson };
      case "html":
        return { filename: "Index.html", content: stamped.indexHtml };
      default:
        return { filename: "Code.gs", content: stamped.codeGs };
    }
  };

  const handleCopy = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleDownloadFullBundle = () => {
    if (!activeItem || !stamped) return;
    const bundle = {
      name: `${customBrand.trim() || "name808"} — ${activeItem.title}`,
      pattern: "Build Your Own X (BYOX) in Google Apps Script",
      license: activeItem.license,
      pillarCode: activeItem.pillarCode,
      files: {
        "Code.gs": stamped.codeGs,
        "Pillars.gs": stamped.pillarsGs,
        "ProofGate.gs": stamped.proofGateGs,
        "appsscript.json": stamped.appsScriptJson,
        "Index.html": stamped.indexHtml,
      },
    };
    downloadTextFile(
      `${(customBrand.trim() || "name808").toLowerCase().replace(/\s+/g, "-")}-byox-gas-bundle.json`,
      JSON.stringify(bundle, null, 2),
      "application/json"
    );
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regTitle.trim() || !regSubtitle.trim()) return;

    const item: MarketItem = {
      id: `mkt-custom-${Date.now()}`,
      kind: regKind,
      title: regTitle.trim(),
      subtitle: regSubtitle.trim(),
      category: regCategory.trim() || "Custom",
      license: regLicense,
      author: "Founder",
      version: "1.0.0",
      registered: true,
      isCustom: true,
      coverType: "typographic",
      priceTier: regPriceTier,
      priceUsd: regPriceTier === "Paid" ? 19 : undefined,
      pillarCode: regPillar.trim() || "IOP-08",
      description: regSubtitle.trim(),
      features: ["Custom registered inside name808", `${regLicense} license metadata`],
      gasCode:
        regKind === "gas_template"
          ? regCode.trim() ||
            `/**\n * __BRAND__ — ${regTitle.trim()}\n * License: ${regLicense}\n */\nfunction doGet() {\n  return ContentService.createTextOutput(JSON.stringify({ ok: true, app: "__BRAND__" }))\n    .setMimeType(ContentService.MimeType.JSON);\n}`
          : undefined,
      appsScriptJson:
        regKind === "gas_template"
          ? JSON.stringify({ timeZone: "Etc/UTC", runtimeVersion: "V8" }, null, 2)
          : undefined,
      spaceBlueprint:
        regKind === "muse_space"
          ? regCode.trim() || `# ${regTitle.trim()}\nPillar: ${regPillar.trim()}\n\n${regSubtitle.trim()}`
          : undefined,
    };

    onRegisterItem(item);
    setShowRegister(false);
    setRegTitle("");
    setRegSubtitle("");
    setRegCode("");
    setActiveItem(item);
  };

  const getCoverSrc = (item: MarketItem) => {
    if (item.coverType === "gas") return ASSETS.gasCover;
    if (item.coverType === "muse") return ASSETS.museCover;
    return null;
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-slate-900 dark:text-white">
            Marketplace & BYOX GAS Registry
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Original 5-file Build Your Own X Google Apps Script packages (`Code.gs`, `Pillars.gs`, `ProofGate.gs`, `appsscript.json`, `Index.html`) and Muse Spaces with clean MIT, Apache-2.0, and CC0 licenses.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowRegister((v) => !v)}
          className="min-h-[44px] px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Register Item</span>
        </button>
      </div>

      {showRegister && (
        <form
          onSubmit={handleRegister}
          className="bg-white dark:bg-[#131922] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 max-w-3xl"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-lg text-slate-900 dark:text-white">
              Register New Template or Muse Space
            </h2>
            <button
              type="button"
              onClick={() => setShowRegister(false)}
              className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <select
              value={regKind}
              onChange={(e) => setRegKind(e.target.value as MarketItem["kind"])}
              className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-sm text-slate-900 dark:text-white"
            >
              <option value="gas_template">GAS BYOX Template</option>
              <option value="muse_space">Muse Space</option>
            </select>
            <input
              required
              value={regTitle}
              onChange={(e) => setRegTitle(e.target.value)}
              placeholder="Title"
              className="min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-sm text-slate-900 dark:text-white"
            />
            <input
              required
              value={regSubtitle}
              onChange={(e) => setRegSubtitle(e.target.value)}
              placeholder="Short summary"
              className="sm:col-span-2 min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-sm text-slate-900 dark:text-white"
            />
            <input
              value={regCategory}
              onChange={(e) => setRegCategory(e.target.value)}
              placeholder="Category"
              className="min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-sm text-slate-900 dark:text-white"
            />
            <input
              value={regPillar}
              onChange={(e) => setRegPillar(e.target.value)}
              placeholder="Pillar code (e.g. IOP-08)"
              className="min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-sm font-mono text-slate-900 dark:text-white"
            />
            <select
              value={regLicense}
              onChange={(e) => setRegLicense(e.target.value as MarketItem["license"])}
              className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-sm text-slate-900 dark:text-white"
            >
              <option value="MIT">MIT</option>
              <option value="Apache-2.0">Apache-2.0</option>
              <option value="CC0-1.0">CC0-1.0</option>
            </select>
            <select
              value={regPriceTier}
              onChange={(e) => setRegPriceTier(e.target.value as "Free" | "Paid")}
              className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-sm text-slate-900 dark:text-white"
            >
              <option value="Free">Free</option>
              <option value="Paid">Paid</option>
            </select>
            <textarea
              rows={4}
              value={regCode}
              onChange={(e) => setRegCode(e.target.value)}
              placeholder={
                regKind === "gas_template"
                  ? "Optional Code.gs snippet (use __BRAND__ placeholder)…"
                  : "Optional Muse Space blueprint markdown…"
              }
              className="sm:col-span-2 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-xs font-mono text-slate-900 dark:text-white"
            />
          </div>
          <button
            type="submit"
            className="min-h-[42px] px-5 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white text-sm font-medium"
          >
            Publish to Local Registry
          </button>
        </form>
      )}

      <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-[#131922] rounded-xl overflow-x-auto no-scrollbar">
        {[
          { id: "all" as const, label: `All (${items.length})` },
          { id: "gas_template" as const, label: "GAS Templates" },
          { id: "muse_space" as const, label: "Muse Spaces" },
          { id: "custom" as const, label: "Custom" },
        ].map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setFilter(opt.id)}
            className={`min-h-[38px] px-3.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
              filter === opt.id
                ? "bg-white dark:bg-[#1D2634] text-slate-900 dark:text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.length === 0 ? (
          <div className="md:col-span-2 lg:col-span-3 bg-white dark:bg-[#131922] border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-sm text-slate-500">
            No items in this filter yet. Click Register Item to publish your first custom module.
          </div>
        ) : (
          filtered.map((item) => {
            const coverSrc = getCoverSrc(item);
            const isFailed = failedImages[item.id];
            return (
              <article
                key={item.id}
                className="bg-white dark:bg-[#131922] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[4/3] bg-slate-100 dark:bg-[#0C1015] relative overflow-hidden">
                    {coverSrc && !isFailed ? (
                      <img
                        src={coverSrc}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        onError={() => setFailedImages((prev) => ({ ...prev, [item.id]: true }))}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full p-6 flex flex-col justify-between bg-gradient-to-br from-slate-100 to-slate-200/70 dark:from-[#151D28] dark:to-[#0C1015]">
                        <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                          {item.pillarCode} · {item.license}
                        </div>
                        <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                          {item.kind === "gas_template" ? (
                            <FileCode2 className="w-5 h-5" />
                          ) : (
                            <LayoutGrid className="w-5 h-5" />
                          )}
                          <span className="font-display font-semibold text-lg leading-tight">
                            {item.category}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="p-5 space-y-2">
                    <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>{item.kind === "gas_template" ? "GAS BYOX" : "Muse Space"}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{item.license}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{item.priceTier === "Paid" ? `$${item.priceUsd ?? 19}` : "Free"}</span>
                    </div>
                    <h3 className="font-display font-semibold text-lg text-slate-900 dark:text-white leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                      {item.subtitle}
                    </p>
                  </div>
                </div>

                <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    {item.pillarCode} · v{item.version}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveItem(item);
                      setGasTab("code");
                    }}
                    className="text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:underline inline-flex items-center gap-1 min-h-[34px] whitespace-nowrap"
                  >
                    <span>{item.kind === "gas_template" ? "Customize Bundle" : "Open Space"}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })
        )}
      </section>

      {activeItem && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setActiveItem(null)}
        >
          <div
            className="w-full sm:max-w-3xl bg-white dark:bg-[#131922] rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto sm:hidden" />

            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  <span>{activeItem.kind === "gas_template" ? "BYOX GAS 5-File Bundle" : "Muse Space"}</span>
                  <span className="mx-2" aria-hidden="true">·</span>
                  <span className="font-mono">{activeItem.pillarCode}</span>
                  <span className="mx-2" aria-hidden="true">·</span>
                  <span>{activeItem.license}</span>
                </div>
                <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
                  {activeItem.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveItem(null)}
                aria-label="Close marketplace detail"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {activeItem.description}
            </p>

            {activeItem.kind === "gas_template" && stamped ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 dark:bg-[#0C1015] p-4 rounded-xl">
                  <div className="space-y-1">
                    <label className="text-xs text-slate-500">Own brand name</label>
                    <input
                      value={customBrand}
                      onChange={(e) => setCustomBrand(e.target.value)}
                      className="w-full min-h-[38px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131922] text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-slate-500">Google Sheet ID</label>
                    <input
                      value={customSheetId}
                      onChange={(e) => setCustomSheetId(e.target.value)}
                      className="w-full min-h-[38px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131922] text-xs font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-slate-500">Accent hex</label>
                    <input
                      value={customAccent}
                      onChange={(e) => setCustomAccent(e.target.value)}
                      className="w-full min-h-[38px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131922] text-sm font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="inline-flex gap-1 p-1 bg-slate-100 dark:bg-[#0C1015] rounded-lg overflow-x-auto no-scrollbar">
                    {(
                      [
                        ["code", "Code.gs"],
                        ["pillars", "Pillars.gs"],
                        ["proof", "ProofGate.gs"],
                        ["manifest", "appsscript.json"],
                        ["html", "Index.html"],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setGasTab(id)}
                        className={`min-h-[34px] px-2.5 text-xs font-mono rounded-md whitespace-nowrap ${
                          gasTab === id
                            ? "bg-white dark:bg-[#1D2634] text-slate-900 dark:text-white shadow-sm"
                            : "text-slate-500"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopy(gasTab, getGasTabText(gasTab).content)}
                      className="min-h-[38px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 text-slate-800 dark:text-slate-200"
                    >
                      {copiedKey === gasTab ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === gasTab ? "Copied" : "Copy"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const file = getGasTabText(gasTab);
                        downloadTextFile(file.filename, file.content);
                      }}
                      className="min-h-[38px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 text-slate-800 dark:text-slate-200"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>File</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadFullBundle}
                      className="min-h-[38px] px-3 rounded-lg bg-[#0F766E] text-white text-xs font-medium inline-flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Full 5-File Bundle</span>
                    </button>
                  </div>
                </div>

                <pre className="p-4 rounded-xl bg-[#10151C] text-slate-100 text-xs font-mono leading-relaxed overflow-x-auto max-h-72">
                  <code>{getGasTabText(gasTab).content}</code>
                </pre>
              </div>
            ) : (
              <div className="space-y-4">
                <pre className="p-4 rounded-xl bg-slate-50 dark:bg-[#0C1015] border border-slate-200 dark:border-slate-800 text-xs font-mono leading-relaxed whitespace-pre-wrap text-slate-800 dark:text-slate-200">
                  {activeItem.spaceBlueprint || activeItem.description}
                </pre>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onLaunchSpaceInStudio(
                        activeItem.pillarCode,
                        `Load the Muse Space "${activeItem.title}" (${activeItem.pillarCode}). Walk me through the first actionable artifact I should build inside name808.`
                      );
                      setActiveItem(null);
                    }}
                    className="min-h-[44px] px-5 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white text-sm font-medium inline-flex items-center gap-2"
                  >
                    <span>Launch in Studio</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
