# GEMINI.md — Project Governance & Engineering Rules

## Project Identity
- **Project**: AI Mock Interview Platform (Resume + Target Job Description adaptive questioning, gap analysis, performance scoring, and retakes).
- **Repository**: `/Users/anvisingh/Documents/Majorproject_mocklingo_mockinterview/mockinterview`
- **Memory & Decision Root**: `docs/memory/`
  - `docs/memory/DECISIONS.md` — Master decision log (choice, alternatives researched, rationale, trade-offs, date).
  - `docs/memory/RESEARCH_AND_ARCH.md` — Research findings, anti-AI-slop rules, folder structure, and Phase 2+ application handoff boundary.
  - `docs/memory/STATE.md` — Milestone progress, verification results, open items, and Git commit hashes.

## 1. Scope & Phasing Rule
- **Website-First Delivery**: Phase 1 builds the **complete, working website first** (editorial/interactive experience, authentic copy, responsive layout, working interactive showcase/simulation flows) before full backend/API/auth/database application engineering.
- **Clean Handoff Boundary**: Structure data models, interfaces, routes, and components so the subsequent full-application phase can plug in real LLM questioning, resume/JD parsing, persistence, and scoring APIs without rewriting the UI.
- **No Broken Stubs**: Never leave dead buttons, 404 internal links, unhandled promise rejections, "coming soon" broken placeholders, or unlabelled fake-backend forms in the live UI. Interactive previews must clearly behave as working interactive simulations/experiences.

## 2. Token & Context Efficiency Rules
- **Narration-Free Execution**: Between phases and tool calls, avoid verbose filler or status narration. Report concisely at phase boundaries and final summaries.
- **Diffs Only on Edits**: Use targeted edits (`edit_file`) rather than rewriting whole files once created.
- **Bounded File Reads**: Locate targets with search (`rg -n`) first and read only relevant line ranges. Never re-read unchanged files redundantly.
- **Disciplined Browser Checks**: Do not run intermediate `/browser` sessions during early scaffolding or minor edits; reserve browser verification for the dedicated Verification (Phase 3) and Polish (Phase 4) loops.

## 3. Anti-AI-Slop & Visual Craft Rules
- **Strictly Banned Patterns**:
  - Dark-mode purple/indigo/cyan mesh gradients, glowing blurred hero blobs, and dot-grid backgrounds.
  - Centered pill badges with sparkle/rocket emojis (`✨`, `🚀`), decorative emojis in headings, and fake stock-avatar testimonials.
  - Giant thin display headlines with a single italicized gradient or accent word.
  - Repetitive 3-column bento grids of cards-inside-cards with tiny icons inside colored squares, heavy drop shadows, or symmetrical sections of identical visual weight.
  - Generic buzzwords ("Supercharge", "Unlock", "10x", "Next-gen AI-powered", "Elevate", "Unleash", "Revolutionize", "Seamless"), em-dash spam in headings (`—`), and generic ChatGPT-style chat bubbles.
- **Mandated Visual & Product Craft**:
  - Intentional high-contrast editorial/studio palette (maximum 1 crisp primary brand accent on a clean neutral canvas) using sharp `1px` hairline borders instead of nested cards or heavy drop shadows.
  - Distinct display + UI + monospace typography pairing (`>= 4.5:1` contrast) with `tabular-nums` for scores, timers, and deltas.
  - Asymmetric visual hierarchy where the live interactive product stage dominates above the fold, followed by varying section rhythms and concrete domain-specific microcopy.

## 4. Swarm File-Ownership Rules
- **Strict File Ownership**: Every build worker on the shared Swarm board owns an explicit, disjoint list of files/directories; no two concurrent workers may edit the same file.
- **Isolated Concurrent Edits**: When workers edit code concurrently in Phase 2, assign `workspace: "share"` (or isolated branches) and integrate cleanly at the coordinator before running unified build/test gates.
- **Role Discipline**: `@auditor`, `@market-researcher`, and `@design-architect` stay read-only/research-only; only `@ui-builder` and `@interactive-builder` modify application source files; `@verifier` scores live builds with concrete file/DOM evidence.

## 5. Atomic Git Milestone & Engineering Rules
- **Conventional Commits**: All commits must follow `<type>(<scope>): <description>` (e.g., `chore(gov): ...`, `docs(research): ...`, `feat(web): ...`, `fix(ui): ...`, `style(polish): ...`).
- **Atomic Milestone Commits**: Only commit after relevant checks (file integrity, `tsc`, `eslint`, `vitest`, `vite build`, or `/browser` verification) pass. Never commit failing builds.
- **Decision Synchronization**: Whenever an architectural, stack, design system, or scope decision is made or adjusted, update `docs/memory/DECISIONS.md` and `docs/memory/STATE.md` in the same milestone.
- **Git Safety**: Never force-push, rewrite shared history, or touch unrelated branches.
