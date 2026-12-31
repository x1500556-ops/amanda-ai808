import { useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Moon,
  Sun,
  Terminal,
  Upload,
} from "lucide-react";
import type { ChatMessage, DoorsConfig, GitHubAccountSlot, Pillar } from "../types";
import {
  ASSETS,
  buildGitMcpConfig,
  buildNotebookLmDigest,
  buildObsidianMarkdown,
  buildObsidianUri,
  buildTermuxScript,
  downloadTextFile,
  formatShortDate,
} from "../utils/studio";
import { ObsidianGraph } from "./ObsidianGraph";
import { MarkdownView } from "./MarkdownView";

interface GitHubRepo {
  id: number;
  name: string;
  fullName: string;
  htmlUrl: string;
  description: string;
  language: string;
  stars: number;
  isFork: boolean;
  license: string;
  updatedAt: string;
}

interface GitHubProfileResponse {
  profile: {
    login: string;
    name: string;
    avatarUrl: string;
    htmlUrl: string;
    bio: string;
    publicRepos: number;
    followers: number;
    following: number;
    updatedAt: string;
  };
  repos: GitHubRepo[];
}

interface GitIntelResponse {
  fullName: string;
  htmlUrl: string;
  description: string;
  defaultBranch: string;
  stars: number;
  forks: number;
  openIssues: number;
  license: string;
  languages: string[];
  aiSummary: string;
}

interface DoorsViewProps {
  doors: DoorsConfig;
  pillars: Pillar[];
  messages: ChatMessage[];
  onUpdateDoors: (patch: Partial<DoorsConfig>) => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onExportWorkspace: () => void;
  onImportWorkspace: (jsonText: string) => { ok: boolean; message: string };
}

function GitHubAccountCard({
  slot,
  onSaveSlot,
  onSelectForIntel,
}: {
  slot: GitHubAccountSlot;
  onSaveSlot: (next: GitHubAccountSlot) => void;
  onSelectForIntel: (owner: string, repo: string) => void;
}) {
  const [inputUser, setInputUser] = useState(slot.username);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<GitHubProfileResponse | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = inputUser.trim().replace(/^@/, "");
    if (!cleaned) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/github/account/${encodeURIComponent(cleaned)}`);
      const payload = (await res.json()) as GitHubProfileResponse & { error?: string };
      if (!res.ok || !payload.profile) {
        throw new Error(payload.error || "Could not load GitHub account.");
      }
      setData(payload);
      onSaveSlot({ ...slot, username: cleaned });
    } catch (err) {
      setData(null);
      setError(err instanceof Error ? err.message : "GitHub request failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#131922] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
      <div className="space-y-0.5">
        <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
          {slot.label}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">{slot.purpose}</p>
      </div>

      <form onSubmit={handleConnect} className="flex gap-2">
        <input
          value={inputUser}
          onChange={(e) => setInputUser(e.target.value)}
          placeholder="GitHub username"
          className="flex-1 min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-sm text-slate-900 dark:text-white"
        />
        <button
          type="submit"
          disabled={!inputUser.trim() || loading}
          className="min-h-[42px] px-4 rounded-xl bg-[#14181F] dark:bg-[#0F766E] text-white text-sm font-medium inline-flex items-center gap-1.5 disabled:opacity-40 whitespace-nowrap"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>Load</span>
        </button>
      </form>

      {error && (
        <p className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/30 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      {data && (
        <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <img
              src={data.profile.avatarUrl}
              alt={`${data.profile.login} avatar`}
              referrerPolicy="no-referrer"
              className="w-11 h-11 rounded-full bg-slate-200 object-cover shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <a
                  href={data.profile.htmlUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-sm text-slate-900 dark:text-white hover:underline truncate"
                >
                  {data.profile.name}
                </a>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                @{data.profile.login} · {data.profile.publicRepos} public repos · {data.profile.followers} followers
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-64 overflow-y-auto">
            {data.repos.length === 0 ? (
              <p className="py-3 text-xs text-slate-500">No public repositories returned.</p>
            ) : (
              data.repos.map((repo) => (
                <div key={repo.id} className="py-2.5 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <a
                      href={repo.htmlUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm font-medium text-slate-900 dark:text-white hover:text-[#0F766E] dark:hover:text-[#2DD4BF] truncate block"
                    >
                      {repo.name}
                    </a>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {repo.language} · {repo.license} · {formatShortDate(repo.updatedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 text-xs">
                    <button
                      type="button"
                      onClick={() => onSelectForIntel(data.profile.login, repo.name)}
                      className="text-[#0F766E] dark:text-[#2DD4BF] hover:underline min-h-[28px]"
                    >
                      Intel
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard
                          .writeText(`git clone https://github.com/${repo.fullName}.git`)
                          .catch(() => {});
                        setCopiedKey(repo.name);
                        setTimeout(() => setCopiedKey(null), 1500);
                      }}
                      className="text-slate-500 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1 min-h-[28px]"
                    >
                      {copiedKey === repo.name ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedKey === repo.name ? "Copied" : "Clone"}</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function DoorsView({
  doors,
  pillars,
  messages,
  onUpdateDoors,
  theme,
  onToggleTheme,
  onExportWorkspace,
  onImportWorkspace,
}: DoorsViewProps) {
  const [noteTitle, setNoteTitle] = useState("name808 Pillar Index");
  const [noteBody, setNoteBody] = useState(
    "Connected from name808 Brain² Creation Studio.\n\n- [[IOP-08 Brain² Agent Playground]]\n- [[GAS-069 BYOX Web App]]\n- [[TMX-139 Termux Sync]]"
  );
  const [copiedScript, setCopiedScript] = useState(false);
  const [copiedMcp, setCopiedMcp] = useState(false);
  const [copiedDigest, setCopiedDigest] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [bannerFailed, setBannerFailed] = useState(false);

  // GitMCP & GitIntelligence state
  const [intelOwner, setIntelOwner] = useState(doors.githubA.username || "");
  const [intelRepo, setIntelRepo] = useState("");
  const [intelLoading, setIntelLoading] = useState(false);
  const [intelError, setIntelError] = useState<string | null>(null);
  const [intelResult, setIntelResult] = useState<GitIntelResponse | null>(null);

  const termuxScript = buildTermuxScript(doors);
  const gitMcpConfig = buildGitMcpConfig(intelOwner || doors.githubA.username, intelRepo || "repo");
  const notebookDigest = buildNotebookLmDigest({ pillars, messages, doors });

  const obsidianMd = buildObsidianMarkdown({
    title: noteTitle,
    pillarCode: "IOP-08",
    license: "MIT",
    body: noteBody,
  });
  const obsidianUri = buildObsidianUri({
    vault: doors.obsidianVault,
    folder: doors.obsidianFolder,
    filename: noteTitle,
    content: obsidianMd,
  });

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = onImportWorkspace(String(reader.result || ""));
      setImportStatus(result.message);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleRunGitIntel = async (ownerArg?: string, repoArg?: string) => {
    const owner = (ownerArg ?? intelOwner).trim();
    const repo = (repoArg ?? intelRepo).trim();
    if (!owner || !repo) return;
    setIntelOwner(owner);
    setIntelRepo(repo);
    setIntelError(null);
    setIntelLoading(true);
    try {
      const res = await fetch("/api/github/intel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ owner, repo }),
      });
      const data = (await res.json()) as GitIntelResponse & { error?: string };
      if (!res.ok || !data.fullName) {
        throw new Error(data.error || "GitIntelligence analysis failed.");
      }
      setIntelResult(data);
    } catch (err) {
      setIntelResult(null);
      setIntelError(err instanceof Error ? err.message : "Could not analyze repository.");
    } finally {
      setIntelLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Banner */}
      <section className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] bg-white dark:bg-[#131922] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden items-stretch">
        <div className="p-6 sm:p-8 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-slate-900 dark:text-white">
              Connected Doors & Obsidian Graph
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
              Bridge name808 across Obsidian APK, your Vault Graph, two GitHub accounts, GitMCP, GitIntelligence, Termux, and NotebookLM — private and portable on your device.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onToggleTheme}
              className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium inline-flex items-center gap-2 text-slate-800 dark:text-slate-200"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
            </button>
            <button
              type="button"
              onClick={onExportWorkspace}
              className="min-h-[42px] px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white text-sm font-medium inline-flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>Export JSON</span>
            </button>
            <label className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium inline-flex items-center gap-2 text-slate-800 dark:text-slate-200 cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>Import JSON</span>
              <input type="file" accept="application/json,.json" onChange={handleFileImport} className="sr-only" />
            </label>
          </div>
          {importStatus && <p className="text-xs text-[#0F766E] dark:text-[#5EEAD4]">{importStatus}</p>}
        </div>

        <div className="bg-slate-100 dark:bg-[#0C1015] min-h-[180px] lg:min-h-full relative overflow-hidden">
          {!bannerFailed ? (
            <img
              src={ASSETS.doorsVisual}
              alt="Three parallel anodized aluminum tracks representing connected Doors"
              referrerPolicy="no-referrer"
              onError={() => setBannerFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-6 text-slate-500">
              <Terminal className="w-9 h-9" />
            </div>
          )}
        </div>
      </section>

      {/* Obsidian Interactive Graph */}
      <section className="space-y-3">
        <div className="space-y-0.5">
          <h2 className="font-display font-semibold text-xl text-slate-900 dark:text-white">
            Obsidian Vault Graph
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Click any node to inspect wikilinks across IOP-08, core pillars, custom pillars, and connected doors.
          </p>
        </div>
        <ObsidianGraph pillars={pillars} doors={doors} />
      </section>

      {/* GitHub Dual Accounts */}
      <section className="space-y-4">
        <div className="space-y-0.5">
          <h2 className="font-display font-semibold text-xl text-slate-900 dark:text-white">
            GitHub Dual Accounts
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Load live public repositories for both accounts. Click Intel on any repo to analyze it with GitIntelligence & GitMCP.
          </p>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <GitHubAccountCard
            slot={doors.githubA}
            onSaveSlot={(next) => onUpdateDoors({ githubA: next })}
            onSelectForIntel={(owner, repo) => void handleRunGitIntel(owner, repo)}
          />
          <GitHubAccountCard
            slot={doors.githubB}
            onSaveSlot={(next) => onUpdateDoors({ githubB: next })}
            onSelectForIntel={(owner, repo) => void handleRunGitIntel(owner, repo)}
          />
        </div>
      </section>

      {/* GitIntelligence + GitMCP Door */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#131922] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="space-y-0.5">
            <h2 className="font-display font-semibold text-xl text-slate-900 dark:text-white">
              GitIntelligence Door
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Analyze any public GitHub repository for README structure, language stack, license compatibility, and BYOX reuse ideas.
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleRunGitIntel();
            }}
            className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2"
          >
            <input
              value={intelOwner}
              onChange={(e) => setIntelOwner(e.target.value)}
              placeholder="owner"
              className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-sm text-slate-900 dark:text-white"
            />
            <input
              value={intelRepo}
              onChange={(e) => setIntelRepo(e.target.value)}
              placeholder="repository"
              className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-sm text-slate-900 dark:text-white"
            />
            <button
              type="submit"
              disabled={!intelOwner.trim() || !intelRepo.trim() || intelLoading}
              className="min-h-[42px] px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] disabled:opacity-40 text-white text-sm font-medium inline-flex items-center justify-center gap-1.5"
            >
              {intelLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Analyze</span>
            </button>
          </form>

          {intelError && (
            <p className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/30 rounded-lg px-3 py-2">
              {intelError}
            </p>
          )}

          {intelResult && (
            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                <a href={intelResult.htmlUrl} target="_blank" rel="noreferrer" className="font-mono font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline">
                  {intelResult.fullName}
                </a>
                <span className="mx-2" aria-hidden="true">·</span>
                <span>{intelResult.license}</span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span>{intelResult.stars} stars</span>
              </div>
              {intelResult.languages.length > 0 && (
                <p className="text-xs text-slate-500">Languages: {intelResult.languages.join(" · ")}</p>
              )}
              {intelResult.aiSummary && (
                <div className="rounded-xl bg-slate-50 dark:bg-[#0C1015] p-3.5 text-sm">
                  <MarkdownView content={intelResult.aiSummary} />
                </div>
              )}
            </div>
          )}
        </div>

        {/* GitMCP + NotebookLM Door */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-[#131922] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-semibold text-lg text-slate-900 dark:text-white">
                  GitMCP Bridge
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ready-to-paste MCP server entry for the repository above.
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(gitMcpConfig).catch(() => {});
                  setCopiedMcp(true);
                  setTimeout(() => setCopiedMcp(false), 1500);
                }}
                className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1"
              >
                {copiedMcp ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedMcp ? "Copied" : "Copy"}</span>
              </button>
            </div>
            <pre className="p-3 rounded-xl bg-[#10151C] text-slate-100 text-[11.5px] font-mono overflow-x-auto">
              <code>{gitMcpConfig}</code>
            </pre>
          </div>

          <div className="bg-white dark:bg-[#131922] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
            <div className="space-y-0.5">
              <h2 className="font-display font-semibold text-lg text-slate-900 dark:text-white">
                NotebookLM Door
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Bundle your core pillars, custom pillars, and recent Studio chat into a clean source digest.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => downloadTextFile("name808-notebooklm-digest.md", notebookDigest, "text/markdown")}
                className="min-h-[40px] px-4 rounded-xl bg-[#0F766E] text-white text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Source Pack</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(notebookDigest).catch(() => {});
                  setCopiedDigest(true);
                  setTimeout(() => setCopiedDigest(false), 1500);
                }}
                className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5"
              >
                {copiedDigest ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedDigest ? "Copied" : "Copy Digest"}</span>
              </button>
              <a
                href="https://notebooklm.google.com"
                target="_blank"
                rel="noreferrer"
                className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open NotebookLM</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Obsidian APK Note Bridge + Termux Commands */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#131922] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="space-y-0.5">
            <h2 className="font-display font-semibold text-xl text-slate-900 dark:text-white">
              Obsidian APK Door
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Generate real <code className="font-mono text-xs">obsidian://new</code> links or export YAML-frontmatter Markdown notes.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              value={doors.obsidianVault}
              onChange={(e) => onUpdateDoors({ obsidianVault: e.target.value })}
              placeholder="Vault name"
              className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-sm text-slate-900 dark:text-white"
            />
            <input
              value={doors.obsidianFolder}
              onChange={(e) => onUpdateDoors({ obsidianFolder: e.target.value })}
              placeholder="Folder path"
              className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-sm font-mono text-slate-900 dark:text-white"
            />
          </div>
          <input
            value={noteTitle}
            onChange={(e) => setNoteTitle(e.target.value)}
            className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-sm text-slate-900 dark:text-white"
          />
          <textarea
            rows={4}
            value={noteBody}
            onChange={(e) => setNoteBody(e.target.value)}
            className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-xs font-mono text-slate-900 dark:text-white"
          />
          <div className="flex flex-wrap gap-2.5">
            <a
              href={obsidianUri}
              className="min-h-[42px] px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white text-sm font-medium inline-flex items-center gap-1.5"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Open in Obsidian APK</span>
            </a>
            <button
              type="button"
              onClick={() =>
                downloadTextFile(
                  `${noteTitle.toLowerCase().replace(/\s+/g, "-") || "note"}.md`,
                  obsidianMd,
                  "text/markdown"
                )
              }
              className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>Download .md</span>
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-[#131922] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="space-y-0.5">
            <h2 className="font-display font-semibold text-xl text-slate-900 dark:text-white">
              Termux Commands Door
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Safe bash script linking dual GitHub repos, GitMCP URLs, Obsidian APK intents, and NotebookLM clipboard export.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              value={doors.termuxDir}
              onChange={(e) => onUpdateDoors({ termuxDir: e.target.value })}
              placeholder="Termux dir"
              className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-xs font-mono text-slate-900 dark:text-white"
            />
            <input
              value={doors.gasDeployUrl}
              onChange={(e) => onUpdateDoors({ gasDeployUrl: e.target.value })}
              placeholder="GAS Web App URL (optional)"
              className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] text-xs font-mono text-slate-900 dark:text-white"
            />
          </div>
          <pre className="p-3.5 rounded-xl bg-[#10151C] text-slate-100 text-[11.5px] font-mono leading-relaxed overflow-x-auto max-h-48">
            <code>{termuxScript}</code>
          </pre>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(termuxScript).catch(() => {});
                setCopiedScript(true);
                setTimeout(() => setCopiedScript(false), 1500);
              }}
              className="min-h-[42px] px-4 rounded-xl bg-[#14181F] dark:bg-[#0F766E] text-white text-sm font-medium inline-flex items-center gap-1.5"
            >
              {copiedScript ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copiedScript ? "Copied Script" : "Copy Script"}</span>
            </button>
            <button
              type="button"
              onClick={() => downloadTextFile("name808-termux.sh", termuxScript, "text/x-shellscript")}
              className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>Download .sh</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
