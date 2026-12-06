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
