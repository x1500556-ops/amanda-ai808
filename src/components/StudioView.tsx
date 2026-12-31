import { useState, useRef, useEffect } from "react";
import {
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  ArrowUpRight,
  Download,
  Copy,
  Check,
  Loader2,
  Square,
  SlidersHorizontal,
  ImagePlus,
  QrCode,
  X,
} from "lucide-react";
import type {
  ChatMessage,
  CreationMode,
  CueAgent,
  DoorsConfig,
  Pillar,
  StudioLanguage,
  VoicePreset,
} from "../types";
import {
  ASSETS,
  LANGUAGE_OPTIONS,
  buildObsidianMarkdown,
  buildObsidianUri,
  downloadTextFile,
} from "../utils/studio";
import { MarkdownView } from "./MarkdownView";
import { ArtifactPreview } from "./ArtifactPreview";
import { QrScannerModal } from "./QrScannerModal";

interface StudioViewProps {
  messages: ChatMessage[];
  onAddMessage: (msg: ChatMessage) => void;
  onClearMessages: () => void;
  agents: CueAgent[];
  pillars: Pillar[];
  selectedAgentId: string;
  onSelectAgentId: (id: string) => void;
  selectedPillarId: string;
  onSelectPillarId: (id: string) => void;
  mode: CreationMode;
  onModeChange: (mode: CreationMode) => void;
  doors: DoorsConfig;
  onUpdateDoors: (patch: Partial<DoorsConfig>) => void;
  onSendToPipeline: (title: string, content: string, pillarCode: string, agentName: string) => void;
  onRegisterAgent: (agent: CueAgent) => void;
  pendingPrompt: string | null;
  onClearPendingPrompt: () => void;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

const MODE_OPTIONS: Array<{ id: CreationMode; label: string }> = [
  { id: "studio", label: "Studio" },
  { id: "doc", label: "Doc" },
  { id: "site", label: "Site" },
  { id: "slides", label: "Slides" },
  { id: "image", label: "Image" },
  { id: "agent", label: "Agent" },
  { id: "byox_gas", label: "BYOX GAS" },
  { id: "obsidian_note", label: "Obsidian" },
  { id: "termux_script", label: "Termux" },
];

const VOICE_OPTIONS: Array<{ id: VoicePreset; label: string }> = [
  { id: "Charon", label: "Jarvis (Charon)" },
  { id: "Kore", label: "Amanda (Kore)" },
  { id: "Fenrir", label: "Direct (Fenrir)" },
  { id: "Puck", label: "Bright (Puck)" },
];

const QUICK_STARTERS: Array<{ label: string; prompt: string; mode: CreationMode; pillarId: string }> = [
  {
    label: "Build a Landing Site",
    prompt: "Create a crisp single-file mobile-first HTML landing page for my name808 BYOX starter kit with clear Free and Paid sections.",
    mode: "site",
    pillarId: "pillar-8",
  },
  {
    label: "Draft Slide Deck",
    prompt: "Build a 6-slide presentation pitching the 8th IOP Brain² Agent Playground and the HOOLULU to Founder Money workflow.",
    mode: "slides",
    pillarId: "pillar-8",
  },
  {
    label: "Generate Poster Visual",
    prompt: "Design a clean minimalist geometric architectural SVG poster titled 'name808 — Brain² Studio' with calm teal and dark slate shapes.",
    mode: "image",
    pillarId: "pillar-197",
  },
  {
    label: "Forge a Cue Agent",
    prompt: "Design a modular custom Cue agent that turns screenshot OCR notes into Obsidian frontmatter cards and GAS tasks.",
    mode: "agent",
    pillarId: "pillar-9",
  },
];

export function StudioView({
  messages,
  onAddMessage,
  onClearMessages,
  agents,
  pillars,
  selectedAgentId,
  onSelectAgentId,
  selectedPillarId,
  onSelectPillarId,
  mode,
  onModeChange,
  doors,
  onUpdateDoors,
  onSendToPipeline,
  onRegisterAgent,
  pendingPrompt,
  onClearPendingPrompt,
}: StudioViewProps) {
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showMobileControls, setShowMobileControls] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [showQrScanner, setShowQrScanner] = useState(false);

  const [attachedImage, setAttachedImage] = useState<{
    name: string;
    mimeType: string;
    base64: string;
    previewUrl: string;
  } | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const endOfChatRef = useRef<HTMLDivElement | null>(null);

  const activeAgent = agents.find((a) => a.id === selectedAgentId) ?? agents[0];
  const activePillar = pillars.find((p) => p.id === selectedPillarId) ?? pillars[7] ?? pillars[0];
  const core20 = agents.filter((a) => a.tier === "core20" || !a.tier);
  const slot115 = agents.filter((a) => a.tier === "slot115");
  const customAgents = agents.filter((a) => a.tier === "custom");

  useEffect(() => {
    endOfChatRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, isSending]);

  useEffect(() => {
    if (pendingPrompt) {
      setInput(pendingPrompt);
      onClearPendingPrompt();
    }
  }, [pendingPrompt, onClearPendingPrompt]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      recognitionRef.current?.stop();
    };
  }, []);

  const stopVoice = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setSpeakingId(null);
  };

  const speakWithBrowserFallback = (text: string, msgId: string) => {
    if (!("speechSynthesis" in window)) {
      setVoiceError("Browser speech synthesis is unavailable on this device.");
      return;
    }
    const clean = text.replace(/```[\s\S]*?```/g, " Artifact ready. ").replace(/[#*_`>~]/g, "").slice(0, 600);
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = doors.language;
    utter.rate = 1.02;
    utter.pitch = doors.voicePreset === "Charon" ? 0.92 : 1.04;
    utter.onstart = () => {
      setIsSpeaking(true);
      setSpeakingId(msgId);
    };
    utter.onend = () => {
      setIsSpeaking(false);
      setSpeakingId(null);
    };
    utter.onerror = () => {
      setIsSpeaking(false);
      setSpeakingId(null);
    };
    window.speechSynthesis.speak(utter);
  };

  const speakText = async (text: string, msgId: string) => {
    if (isSpeaking && speakingId === msgId) {
      stopVoice();
      return;
    }
    stopVoice();
    setVoiceError(null);
    setIsSpeaking(true);
    setSpeakingId(msgId);

    try {
      const res = await fetch("/api/voice/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          voice: doors.voicePreset,
          language: doors.language,
        }),
      });
      const data = (await res.json()) as { audioBase64?: string; mimeType?: string; error?: string };
      if (!res.ok || !data.audioBase64) {
        if (doors.useBrowserSpeechFallback) {
          setVoiceError("Studio TTS unavailable; using device voice.");
          speakWithBrowserFallback(text, msgId);
          return;
        }
        throw new Error(data.error || "Voice synthesis failed.");
      }

      const audio = new Audio(`data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`);
      audioRef.current = audio;
      audio.onended = () => {
        setIsSpeaking(false);
        setSpeakingId(null);
      };
      audio.onerror = () => {
        setIsSpeaking(false);
        setSpeakingId(null);
        setVoiceError("Audio playback failed on this browser.");
      };
      await audio.play();
    } catch (err) {
      setIsSpeaking(false);
      setSpeakingId(null);
      setVoiceError(err instanceof Error ? err.message : "Voice playback failed.");
    }
  };

  const toggleMic = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const RecognitionCtor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!RecognitionCtor) {
      setVoiceError("Voice input is not supported in this browser. Type your prompt instead.");
      return;
    }

    try {
      setVoiceError(null);
      const rec = new RecognitionCtor();
      rec.lang = doors.language;
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || "";
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      rec.onerror = (event) => {
        setVoiceError(`Microphone error: ${event.error}`);
        setIsListening(false);
      };
      rec.onend = () => {
        setIsListening(false);
      };
      recognitionRef.current = rec;
      rec.start();
      setIsListening(true);
    } catch {
      setVoiceError("Could not start microphone capture.");
      setIsListening(false);
    }
  };

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4.5 * 1024 * 1024) {
      setError("Please choose an image smaller than 4.5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const commaIdx = dataUrl.indexOf(",");
      if (commaIdx > 0) {
        setAttachedImage({
          name: file.name,
          mimeType: file.type || "image/jpeg",
          base64: dataUrl.slice(commaIdx + 1),
          previewUrl: dataUrl,
        });
        setError(null);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleSend = async (
    overrideText?: string,
    overrideMode?: CreationMode,
    overridePillarId?: string
  ) => {
    const text = (overrideText ?? input).trim();
    const imgToSend = overrideText ? null : attachedImage;
    if ((!text && !imgToSend) || isSending) return;

    const usedMode = overrideMode ?? mode;
    const usedPillar = overridePillarId
      ? pillars.find((p) => p.id === overridePillarId) ?? activePillar
      : activePillar;

    setError(null);
    if (!overrideText) {
      setInput("");
      setAttachedImage(null);
    }

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      role: "user",
      content: text || "Extract text (OCR) and analyze this attached image.",
      createdAt: new Date().toISOString(),
      agentId: activeAgent.id,
      agentName: activeAgent.name,
      pillarCode: usedPillar.code,
      mode: usedMode,
      language: doors.language,
      attachedImageName: imgToSend?.name,
    };
    onAddMessage(userMsg);
    setIsSending(true);

    try {
      const res = await fetch("/api/studio/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: messages.slice(-8).map((m) => ({ role: m.role, content: m.content })),
          agent: {
            id: activeAgent.id,
            name: activeAgent.name,
            domain: activeAgent.domain,
            role: activeAgent.role,
            systemDirective: activeAgent.systemDirective,
          },
          pillar: {
            number: usedPillar.number,
            code: usedPillar.code,
            title: usedPillar.title,
            domain: usedPillar.domain,
            summary: usedPillar.summary,
          },
          mode: usedMode,
          language: doors.language,
          personaName: "Amanda",
          imageBase64: imgToSend?.base64,
          imageMimeType: imgToSend?.mimeType,
        }),
      });

      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        throw new Error(data.error || "Unable to reach creation engine.");
      }

      const assistantMsg: ChatMessage = {
        id: `msg-${Date.now()}-a`,
        role: "assistant",
        content: data.reply,
        createdAt: new Date().toISOString(),
        agentId: activeAgent.id,
        agentName: activeAgent.name,
        pillarCode: usedPillar.code,
        mode: usedMode,
        language: doors.language,
      };
      onAddMessage(assistantMsg);

      if (doors.autoSpeakReplies) {
        void speakText(data.reply, assistantMsg.id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setIsSending(false);
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Clipboard may be blocked
    }
  };

  const handleExportObsidian = (msg: ChatMessage) => {
    const title = `${msg.pillarCode} ${msg.agentName} Output`;
    const md = buildObsidianMarkdown({
      title,
      pillarCode: msg.pillarCode,
      agentName: msg.agentName,
      license: "MIT",
      body: msg.content,
    });
    downloadTextFile(`${msg.pillarCode.toLowerCase()}-note.md`, md, "text/markdown;charset=utf-8");
  };

  const handleOpenObsidianUri = (msg: ChatMessage) => {
    const md = buildObsidianMarkdown({
      title: `${msg.pillarCode} Studio Note`,
      pillarCode: msg.pillarCode,
      agentName: msg.agentName,
      body: msg.content,
    });
    const uri = buildObsidianUri({
      vault: doors.obsidianVault,
      folder: doors.obsidianFolder,
      filename: `${msg.pillarCode}-${new Date().toISOString().slice(0, 10)}`,
      content: md,
    });
    window.location.href = uri;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[310px_1fr] gap-6 items-start">
      {/* Left Studio Rail */}
      <aside className="bg-white dark:bg-[#131922] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5">
        <div className="flex items-center gap-4">
          <div className="relative shrink-0">
            {(isSpeaking || isListening) && (
              <span
                className="voice-ring absolute inset-0 rounded-full border-2 border-[#0F766E] dark:border-[#2DD4BF]"
                aria-hidden="true"
              />
            )}
            <div className="w-16 h-16 rounded-full overflow-hidden bg-slate-200 dark:bg-slate-800 ring-1 ring-slate-200 dark:ring-slate-700">
              {!avatarFailed ? (
                <img
                  src={ASSETS.amandaFace}
                  alt="Amanda AI avatar portrait"
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-display font-bold text-lg text-slate-600 dark:text-slate-300">
                  A
                </div>
              )}
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white leading-tight truncate">
              Amanda
            </h2>
            <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">
              AI avatar · {LANGUAGE_OPTIONS.find((l) => l.code === doors.language)?.label ?? "English"}
            </p>
            <div className="mt-2 flex items-center gap-2">
              {isSpeaking ? (
                <button
                  type="button"
                  onClick={stopVoice}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:underline whitespace-nowrap"
                >
                  <Square className="w-3 h-3 fill-current" />
                  <span>Stop audio</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    void speakText(
                      `Ready inside name808 on pillar ${activePillar.code}. Tell me what you want to create.`,
                      "intro-voice"
                    )
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:underline whitespace-nowrap"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Test voice</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowMobileControls((v) => !v)}
                className="lg:hidden ml-auto inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 min-h-[32px]"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Controls</span>
              </button>
            </div>
          </div>
        </div>

        {voiceError && (
          <p className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 rounded-lg px-3 py-2">
            {voiceError}
          </p>
        )}

        <div className={`space-y-4 ${showMobileControls ? "block" : "hidden lg:block"}`}>
          {/* Multilingual & Voice */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
            <div className="space-y-1">
              <label htmlFor="lang-select" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Language (AI multilingual)
              </label>
              <select
                id="lang-select"
                value={doors.language}
                onChange={(e) => onUpdateDoors({ language: e.target.value as StudioLanguage })}
                className="w-full min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] px-3 text-sm text-slate-900 dark:text-white"
              >
                {LANGUAGE_OPTIONS.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="voice-select" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Voice profile
              </label>
              <select
                id="voice-select"
                value={doors.voicePreset}
                onChange={(e) => onUpdateDoors({ voicePreset: e.target.value as VoicePreset })}
                className="w-full min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] px-3 text-sm text-slate-900 dark:text-white"
              >
                {VOICE_OPTIONS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-center justify-between pt-1 text-xs text-slate-600 dark:text-slate-400 cursor-pointer min-h-[30px]">
              <span>Auto-speak replies</span>
              <button
                type="button"
                role="switch"
                aria-checked={doors.autoSpeakReplies}
                onClick={() => onUpdateDoors({ autoSpeakReplies: !doors.autoSpeakReplies })}
                className={`w-9 h-5 rounded-full transition-colors p-0.5 ${
                  doors.autoSpeakReplies ? "bg-[#0F766E]" : "bg-slate-300 dark:bg-slate-700"
                }`}
              >
                <span
                  className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                    doors.autoSpeakReplies ? "translate-x-4" : "translate-x-0"
                  }`}
                />
              </button>
            </label>
          </div>

          {/* Cue Agent Selector: 20 Core + 115 Extended + Custom */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
            <label htmlFor="agent-select" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Cue agent ({core20.length} + {slot115.length}{customAgents.length > 0 ? ` + ${customAgents.length}` : ""})
            </label>
            <select
              id="agent-select"
              value={selectedAgentId}
              onChange={(e) => {
                onSelectAgentId(e.target.value);
                const next = agents.find((a) => a.id === e.target.value);
                if (next) onModeChange(next.defaultMode);
              }}
              className="w-full min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] px-3 text-sm text-slate-900 dark:text-white"
            >
              <optgroup label={`Core Cue Agents (${core20.length})`}>
                {core20.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.code} · {a.name}
                  </option>
                ))}
              </optgroup>
              <optgroup label={`Extended Cue Slots (${slot115.length})`}>
                {slot115.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.code} · {a.name}
                  </option>
                ))}
              </optgroup>
              {customAgents.length > 0 && (
                <optgroup label={`Custom Registered (${customAgents.length})`}>
                  {customAgents.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.code} · {a.name}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed pt-1">
              {activeAgent.role}
            </p>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
            <label htmlFor="pillar-select" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Active pillar ({pillars.length})
            </label>
            <select
              id="pillar-select"
              value={selectedPillarId}
              onChange={(e) => onSelectPillarId(e.target.value)}
              className="w-full min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] px-3 text-sm text-slate-900 dark:text-white"
            >
              {pillars.map((p) => (
                <option key={p.id} value={p.id}>
                  #{p.number} {p.code} · {p.title}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400">Creation mode</p>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-[#0C1015] rounded-lg">
              {MODE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onModeChange(opt.id)}
                  className={`min-h-[34px] px-1.5 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap truncate ${
                    mode === opt.id
                      ? "bg-white dark:bg-[#1A222E] text-slate-900 dark:text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>

      {/* Main One-Chat Creation Surface */}
      <section className="bg-white dark:bg-[#131922] border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col min-h-[68vh] lg:min-h-[76vh]">
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
          <div className="min-w-0">
            <h1 className="font-display font-semibold text-base text-slate-900 dark:text-white truncate">
              One-Chat Creation Studio
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {activePillar.code} · {activeAgent.name} · {MODE_OPTIONS.find((m) => m.id === mode)?.label}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowQrScanner(true)}
              className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>Scan QR</span>
            </button>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={onClearMessages}
                className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white whitespace-nowrap min-h-[36px] px-2"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {messages.length === 0 ? (
            <div className="max-w-2xl mx-auto py-8 space-y-7">
              <div className="space-y-2.5">
                <h2 className="font-display font-semibold text-2xl sm:text-3xl tracking-tight text-slate-900 dark:text-white text-balance">
                  Create docs, sites, slides, posters, agents, and GAS apps in one chat.
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
                  Type, speak in 10 languages, attach an image for Vision/OCR, or scan a QR code. Route outputs through 20+115 Cue agents and 246+ pillars, then verify with PASS/FAIL/UNKNOWN proof gates.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {QUICK_STARTERS.map((starter) => (
                  <button
                    key={starter.label}
                    type="button"
                    onClick={() => {
                      onModeChange(starter.mode);
                      onSelectPillarId(starter.pillarId);
                      void handleSend(starter.prompt, starter.mode, starter.pillarId);
                    }}
                    className="text-left p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-[#0F766E] dark:hover:border-[#2DD4BF] bg-slate-50/70 dark:bg-[#0C1015]/60 transition-colors group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                        {starter.label}
                      </span>
                      <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#0F766E] dark:group-hover:text-[#2DD4BF] transition-colors shrink-0" />
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">
                      {starter.prompt}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={msg.role === "user" ? "flex justify-end" : "flex justify-start"}
              >
                <div
                  className={
                    msg.role === "user"
                      ? "max-w-[88%] sm:max-w-[75%] rounded-2xl bg-[#14181F] dark:bg-[#0F766E] text-white px-4 py-3 text-[14.5px] leading-relaxed"
                      : "w-full max-w-3xl space-y-2.5"
                  }
                >
                  {msg.role === "assistant" && (
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {msg.agentName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{msg.pillarCode}</span>
                      <span aria-hidden="true">·</span>
                      <span>{MODE_OPTIONS.find((m) => m.id === msg.mode)?.label ?? "Studio"}</span>
                    </div>
                  )}

                  {msg.role === "user" ? (
                    <div className="space-y-1">
                      {msg.attachedImageName && (
                        <p className="text-[11px] opacity-80 font-mono">
                          Image attached: {msg.attachedImageName}
                        </p>
                      )}
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <ArtifactPreview
                        mode={msg.mode}
                        content={msg.content}
                        onRegisterAgent={onRegisterAgent}
                      />
                      <div className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50/60 dark:bg-[#0C1015]/70 px-4 py-3.5">
                        <MarkdownView content={msg.content} />
                      </div>
                    </div>
                  )}

                  {msg.role === "assistant" && (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400 pl-1">
                      <button
                        type="button"
                        onClick={() => void speakText(msg.content, msg.id)}
                        className="inline-flex items-center gap-1 hover:text-[#0F766E] dark:hover:text-[#2DD4BF] min-h-[32px]"
                      >
                        {isSpeaking && speakingId === msg.id ? (
                          <>
                            <VolumeX className="w-3.5 h-3.5" />
                            <span>Stop</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>Speak</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleCopy(msg.id, msg.content)}
                        className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white min-h-[32px]"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onSendToPipeline(
                            `${msg.pillarCode} Draft — ${msg.agentName}`,
                            msg.content,
                            msg.pillarCode,
                            msg.agentName
                          )
                        }
                        className="inline-flex items-center gap-1 hover:text-[#0F766E] dark:hover:text-[#2DD4BF] font-medium min-h-[32px]"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                        <span>Send to Pipeline</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleExportObsidian(msg)}
                        className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white min-h-[32px]"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>.md</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenObsidianUri(msg)}
                        className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white min-h-[32px]"
                      >
                        <span>Obsidian</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {isSending && (
            <div className="flex items-center gap-2.5 text-sm text-slate-500 dark:text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin text-[#0F766E] dark:text-[#2DD4BF]" />
              <span>{activeAgent.name} is creating on {activePillar.code}…</span>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div ref={endOfChatRef} />
        </div>

        {/* Sticky Composer with Vision/OCR + Mic */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
          className="p-3.5 sm:p-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5"
        >
          <div className="flex lg:hidden items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
            {MODE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onModeChange(opt.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 min-h-[34px] ${
                  mode === opt.id
                    ? "bg-[#14181F] text-white dark:bg-[#0F766E]"
                    : "bg-slate-100 dark:bg-[#0C1015] text-slate-600 dark:text-slate-400"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {attachedImage && (
            <div className="flex items-center gap-3 p-2 rounded-xl bg-slate-50 dark:bg-[#0C1015] border border-slate-200 dark:border-slate-800">
              <img
                src={attachedImage.previewUrl}
                alt="Attached for Vision OCR"
                className="w-11 h-11 rounded-lg object-cover shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                  {attachedImage.name}
                </p>
                <p className="text-[11px] text-slate-500">Ready for Vision / OCR analysis</p>
              </div>
              <button
                type="button"
                onClick={() => setAttachedImage(null)}
                aria-label="Remove image"
                className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="flex items-end gap-2">
            <label
              title="Attach image for Vision / OCR"
              className="min-h-[46px] min-w-[46px] rounded-xl flex items-center justify-center bg-slate-100 dark:bg-[#0C1015] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            >
              <ImagePlus className="w-5 h-5" />
              <input type="file" accept="image/*" onChange={handleImagePick} className="sr-only" />
            </label>

            <button
              type="button"
              onClick={toggleMic}
              aria-label={isListening ? "Stop voice input" : "Start voice input"}
              className={`min-h-[46px] min-w-[46px] rounded-xl flex items-center justify-center transition-colors shrink-0 ${
                isListening
                  ? "bg-red-600 text-white"
                  : "bg-slate-100 dark:bg-[#0C1015] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800"
              }`}
            >
              {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>

            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void handleSend();
                }
              }}
              rows={1}
              placeholder={
                attachedImage
                  ? "Ask OCR or what to extract from this image…"
                  : `Create ${mode} with ${activeAgent.name} on ${activePillar.code}…`
              }
              className="flex-1 min-h-[46px] max-h-36 resize-none rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0C1015] px-4 py-3 text-[14.5px] text-slate-900 dark:text-white placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
            />

            <button
              type="submit"
              disabled={(!input.trim() && !attachedImage) || isSending}
              aria-label="Send message"
              className="min-h-[46px] min-w-[46px] px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] disabled:opacity-40 text-white flex items-center justify-center gap-1.5 text-sm font-medium transition-colors shrink-0"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </div>
        </form>
      </section>

      {showQrScanner && (
        <QrScannerModal
          onClose={() => setShowQrScanner(false)}
          onDecoded={(decoded) => {
            setInput((prev) => (prev ? `${prev}\nScanned QR: ${decoded}` : `Analyze this scanned QR content: ${decoded}`));
          }}
        />
      )}
    </div>
  );
}
