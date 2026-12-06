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

## 3. Anti-AI-Slop & Design Craft Standard
- Every visual, typographic, color, layout, and copy choice must adhere strictly to the researched Anti-AI-Slop rules documented in `docs/memory/RESEARCH_AND_ARCH.md`.
- Reject generic SaaS clichés (purple-indigo gradient blobs, cookie-cutter 3-column icon cards, buzzword copy, fake testimonials, glassmorphism overload).

## 4. Engineering & Git Rules
- **Conventional Commits**: All commits must follow `<type>(<scope>): <description>` (e.g., `chore(gov): ...`, `docs(research): ...`, `feat(web): ...`, `fix(ui): ...`, `style(polish): ...`).
- **Atomic Milestone Commits**: Only commit after relevant checks (file integrity, build, lint/typecheck, or browser verification) pass. Never commit failing builds.
- **Decision Synchronization**: Whenever an architectural, stack, design system, or scope decision is made or adjusted, update `docs/memory/DECISIONS.md` and `docs/memory/STATE.md` in the same milestone.
- **Git Safety**: Never force-push, rewrite shared history, or touch unrelated branches.
