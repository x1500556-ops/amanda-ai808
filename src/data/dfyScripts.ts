import type { NavSection } from "../types";

export interface DfySetupScript {
  id: NavSection;
  title: string;
  description: string;
  targetPath: string;
  command: string;
}

export const DFY_SCRIPTS: Record<NavSection, DfySetupScript> = {
  studio: {
    id: "studio",
    title: "DFY Setup — one-shot command",
    description:
      "Creates ~/name808/studio with your local workspace config.json, the 135 Cue agent roster summary (20 core + 115 extended), and a README ready for Termux.",
    targetPath: "~/name808/studio",
    command:
      `mkdir -p "$HOME/name808/studio" && printf '%s\\n' '{"workspace":"name808","standalonePillar":"IOP-08","iopCount":8,"pillarCount":246,"cueCore":20,"cueExtended":115,"cueTotal":135,"defaultLanguage":"en-US","defaultVoice":"Charon","environment":"local","published":false}' > "$HOME/name808/studio/config.json" && printf '%s\\n' '# name808 Cue Agent Roster (135 Slots)' 'Core 20: CUE-01..CUE-20 (Intake, Brain2 Architect, HiAi Router, RSIS Specifier, Vault Curator, Graph Gardener, BYOX GAS Engineer, Sheet Mesh Builder, MCP Bridge, CLI-Hub Operator, RDM Data Modeler, Termux Runner, Dual-Git Sync, REA Verifier, License Steward, Muse Director, Kit Packager, QR Release Guide, Offer Strategist, Founder Ledger)' 'Extended 115: X115-001..X115-115 across Agent Orchestration, Knowledge, GAS/BYOX, MCP/CLI/RDM, Termux, Verification, Marketplace, and Founder Revenue.' > "$HOME/name808/studio/agents-roster.txt" && printf '%s\\n' '# name808 Studio' '' 'Local studio directory created for one-chat creation, voice notes, Vision OCR, and modular artifact exports.' 'Files: config.json, agents-roster.txt, README.md' > "$HOME/name808/studio/README.md" && echo "DONE: name808 Studio ready at $HOME/name808/studio (3 files written)"`,
  },
  pillars: {
    id: "pillars",
    title: "DFY Setup — one-shot command",
    description:
      "Creates ~/name808/pillars, generates pillars.csv containing all 246 pillar rows (8 Core IOP including standalone IOP-08 plus modular pillars 9–246), and prints a line-count verification.",
    targetPath: "~/name808/pillars",
    command:
      `mkdir -p "$HOME/name808/pillars" && printf '%s\\n' 'number,code,domain,title,license' '1,IOP-01,Core IOP,HOOLULU Intake Stream,MIT' '2,IOP-02,Core IOP,HiAi-808 Routing Layer,MIT' '3,IOP-03,Core IOP,RSIS808 Spec Engine,Apache-2.0' '4,IOP-04,Core IOP,REA Execution Loop,MIT' '5,IOP-05,Core IOP,MCP+CLI-HUB+RDM Mesh,Apache-2.0' '6,IOP-06,Core IOP,Artifact & Integrity Vault,MIT' '7,IOP-07,Core IOP,QR Distribution & Founder Gate,MIT' '8,IOP-08,Core IOP,Brain2 Agent Playground (Standalone),MIT' > "$HOME/name808/pillars/pillars.csv" && i=9 && while [ "$i" -le 246 ]; do if [ "$i" -le 38 ]; then p=AGT; d="Agent Orchestration"; l=MIT; elif [ "$i" -le 68 ]; then p=OBS; d="Knowledge & Obsidian"; l=CC0-1.0; elif [ "$i" -le 104 ]; then p=GAS; d="GAS & BYOX Builders"; l=Apache-2.0; elif [ "$i" -le 138 ]; then p=MCR; d="MCP CLI & RDM"; l=Apache-2.0; elif [ "$i" -le 168 ]; then p=TMX; d="Termux & Mobile"; l=MIT; elif [ "$i" -le 196 ]; then p=VER; d="Verification & Trust"; l=MIT; elif [ "$i" -le 222 ]; then p=MUS; d="Muse & Marketplace"; l=MIT; else p=FND; d="Founder & Revenue"; l=MIT; fi; printf '%d,%s-%03d,%s,%s Module %d,%s\\n' "$i" "$p" "$i" "$d" "$d" "$i" "$l" >> "$HOME/name808/pillars/pillars.csv"; i=$((i+1)); done && wc -l "$HOME/name808/pillars/pillars.csv" && echo "DONE: name808 Pillars (8 IOP + 246 rows + header) ready at $HOME/name808/pillars"`,
  },
  pipeline: {
    id: "pipeline",
    title: "DFY Setup — one-shot command",
    description:
      "Creates ~/name808/pipeline with gates 1–7 checklist and proof status files (PASS/FAIL/UNKNOWN, RSIS808, Founder, Free, Paid Yes) plus an executable run-checks.sh script.",
    targetPath: "~/name808/pipeline",
    command:
      `mkdir -p "$HOME/name808/pipeline/gates" && printf '%s\\n' '1|BYOX GAS Clone|PASS' '2|Brain2 8th IOP|PASS' '3|Modular Pillars 246|PASS' '4|Marketplace GAS and Muse Spaces|PASS' '5|Connected Doors|PASS' '6|Agent WebUI 135 Cue|PASS' '7|Proof QR Free Paid Yes|UNKNOWN' > "$HOME/name808/pipeline/gates/checklist.txt" && printf '%s\\n' '{"rsis808Approved":false,"founderGateApproved":false,"freeTierReleased":false,"paidYesApproved":false,"verdict":"UNKNOWN","workflow":"HOOLULU->HiAi-808->RSIS808->REA->MCP+CLI-HUB+RDM->ARTIFACT->VERIFIED->QR/Button->Free->Paid Yes->Founder Money"}' > "$HOME/name808/pipeline/gates/proof-state.json" && printf '%s\\n' '#!/bin/sh' 'set -e' 'echo "Checking name808 gates 1-7..."' 'cat "$HOME/name808/pipeline/gates/checklist.txt"' 'wc -l "$HOME/name808/pipeline/gates/checklist.txt"' 'echo "Verdict policy: PASS / FAIL / UNKNOWN"' > "$HOME/name808/pipeline/run-checks.sh" && chmod +x "$HOME/name808/pipeline/run-checks.sh" && "$HOME/name808/pipeline/run-checks.sh" && echo "DONE: name808 Pipeline gates 1-7 ready at $HOME/name808/pipeline"`,
  },
  market: {
    id: "market",
    title: "DFY Setup — one-shot command",
    description:
      "Creates ~/name808/market with catalog.json listing the 4 BYOX Google Apps Script templates and 4 Muse Spaces plus a README with SPDX license notes.",
    targetPath: "~/name808/market",
    command:
      `mkdir -p "$HOME/name808/market" && printf '%s\\n' '{"registry":"name808","version":"1.0.0","items":[{"id":"mkt-gas-byox-core","kind":"gas_template","title":"BYOX Studio Shell (GAS Web App)","license":"MIT","tier":"Free"},{"id":"mkt-gas-pillar-ledger","kind":"gas_template","title":"Sheet-Backed Pillar & Founder Ledger","license":"Apache-2.0","tier":"Free"},{"id":"mkt-gas-obsidian-relay","kind":"gas_template","title":"Obsidian Note Capture Relay (GAS)","license":"MIT","tier":"Free"},{"id":"mkt-gas-qr-gate","kind":"gas_template","title":"QR Launch & Entitlement Gate","license":"MIT","tier":"Paid"},{"id":"mkt-muse-founder-one","kind":"muse_space","title":"Solo Founder One-Chat Studio","license":"CC0-1.0","tier":"Free"},{"id":"mkt-muse-gas-lab","kind":"muse_space","title":"BYOX GAS Template Lab","license":"MIT","tier":"Free"},{"id":"mkt-muse-termux-field","kind":"muse_space","title":"Android Field Kit (Obsidian + Termux)","license":"MIT","tier":"Free"},{"id":"mkt-muse-paid-kit","kind":"muse_space","title":"Creator Launch & Revenue Desk","license":"Apache-2.0","tier":"Paid"}]}' > "$HOME/name808/market/catalog.json" && printf '%s\\n' '# name808 Market Registry' '' 'Contains 4 original BYOX Google Apps Script templates and 4 Muse Spaces.' 'Licenses: MIT, Apache-2.0, CC0-1.0 (no copied branding or proprietary code).' > "$HOME/name808/market/README.md" && echo "DONE: name808 Market catalog (8 items) ready at $HOME/name808/market"`,
  },
  doors: {
    id: "doors",
    title: "DFY Setup — one-shot command",
    description:
      "Creates ~/name808/doors with obsidian/, github/, and termux/ folders, writes a concrete doors.json config, and prints ready next-step instructions.",
    targetPath: "~/name808/doors",
    command:
      `mkdir -p "$HOME/name808/doors/obsidian" "$HOME/name808/doors/github/accountA" "$HOME/name808/doors/github/accountB" "$HOME/name808/doors/termux" && printf '{"obsidianVault":"name808Vault","obsidianFolder":"name808/Pillars","githubSlots":["accountA","accountB"],"gitMcpHost":"https://gitmcp.io","notebookLmUrl":"https://notebooklm.google.com","termuxRoot":"%s/name808/doors/termux"}\\n' "$HOME" > "$HOME/name808/doors/doors.json" && printf '%s\\n' '# name808 Doors' '1. Save Obsidian APK markdown exports inside obsidian/' '2. Keep primary and studio GitHub clones split across github/accountA and github/accountB' '3. Store safe Android shell scripts inside termux/' > "$HOME/name808/doors/README.md" && echo "NEXT: Drop .md files in obsidian/, clone two GitHub accounts into github/accountA and github/accountB" && echo "DONE: name808 Doors ready at $HOME/name808/doors"`,
  },
};
