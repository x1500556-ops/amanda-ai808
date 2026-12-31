import "dotenv/config";
import express, { type Request, type Response } from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === "production";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

const app = express();
app.use(express.json({ limit: "8mb" }));

app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ ok: true, service: "name808-studio" });
});

const LANGUAGE_LABELS: Record<string, string> = {
  "en-US": "English",
  "es-ES": "Spanish",
  "fr-FR": "French",
  "de-DE": "German",
  "pt-BR": "Portuguese",
  "ja-JP": "Japanese",
  "zh-CN": "Simplified Chinese",
  "ko-KR": "Korean",
  "ar-SA": "Arabic",
  "hi-IN": "Hindi",
};

interface ChatTurnInput {
  role: "user" | "assistant";
  content: string;
}

interface StudioChatBody {
  message?: string;
  history?: ChatTurnInput[];
  agent?: {
    id: string;
    name: string;
    domain: string;
    role: string;
    systemDirective: string;
  };
  pillar?: {
    number: number;
    code: string;
    title: string;
    domain: string;
    summary: string;
  };
  mode?:
    | "studio"
    | "byox_gas"
    | "obsidian_note"
    | "termux_script"
    | "doc"
    | "site"
    | "slides"
    | "image"
    | "agent";
  language?: string;
  personaName?: string;
  imageBase64?: string;
  imageMimeType?: string;
}

function formatModeDirective(mode: StudioChatBody["mode"]): string {
  switch (mode) {
    case "byox_gas":
      return "Output mode: Build Your Own X (BYOX) in Google Apps Script (GAS). Produce clean, original, MIT-compatible Google Apps Script code blocks (Code.gs with doGet/doPost and helper functions, plus appsscript.json snippet). Zero copied branding or proprietary code.";
    case "obsidian_note":
      return "Output mode: Obsidian APK Markdown Note. Start with clean YAML frontmatter (title, pillar, agent, license: MIT, created), followed by structured headings, [[wikilinks]], and actionable checklists ready for vault import.";
    case "termux_script":
      return "Output mode: Android Termux Bash Script. Output a safe, idempotent shell script using standard POSIX/Termux utilities (curl, jq, git, termux-open-url, termux-clipboard-set) with clear usage comments and zero destructive commands.";
    case "doc":
      return "Output mode: Studio Document. Write a polished, publication-ready document with executive summary, numbered sections, checklist, and SPDX license note.";
    case "site":
      return "Output mode: Single-File Web Site. Return a complete, self-contained HTML5 document inside a single ```html ... ``` code block with clean inline CSS, responsive mobile-first layout, crisp typography, and zero external dependencies or broken URLs.";
    case "slides":
      return "Output mode: Slide Deck. Return a crisp ```json ... ``` array of 5 to 7 slide objects, each with keys { \"title\": string, \"kicker\": string, \"bullets\": string[], \"note\": string } followed by a 1-line summary.";
    case "image":
      return "Output mode: Visual Poster / SVG Graphic. Return ONE clean, minimal, geometrically balanced inline SVG (viewBox=\"0 0 800 500\", crisp palette #14181F, #0F766E, #F6F7F8, readable typography, zero external assets) inside a single ```svg ... ``` code block, plus a brief art note.";
    case "agent":
      return "Output mode: Modular Cue Agent Spec. Return a ```json ... ``` object with { \"name\", \"domain\", \"role\", \"systemDirective\", \"pillarRange\", \"defaultMode\", \"gasHandler\" } plus a short explanation so the founder can register it straight into their Cue agent roster.";
    default:
      return "Output mode: Direct studio creation. Be crisp, structured, original (own name808 branding, license-respecting), and actionable on a phone screen. Include ready-to-use code, specs, or steps when relevant.";
  }
}

app.post("/api/studio/chat", async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: "GEMINI_API_KEY is not configured. Check Settings > Secrets.",
      });
      return;
    }

    const body = req.body as StudioChatBody;
    const message = typeof body.message === "string" ? body.message.trim() : "";
    const hasImage = Boolean(body.imageBase64 && body.imageMimeType);

    if ((!message && !hasImage) || message.length > 8000) {
      res.status(400).json({ error: "Please enter a message (up to 8000 chars) or attach an image." });
      return;
    }

    const langCode = typeof body.language === "string" ? body.language : "en-US";
    const langName = LANGUAGE_LABELS[langCode] || "English";

    const agentName = body.agent?.name ?? "Brain² Architect";
    const agentRole = body.agent?.role ?? "Modular studio architect";
    const agentDirective = body.agent?.systemDirective ?? "Plan clearly and generate modular, reusable outputs.";
    const pillarLine = body.pillar
      ? `Active Pillar: #${body.pillar.number} (${body.pillar.code}) — ${body.pillar.title} [${body.pillar.domain}]. Context: ${body.pillar.summary}`
      : "Active Pillar: IOP-08 Brain² Agent Playground (Standalone)";

    const systemInstruction = [
      `You are ${body.personaName || "Amanda"}, an AI-labelled multilingual creative studio partner inside name808 (Brain² Creation Studio).`,
      `Respond clearly in ${langName} (${langCode}). If the user attaches an image, accurately perform OCR text extraction and visual analysis before fulfilling the request.`,
      `Active Cue Agent: ${agentName} — ${agentRole}.`,
      `Agent Directive: ${agentDirective}`,
      pillarLine,
      formatModeDirective(body.mode),
      "Workflow awareness: HOOLULU → HiAi-808 → RSIS808 → REA → MCP+CLI-HUB+RDM → ARTIFACT → VERIFIED → QR/Button → Free → Paid Yes → Founder Money.",
      "Always respect software licenses (MIT/Apache-2.0/CC0), keep original name808 terminology, never invent fake credentials or claim external publishing/payments occurred, and report PASS/FAIL/UNKNOWN honestly when auditing proof.",
    ].join("\n\n");

    const history = Array.isArray(body.history) ? body.history.slice(-10) : [];
    const transcriptContext = history
      .filter((t) => t && (t.role === "user" || t.role === "assistant") && typeof t.content === "string")
      .map((t) => `${t.role === "user" ? "Founder" : agentName}: ${t.content.slice(0, 1400)}`)
      .join("\n\n");

    const textPart = [
      transcriptContext ? `Prior conversation context:\n${transcriptContext}` : "",
      `Latest request from Founder:\n${message || "Extract all visible text (OCR) and summarize key insights from this image."}`,
    ]
      .filter(Boolean)
      .join("\n\n");

    const allowedImageMimes = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);
    const inputPayload =
      hasImage && body.imageMimeType && allowedImageMimes.has(body.imageMimeType) && body.imageBase64
        ? [
            {
              type: "image" as const,
              mime_type: body.imageMimeType,
              data: body.imageBase64,
            },
            {
              type: "text" as const,
              text: textPart,
            },
          ]
        : textPart;

    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      input: inputPayload,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: "low" },
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({ error: "No text response was returned by the model." });
      return;
    }

    res.json({
      reply,
      agentName,
      pillarCode: body.pillar?.code ?? "IOP-08",
      mode: body.mode ?? "studio",
      language: langCode,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to generate studio response.";
    console.error("[studio/chat]", msg);
    res.status(502).json({ error: msg });
  }
});

interface VisionOcrBody {
  imageBase64?: string;
  imageMimeType?: string;
  prompt?: string;
  language?: string;
}

app.post("/api/vision/ocr", async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({ error: "GEMINI_API_KEY is not configured. Check Settings > Secrets." });
      return;
    }
    const body = req.body as VisionOcrBody;
    const allowedMimes = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);
    if (!body.imageBase64 || !body.imageMimeType || !allowedMimes.has(body.imageMimeType)) {
      res.status(400).json({ error: "Please upload a valid PNG, JPEG, WebP, or GIF image." });
      return;
    }
    const langCode = typeof body.language === "string" ? body.language : "en-US";
    const langName = LANGUAGE_LABELS[langCode] || "English";
    const userPrompt =
      (typeof body.prompt === "string" && body.prompt.trim()) ||
      `Extract all readable text faithfully (OCR), summarize what is shown, and list any URLs, codes, or action items in ${langName}.`;

    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      input: [
        {
          type: "image",
          mime_type: body.imageMimeType,
          data: body.imageBase64,
        },
        {
          type: "text",
          text: userPrompt,
        },
      ],
      system_instruction: "You are a precise Vision & OCR assistant inside name808. Be accurate and state clearly when text is illegible rather than guessing.",
      generation_config: { thinking_level: "low" },
      store: false,
    });

    const text = interaction.output_text?.trim();
    if (!text) {
      res.status(502).json({ error: "No OCR result was returned." });
      return;
    }
    res.json({ text });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Vision/OCR analysis failed.";
    console.error("[vision/ocr]", msg);
    res.status(502).json({ error: msg });
  }
});

interface PipelineExecuteBody {
  title?: string;
  stage?: string;
  summary?: string;
  pillarCode?: string;
  agentName?: string;
  artifactText?: string;
}

app.post("/api/pipeline/execute", async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: "GEMINI_API_KEY is not configured. Check Settings > Secrets.",
      });
      return;
    }

    const body = req.body as PipelineExecuteBody;
    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (!title) {
      res.status(400).json({ error: "Pipeline item title is required." });
      return;
    }

    const stage = typeof body.stage === "string" ? body.stage.trim() : "REA";
    const summary = typeof body.summary === "string" ? body.summary.slice(0, 3000) : "";
    const pillarCode = typeof body.pillarCode === "string" ? body.pillarCode : "IOP-08";
    const agentName = typeof body.agentName === "string" ? body.agentName : "Brain² Architect";
    const artifactText = typeof body.artifactText === "string" ? body.artifactText.slice(0, 4000) : "";

    const prompt = [
      `Run a structured engineering & proof pass for stage "${stage}" inside the name808 workflow:`,
      "HOOLULU → HiAi-808 → RSIS808 → REA → MCP+CLI-HUB+RDM → ARTIFACT → VERIFIED → QR/Button → Free → Paid Yes → Founder Money.",
      `Item Title: ${title}`,
      `Pillar: ${pillarCode}`,
      `Assigned Agent: ${agentName}`,
      `Summary: ${summary}`,
      artifactText ? `Current Artifact Draft:\n${artifactText}` : "",
      "Evaluate honestly with proofVerdict = PASS, FAIL, or UNKNOWN (use UNKNOWN when external evidence is missing). Do not invent fake metrics, URLs, or claim external payments occurred.",
    ]
      .filter(Boolean)
      .join("\n\n");

    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      input: prompt,
      system_instruction:
        "You are the RSIS808 + REA workflow and proof engine for name808. Return strictly valid JSON matching the requested schema.",
      generation_config: { thinking_level: "low" },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            stageBrief: { type: "string", description: "Concise executive output for this workflow stage." },
            proofVerdict: {
              type: "string",
              description: "Must be one of PASS, FAIL, or UNKNOWN based strictly on available artifact evidence.",
            },
            verificationChecks: {
              type: "array",
              items: { type: "string" },
              description: "3 to 5 concrete verification criteria checked or recommended.",
            },
            artifactSnippet: {
              type: "string",
              description: "Actionable markdown or Google Apps Script Code.gs snippet representing this stage deliverable.",
            },
            nextDoorAction: {
              type: "string",
              description: "Best next action across Obsidian APK, GitHub, GitMCP, Termux, NotebookLM, or GAS Marketplace.",
            },
          },
          required: ["stageBrief", "proofVerdict", "verificationChecks", "artifactSnippet", "nextDoorAction"],
        },
      },
      store: false,
    });

    const raw = interaction.output_text?.trim() || "{}";
    const parsed = JSON.parse(raw) as {
      stageBrief: string;
      proofVerdict: string;
      verificationChecks: string[];
      artifactSnippet: string;
      nextDoorAction: string;
    };

    res.json(parsed);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Pipeline execution failed.";
    console.error("[pipeline/execute]", msg);
    res.status(502).json({ error: msg });
  }
});

const ALLOWED_VOICES = new Set(["Charon", "Kore", "Fenrir", "Puck", "Zephyr"]);

app.post("/api/voice/speak", async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: "GEMINI_API_KEY is not configured. Check Settings > Secrets.",
      });
      return;
    }

    const textRaw = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    if (!textRaw) {
      res.status(400).json({ error: "Text is required for speech synthesis." });
      return;
    }

    const cleanedText = textRaw
      .replace(/```[\s\S]*?```/g, " Code block ready in your studio card. ")
      .replace(/[#*_`>~]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 750);

    const requestedVoice = typeof req.body?.voice === "string" ? req.body.voice : "Charon";
    const voice = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : "Charon";
    const requestedLang = typeof req.body?.language === "string" ? req.body.language : "en-US";
    const language = LANGUAGE_LABELS[requestedLang] ? requestedLang : "en-US";

    const style =
      voice === "Charon"
        ? "Calm, composed, crisp studio intelligence voice, concise pacing"
        : "Warm, clear, articulate executive creative partner voice, natural pacing";

    const interaction = await audioAi.interactions.create({
      model: "gemini-3.8-flash-lite-tts",
      input: [
        {
          type: "text",
          text: cleanedText,
          annotations: [
            {
              type: "speech_metadata",
              style,
            },
          ],
        },
      ],
      response_format: { type: "audio" },
      generation_config: {
        speech_config: [
          {
            language,
            voice,
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: "Voice model did not return audio output." });
      return;
    }

    res.json({
      audioBase64: audio.data,
      mimeType: audio.mime_type || "audio/wav",
      voice,
      language,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Speech synthesis failed.";
    console.error("[voice/speak]", msg);
    res.status(502).json({ error: msg });
  }
});

const GITHUB_USERNAME_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;
const GITHUB_REPO_RE = /^[a-zA-Z0-9._-]{1,100}$/;

app.get("/api/github/account/:username", async (req: Request, res: Response) => {
  const username = String(req.params.username || "").trim();
  if (!GITHUB_USERNAME_RE.test(username)) {
    res.status(400).json({ error: "Enter a valid GitHub username (letters, numbers, hyphens)." });
    return;
  }

  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "name808-studio",
  };

  try {
    const [profileRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, { headers }),
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=10`, {
        headers,
      }),
    ]);

    if (profileRes.status === 404) {
      res.status(404).json({ error: `GitHub account "${username}" was not found.` });
      return;
    }
    if (profileRes.status === 403 || reposRes.status === 403) {
      res.status(429).json({ error: "GitHub public API rate limit reached. Try again shortly." });
      return;
    }
    if (!profileRes.ok) {
      res.status(profileRes.status).json({ error: `GitHub API returned status ${profileRes.status}.` });
      return;
    }

    const profile = (await profileRes.json()) as {
      login: string;
      name: string | null;
      avatar_url: string;
      html_url: string;
      bio: string | null;
      public_repos: number;
      followers: number;
      following: number;
      updated_at: string;
    };

    const rawRepos = reposRes.ok
      ? ((await reposRes.json()) as Array<{
          id: number;
          name: string;
          full_name: string;
          html_url: string;
          description: string | null;
          language: string | null;
          stargazers_count: number;
          fork: boolean;
          updated_at: string;
          default_branch?: string;
          license: { spdx_id?: string | null } | null;
        }>)
      : [];

    res.json({
      profile: {
        login: profile.login,
        name: profile.name || profile.login,
        avatarUrl: profile.avatar_url,
        htmlUrl: profile.html_url,
        bio: profile.bio || "",
        publicRepos: profile.public_repos,
        followers: profile.followers,
        following: profile.following,
        updatedAt: profile.updated_at,
      },
      repos: rawRepos.map((r) => ({
        id: r.id,
        name: r.name,
        fullName: r.full_name,
        htmlUrl: r.html_url,
        description: r.description || "",
        language: r.language || "Mixed",
        stars: r.stargazers_count,
        isFork: r.fork,
        defaultBranch: r.default_branch || "main",
        license: r.license?.spdx_id || "Unspecified",
        updatedAt: r.updated_at,
      })),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Could not reach GitHub API.";
    console.error("[github/account]", msg);
    res.status(502).json({ error: msg });
  }
});

app.post("/api/github/intel", async (req: Request, res: Response) => {
  try {
    const owner = String(req.body?.owner || "").trim();
    const repo = String(req.body?.repo || "").trim();
    if (!GITHUB_USERNAME_RE.test(owner) || !GITHUB_REPO_RE.test(repo)) {
      res.status(400).json({ error: "Enter a valid GitHub owner and repository name." });
      return;
    }

    const headers = {
      Accept: "application/vnd.github+json",
      "User-Agent": "name808-studio",
    };

    const [repoRes, langsRes, readmeRes] = await Promise.all([
      fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`, { headers }),
      fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/languages`, { headers }),
      fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/readme`, {
        headers: { ...headers, Accept: "application/vnd.github.raw+json" },
      }),
    ]);

    if (repoRes.status === 404) {
      res.status(404).json({ error: `Repository "${owner}/${repo}" was not found.` });
      return;
    }
    if (!repoRes.ok) {
      res.status(repoRes.status).json({ error: `GitHub API returned status ${repoRes.status}.` });
      return;
    }

    const meta = (await repoRes.json()) as {
      full_name: string;
      description: string | null;
      html_url: string;
      default_branch: string;
      stargazers_count: number;
      open_issues_count: number;
      forks_count: number;
      license: { spdx_id?: string | null } | null;
      topics?: string[];
    };
    const languages = langsRes.ok ? ((await langsRes.json()) as Record<string, number>) : {};
    const readmeRaw = readmeRes.ok ? (await readmeRes.text()).slice(0, 3500) : "";

    let aiSummary = "";
    if (process.env.GEMINI_API_KEY) {
      const intelPrompt = [
        `Repository: ${meta.full_name}`,
        `Description: ${meta.description || "None"}`,
        `License: ${meta.license?.spdx_id || "Unspecified"}`,
        `Languages: ${Object.keys(languages).join(", ") || "Unknown"}`,
        readmeRaw ? `README excerpt:\n${readmeRaw}` : "README unavailable.",
        "Summarize in 4 crisp bullets: (1) what this repo does, (2) license compatibility for name808 BYOX, (3) best reuse pattern without copying branding, (4) suggested Pillar or Door integration.",
      ].join("\n\n");

      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        input: intelPrompt,
        system_instruction: "You are GitIntelligence inside name808. Be factual, concise, and respect software licenses.",
        generation_config: { thinking_level: "low" },
        store: false,
      });
      aiSummary = interaction.output_text?.trim() || "";
    }

    res.json({
      fullName: meta.full_name,
      htmlUrl: meta.html_url,
      description: meta.description || "",
      defaultBranch: meta.default_branch,
      stars: meta.stargazers_count,
      forks: meta.forks_count,
      openIssues: meta.open_issues_count,
      license: meta.license?.spdx_id || "Unspecified",
      languages: Object.keys(languages),
      topics: meta.topics || [],
      readmeExcerpt: readmeRaw.slice(0, 800),
      aiSummary,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "GitIntelligence analysis failed.";
    console.error("[github/intel]", msg);
    res.status(502).json({ error: msg });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname);
    const indexHtml = path.join(distDir, "index.html");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
    }
    app.get("*", (_req: Request, res: Response) => {
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send("Build output missing. Run npm run build first.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`name808 studio server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
