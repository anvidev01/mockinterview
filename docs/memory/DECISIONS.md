# Master Decision Log (`DECISIONS.md`)

> Every major architectural, product, stack, visual design, and scope decision is recorded here with researched alternatives, rationale, and trade-offs.

---

## DEC-001: Governance & Memory Tracking Structure
- **Date**: 2026-12-06
- **Status**: Accepted
- **Decision**: Use `GEMINI.md` at the repository root for permanent rules, paired with `docs/memory/` containing `DECISIONS.md`, `RESEARCH_AND_ARCH.md`, and `STATE.md`.
- **Alternatives Researched**: Single root `NOTES.md`, `.gemini/` local-only notes, or `decisions/` ADR-per-file directory.
- **Rationale & Evidence**: Keeping `docs/memory/` inside the tracked Git repository preserves shared context across sessions, agents, and milestones without scattering dozens of premature ADR files.
- **Trade-offs**: Files must be updated atomically at each milestone to prevent drift; enforced via `GEMINI.md`.

## DEC-002: Brand Positioning & Product Concept ("Mocklingo — Editorial Interview Rehearsal & Gap Studio")
- **Date**: 2026-12-06
- **Status**: Accepted
- **Decision**: Position the website as **Mocklingo — Editorial Interview Rehearsal & Gap Studio**, focused on transparent pre-interview deliberate practice: Resume + Target JD gap probing, cited 5-axis rubric feedback, and 90-second micro-retakes.
- **Alternatives Researched**: Live-call "stealth copilot" positioning (Final Round AI model), generic "AI Career Coach" branding, or recruiter-only screening guide generator (Prepper.ai model).
- **Rationale & Evidence**: Competitor teardown (`Researcher A`) showed severe candidate backlash against live-call cheating copilots, auto-renew traps, and generic LLM wrappers, while revealing strong unmet demand for transparent Resume-to-JD discrepancy probing and low-fatigue micro-retakes.
- **Trade-offs**: Explicitly disclaims live-interview stealth assistance; gains stronger candidate trust, ethical differentiation, and clear rubric credibility.

## DEC-003: Website Type ("Hybrid Editorial Flagship & Multi-Route Interactive Simulation Studio")
- **Date**: 2026-12-06
- **Status**: Accepted
- **Decision**: Build a **Hybrid Editorial Flagship & Multi-Route Interactive Simulation Studio** (`/`, `/workbench`, `/session`, `/debrief`, `/charter`) with an immediate zero-login 30-second Hero Micro-Simulation on `/`.
- **Alternatives Researched**: Static editorial landing page + waitlist; auth-gated SaaS dashboard clone; single-page vertical scroll combining all workflows.
- **Rationale & Evidence**: Static brochures fail to overcome "generic ChatGPT wrapper" skepticism, auth gates block instant tryouts and create fake-backend stubs, and single-scroll layouts cause post-session cognitive overload. Multi-route progressive disclosure lets candidates test adaptive probing in 10 seconds above the fold, then move through intake, rehearsal, cited debrief, and ethical charter cleanly.
- **Trade-offs**: Requires thoughtful cross-route client state persistence (`localStorage` + React context) so transitions from Hero -> Workbench -> Session -> Debrief feel seamless.

## DEC-004: Visual Design System & Anti-AI-Slop Craft ("Warm Editorial Paper & Charcoal Ink")
- **Date**: 2026-12-06
- **Status**: Accepted
- **Decision**: Adopt a **Warm Editorial Paper & Charcoal Ink** light-first system (`#F9F6F0` paper, `#F0EBE1` alabaster surface, `#22201E` charcoal ink, `#A84A32` terracotta accent, `#94784E` ochre, `#2D5A3F` forest) with `Instrument Serif`, `Newsreader`, `Plus Jakarta Sans`, and `JetBrains Mono` typography, hairline 1px structure, and asymmetric editorial grids.
- **Alternatives Researched**: Dark-mode purple/indigo SaaS template (`indigo-500` + glassmorphism), generic Inter-only monochrome minimal UI, vibrant neon gradient startup styling.
- **Rationale & Evidence**: Web craft research (`Researcher B`) identified purple-indigo gradients, hero glow orbs, uniform 3-column Lucide icon cards, Inter monoculture, and buzzword copy as top "AI slop" markers. Editorial paper + serif/sans/mono pairing achieves 14.2:1 primary contrast and publication-grade credibility.
- **Trade-offs**: Requires disciplined restraint (zero decorative glows/cards, strict `tabular-nums` alignment, and custom SVG hairline meters instead of off-the-shelf chart libraries).

## DEC-005: Frontend Tech Stack ("Vite 6 + React 19 + TypeScript 5 + React Router v7 + Tailwind CSS v4")
- **Date**: 2026-12-06
- **Status**: Accepted
- **Decision**: Build with **Vite 6**, **React 19**, **TypeScript 5 (`strict: true`, `noUncheckedIndexedAccess: true`)**, **React Router v7** (client SPA mode), **Tailwind CSS v4 (`@tailwindcss/vite` + CSS-first `@theme`)**, subpath-imported `lucide-react`, **Vitest + React Testing Library**, and **Playwright**.
- **Alternatives Researched**: Next.js App Router (`output: 'export'`), Astro + React Islands, heavy UI/chart libraries (MUI/Chakra/Recharts).
- **Rationale & Evidence**: Static Next.js export disables Server Actions and adds unnecessary coupling when connecting an external Phase 2 Python/Node LLM+STT API; Astro islands complicate continuous shared state across Workbench -> Session -> Debrief -> Retake; Vite 6 + Tailwind v4 delivers instant HMR, clean `/api` proxy support, and small, fast bundles.
- **Trade-offs**: Pure client SPA lacks dynamic per-route server HTML out of the box; mitigated via rich `index.html` metadata and React Router v7's clean path to prerendering/SSR later.

## DEC-006: Clean Phase 2 Application Handoff Boundary (Contract + Adapter + DI Provider)
- **Date**: 2026-12-06
- **Status**: Accepted
- **Decision**: Isolate all simulation logic behind async contracts (`IGapAnalyzerService`, `IAdaptiveInterviewerService`, `IRubricEvaluatorService`, `ISessionRepository`) in `src/domains/interview/contracts/`, paired with `StudioEngineProvider`, `interviewDto.adapter.ts`, and streaming-ready session states (`idle -> analyzing -> streaming -> ready`).
- **Alternatives Researched**: Hardcoding mock JSON directly inside React components; writing throwaway prototype hooks that must be rewritten when APIs arrive.
- **Rationale & Evidence**: Ensures Phase 1 deterministic engines (real keyword/gap parsing, adaptive probe selection, heuristic STAR/evidence scoring, and persistent retake delta calculations) run cleanly in-browser today while allowing a one-line swap to REST/SSE endpoints in Phase 2.
- **Trade-offs**: Slightly more upfront TypeScript interface scaffolding in `src/domains/interview/`, paying off directly in Phase 2 maintainability.

## DEC-007: Display Typography & Contrast Upgrade (Bricolage Grotesque + WCAG AA Studio Tokens)
- **Date**: 2026-12-06
- **Status**: Accepted (Supersedes `Instrument Serif` + `#94784E` ochre from `DEC-004`)
- **Decision**: Replace `Instrument Serif` (thin 400 display with single italicized accent words) with upright `Bricolage Grotesque` (weights `600`/`700`, `-0.035em` tracking), retain `Plus Jakarta Sans` for UI/body, restrict `Newsreader` strictly to quoted interviewer prompts and transcript excerpts, and delete `--color-ochre` (`#94784E`, 3.5:1 fail) in favor of WCAG AA/AAA tokens (`--color-paper: #FAF9F6`, `--color-surface: #F2EFE9`, `--color-surface-raised: #FFFFFF`, `--color-ink: #141413`, `--color-muted: #524F4A`, `--color-subtle: #635F59`, `--color-terracotta: #A8381B`, `--color-forest: #1B5E3A`, `--color-amber: #854D0E`, `--color-crimson: #991B1B`).
- **Alternatives Researched**: Keeping `Instrument Serif` without italics; dark-mode slate/amber studio (`#0F0F10`); Inter-only monochrome.
- **Rationale & Evidence**: `@auditor` verified `#94784E` failed WCAG AA 4.5:1 on all light surfaces (`3.50:1`–`4.02:1`), while `@design-architect` identified thin 400 serif + single italicized accent word as a signature 2026 AI-slop tell. `Bricolage Grotesque` delivers high-authority startup character while keeping editorial transcript readability via `Newsreader` and `JetBrains Mono`.
- **Trade-offs**: Slightly bolder geometric header presence; mitigated by strict 1px hairline structure and generous paper margins.

## DEC-008: Flattened Hairline Ledger Architecture (Zero Cards-Inside-Cards & Zero Em-Dash Spam)
- **Date**: 2026-12-06
- **Status**: Accepted
- **Decision**: Eliminate all nested `HairlinePanel`-within-`HairlinePanel` / bordered sub-cards across `/`, `/workbench`, `/session`, `/debrief`, and `/charter`. Use `1px` `divide-y`/`divide-x` internal rules and subtle surface bands (`#FAF9F6` vs `#F2EFE9` vs `#FFFFFF`) instead, remove all `30+` em-dash (`—`) occurrences from titles, headings, copy, and generated prompts/rewrites, and replace generic SaaS comparison copy with product-native calibration tables.
- **Alternatives Researched**: Soft elevated shadow cards; bento grid tiles.
- **Rationale & Evidence**: `@auditor` and `@design-architect` flagged nested bordered boxes, repetitive equal-weight 3-column sections, and em-dash headline spam as primary "vibecoded" tells.
- **Trade-offs**: Requires crisp alignment of internal hairline rules across breakpoints.

## DEC-009: Startup Conversion Hooks (Hero Custom Resume+JD Stage, Requirement Coverage Bar & Hire Calibration)
- **Date**: 2026-12-06
- **Status**: Accepted
- **Decision**: Promote `HeroMicroSimulator` to a `7/12` above-the-fold product stage supporting both role/bar presets AND inline custom Resume + JD paste, add a live 4-step **Requirement Coverage Bar** (`Context -> Mechanics -> Trade-offs -> Quantified Result`) during adaptive probing, and map overall rubric scores to an explicit **Hire Calibration Scale** (`Strong Hire`, `Hire`, `Leaning Hire`, `Leaning No Hire`, `No Hire`) alongside natural first-person resume-anchored rewrites.
- **Alternatives Researched**: Preset-only hero preview; raw `0-100` numeric score without hiring-committee calibration.
- **Rationale & Evidence**: `@market-researcher` teardown of Hello Interview, Interviewing.io, ClearRound, Expert Hire, Huru, Linear, Stripe, and Vercel showed hero-first live input + committee verdict calibration + step coverage bars are top conversion and trust drivers.
- **Trade-offs**: Adds compact preset/custom tab toggling inside the Hero stage; kept clean via `divide-y` internal framing.

## DEC-010: Full-Platform Modular Domain Separation (`resume`, `studio`, `analytics`)
- **Date**: 2026-12-06
- **Status**: Accepted
- **Decision**: Extend the existing `src/domains/interview/` kernel with three cleanly separated domain packages (`src/domains/resume/`, `src/domains/studio/`, `src/domains/analytics/`) and dedicated routes (`/tracker`, `/privacy`, `/roadmap`, `/placement`) alongside `/workbench`, `/session`, `/debrief`, and `/charter`.
- **Alternatives Researched**: Merging all features into existing `interview/` files; introducing Redux/Zustand global stores.
- **Rationale & Evidence**: Preserves 100% of verified Phase 1 engine tests while enforcing disjoint file ownership across 3 concurrent Swarm workers (`@core-builder`, `@interview-builder`, `@analytics-builder`) using `localStorage` repositories + custom event sync (`SESSION_UPDATED_EVENT`).
- **Trade-offs**: Lightweight `STORAGE_KEYS` contract alignment required at Milestone 2.0 before worker fan-out.

## DEC-011: Indian Placement Calibration, Multilingual Support & Low-Bandwidth Fallback
- **Date**: 2026-12-06
- **Status**: Accepted
- **Decision**: Support Indian campus Service (`TCS/Infosys/Wipro/Accenture`) vs Product (`Flipkart/Razorpay/Zoho/CRED/Swiggy`) bars with CGPA/branch/project-ownership checks; parameterize `en-IN`, `hi-IN`, `hinglish`, `ta-IN`, `te-IN`, `mr-IN`, `bn-IN`, `kn-IN` with separate `bilingual-coaching` vs `strict-english` evaluation; and auto-detect `navigator.connection` (`saveData` / `2g` / `3g`) alongside a manual Data-Saver toggle that disables camera/avatar loops.
- **Alternatives Researched**: Single English-only prompt bank; mandatory WebRTC camera streaming.
- **Rationale & Evidence**: `@researcher` teardown showed Indian campus candidates frequently switch between code-switched Hinglish/regional practice and tight 2G/3G hostel networks where heavy video loops break sessions.
- **Trade-offs**: Browser Web Speech API lacks a native Hinglish BCP-47 tag, so `hinglish` maps STT to `en-IN`/`hi-IN` while scoring Romanized Hindi + English technical nouns fairly.

## DEC-012: Isolated Blob Web Worker Coding Sandbox & Lightweight SVG Whiteboard
- **Date**: 2026-12-06
- **Status**: Accepted
- **Decision**: Run candidate JavaScript in an isolated `Blob` Web Worker with a `1500ms` `worker.terminate()` infinite-loop guard (plus safe test-harness fallback in headless unit test environments), and build the System-Design Whiteboard using pure React + SVG + pointer events on a `16px` grid with keyboard-accessible fallback and JSON graph export.
- **Alternatives Researched**: Main-thread `eval` / `new Function`; embedding Monaco Editor + Excalidraw/ReactFlow (~1.5 MB+ bundle bloat).
- **Rationale & Evidence**: Preserves fast page loads for low-bandwidth Indian students while preventing infinite loops or main-thread DOM/storage access during live coding.
- **Trade-offs**: In-browser execution supports JavaScript directly (with TypeScript/pseudo-code trace templates and complexity checklist).

## DEC-013: Single-Turn Micro-Retake Scoring Parity & Hydration Race Guards
- **Date**: 2026-12-06
- **Status**: Accepted
- **Decision**: Add `isMicroRetake?: boolean` to `IRubricEvaluatorService.evaluateAnswer` so single-turn 90-second Attempt 2 responses containing >=2 quantitative metrics, first-person ownership, and trade-offs receive parity with multi-turn follow-up depth (`+6` STAR, `+8` metric density), prevent `[Unverified Claim]` false positives on Context sentences when neighboring Action sentences establish `"I"` ownership, and guard `useStudioWorkspace` / `useStudioSession` initial hydration against async overwrites (`hasUserMutatedRef` & `syncedSessionId`).
- **Alternatives Researched**: Requiring a second adaptive follow-up turn during 90-second micro-retakes; removing follow-up bonus on Attempt 1.
- **Rationale & Evidence**: Phase 3 `@verifier` caught Attempt 2 scoring lower (`85` vs `87`) solely due to lacking a follow-up turn, plus an async hydration race when deep-linking from `/tracker` to `/workbench` or opening `/session` with `technical` format.
- **Trade-offs**: None; preserves 90-second single-turn retake speed while keeping scoring fair.

## DEC-014: Huru.ai UX Flow Upgrades & Click-Only Backend Health Probe
- **Date**: 2026-12-06
- **Status**: Accepted
- **Decision**: Adopt Huru.ai-inspired low-friction UX across `/`, `/workbench`, `/session`, and `/debrief` (`/session?autostart=1` direct round start, Workbench top Quick-Launch Bar, collapsed 1-line `SessionSetupBar` and `TelemetryStrip` defaults, and 3-row Per-Answer Diagnostic Ledger `What Worked / One Thing to Fix / Stronger Answer Rewrite` + `Instant Redo (90s)` with voice dictation), paired with click-only `/api/health` probing in `BackendStatusBadge` and `/api/` exclusion in `vercel.json`.
- **Alternatives Researched**: Auto-probing `/api/health` on every page mount; leaving setup drawers expanded above the fold on mobile.
- **Rationale & Evidence**: Auto-probing `/api/health` on static/preview hosts triggers browser 404/500 console errors; gating the probe behind an explicit button preserves zero-console-error compliance while surfacing real backend status (`Local Browser Engine · Phase 1` vs `Live API`).
- **Trade-offs**: None; improves mobile scroll height and gives immediate clarity on Phase 1 local persistence vs Phase 2 API wiring.
