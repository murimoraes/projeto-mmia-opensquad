# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Install dependencies
npm install

# Run all tests
npm test
# or: node --test tests/*.test.js

# Run a single test file
node --test tests/agents.test.js

# Lint
npm run lint

# Bump version (writes version to templates/_opensquad/.opensquad-version and stages it)
npm run version
```

CI runs on Node.js 20 against `master`. Tests use Node's built-in `node:test` runner — no external test framework.

## Architecture Overview

Opensquad is a **file-based multi-agent orchestration framework** distributed as an npm CLI. It has two distinct layers:

### 1. The CLI package (`src/`, `bin/`)

Plain Node.js (ESM, no transpilation). Entry point: `bin/opensquad.js`. Key modules:

- `src/init.js` — Scaffolds a new project: copies `templates/`, IDE-specific files, installs all bundled skills, writes `_opensquad/_memory/preferences.md`
- `src/update.js` — Upgrades an existing project by overwriting canonical sources while protecting `_opensquad/_memory/`, `agents/`, and `squads/`
- `src/skills.js` — CRUD for skills: install/remove from `skills/<name>/SKILL.md`, metadata parsed from YAML frontmatter
- `src/agents.js` — CRUD for agents: install/remove from `agents/<id>.agent.md`, metadata from YAML frontmatter in bundled `agents/<id>/AGENT.md`
- `src/runs.js` — Read-only: lists run history by scanning `squads/*/output/*/state.json`
- `src/i18n.js` — Simple locale loader; `src/locales/` has `en.json`, `pt-BR.json`, `es.json`

### 2. The runtime system (`_opensquad/core/`)

These are **prompt/instruction files loaded at runtime by the AI IDE** — not executed by Node. They define the behavior of agents inside the IDE:

- `_opensquad/core/runner.pipeline.md` — The Pipeline Runner: step-by-step execution protocol, state.json writes, output versioning (`squads/{name}/output/{run_id}/{group}/v{N}/{file}`), checkpoint handling, veto conditions
- `_opensquad/core/architect.agent.yaml` — The Architect: designs squads via 4-phase flow (Discovery → Investigation → Design → Build), edits/lists/deletes squads
- `_opensquad/core/skills.engine.md` — Skills Engine: install/remove/resolve skills, MCP config writes to `.claude/settings.local.json`, skill injection into agent context
- `_opensquad/core/prompts/` — Phase prompts dispatched as subagents during squad creation
- `_opensquad/core/best-practices/` — Domain guides injected into agent context when a pipeline step declares a `format:` field (e.g. `instagram-feed`, `blog-post`)

### 3. Templates (`templates/`)

Files copied to the user's project during `init`/`update`. Two categories:
- `templates/ide-templates/{ide}/` — IDE-specific config (CLAUDE.md, .mcp.json, AGENTS.md, etc.)
- Everything else — common scaffolding (squads/, package.json, .gitignore)

The `CANONICAL_SOURCES` in `src/init.js` defines what gets overwritten on `update`: `_opensquad/core/`, `_opensquad/config/`, and `dashboard/`. User content (`squads/`, `agents/`, `_opensquad/_memory/`) is always protected.

### 4. Squad runtime data model

When a user runs a squad, the Pipeline Runner creates:
```
squads/{name}/
  squad.yaml            # squad definition (agents, pipeline, skills)
  squad-party.csv       # agent roster (id, displayName, icon, path)
  state.json            # live dashboard state (deleted after run, archived to output/)
  pipeline/steps/       # step instruction files (.md)
  agents/               # installed agent files (.agent.md)
  output/{run_id}/      # versioned output (YYYY-MM-DD-HHmmss)
  _memory/memories.md   # persistent squad preferences (updated after each run)
  _memory/runs.md       # reverse-chronological run log
```

## Key Conventions

- **File-based truth**: no database, no registry. A skill is installed iff `skills/<name>/SKILL.md` exists. An agent is installed iff `agents/<id>.agent.md` exists.
- **Never use Bash `mkdir`** inside AI-executed core files — use the Write tool (creates parent dirs automatically, avoids Windows path separator issues). This constraint is in `architect.agent.yaml`.
- **Agent IDs**: must match `^[a-z0-9][a-z0-9-]*$` (validated in `src/agents.js` and `src/skills.js`).
- **Skill types**: `mcp` | `script` | `hybrid` | `prompt`. MCP skills write to `.claude/settings.local.json` on install.
- **Version file**: `templates/_opensquad/.opensquad-version` is the canonical version for update diffing. The `npm run version` script keeps it in sync with `package.json`.
- **Commit style**: Conventional Commits — `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `perf:`, `test:`.

## Contributing

The primary contribution path is **adding skills, agents, and best-practice guides** — not changing core architecture. The `opensquad-skill-creator` skill scaffolds new skills. When adding a skill, also update `skills/README.md`. When adding a best-practice guide, register it in `_opensquad/core/best-practices/_catalog.yaml`.

The filesystem is the source of truth by design. Do not introduce databases, additional infrastructure, or heavy dependencies.
