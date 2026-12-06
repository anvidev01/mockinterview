# Research & Architecture Ledger (`RESEARCH_AND_ARCH.md`)

> Living ledger of live web research findings, competitor teardowns, Anti-AI-Slop design rules, selected website architecture, folder structure, and handoff notes for the full application build phase.

---

## 1. Competitor & Market Teardown (Phase 1 — Researcher A)

Live market research across 10 platforms (**Final Round AI**, **Huru**, **Yoodli**, **Pramp / Exponent (Aced)**, **Interviewing.io**, **Big Interview**, **Google Interview Warmup (Retired)**, **Mocklingo**, **Interviews by AI**, and **Prepper.ai**) surfaced the following market dynamics and differentiation opportunities:

### Key Competitor Patterns & Weaknesses
- **Final Round AI**: Strong live-prompt demos and Resume+JD sync, but suffers mixed reputation (~3.5/5 Trustpilot) due to aggressive panic-driven marketing, auto-renew/no-refund billing complaints, live-copilot freezes, and ethical backlash around live-call cheating.
- **Huru**: Clear 0–100 scoring across 5 criteria (Relevance, STAR Structure, Specificity, Impact & Ownership, Articulation) and "stronger version" rewrites, plus low-friction first-score tryouts; hindered by Chrome extension/LinkedIn sync bugs and rigid billing policies.
- **Yoodli**: Best-in-class speech/delivery mechanics (pacing, filler words, eye contact) and custom rubrics, but pivoted heavily toward B2B sales enablement, leaving technical/resume cross-examination thin and raising video-retention privacy questions.
- **Exponent / Aced & Interviewing.io**: Strong domain credibility (PM/SWE/DS) and realistic technical calibration, though Exponent lacks deep ad-hoc Resume-vs-JD discrepancy diagnostics and Interviewing.io's human mocks ($179–$225+) are cost-prohibitive for frequent drills.
- **Google Interview Warmup (Retired)**: Proved the power of zero-login, browser-native instant tryouts and non-judgmental transcript highlights, though it lacked Resume+JD personalization, adaptive follow-ups, and rubric scoring.
- **Mocklingo & Interviews by AI**: Connect Resume + JD context to follow-ups and STAR evaluation (calling out missed resume experiences), but often hit drop-off from manual re-entry per session, STT/accent variance concerns, or immediate paywall walls.
- **Prepper.ai**: Demonstrates recruiter-side semantic Resume-to-JD discrepancy mapping and standardized competency matrices, though locked behind B2B/sales demos.

### Differentiation Opportunities & Trust Signals
1. **Zero-Login Hero Micro-Simulation**: Replace static hype banners and mockups with an immediate 10–30 second browser-native interactive probe (Sample Resume+JD -> gap question -> adaptive follow-up -> cited rubric breakdown).
2. **Pre-Interview Gap & Probe Map**: Visibly map Matched Evidence, Missing JD Requirements, and Under-Leveraged Resume Bullets before starting, and flag during debrief when a candidate forgot to cite a strong resume metric.
3. **Transparent, Cited Rubric Grading**: Pair 5-axis competency scores with inline transcript annotations (`[Unverified Claim]`, `[Missing Result Metric]`, `[Forgot Resume Metric]`, `[Strong Ownership]`) and concrete resume-grounded rewrites—never opaque black-box numbers.
4. **90-Second Micro-Retake Loop & Delta View**: Let candidates click any flagged gap or low rubric axis to run a focused 90-second single-question redo with one coaching constraint, persisting an Attempt 1 vs. Attempt 2 delta badge.
5. **Ethical & Privacy Clarity**: Explicitly reject live-call cheating copilots, hidden auto-renew traps, and opaque recording retention; disclose Phase 1 local simulation mode vs. Phase 2 opt-in persistence clearly.

---

## 2. Anti-AI-Slop Rules & Authentic Web Craft (Phase 1 — Researcher B)

### Banned "AI Slop" Patterns
1. **Purple/Indigo & Dark-Neon Monoculture**: No violet/indigo gradients, Tailwind `indigo-500` CTAs, or radial glowing orbs behind centered headlines.
2. **Gradient-Clipped Hero Headlines**: Never use `bg-clip-text text-transparent bg-gradient-to-r`.
3. **Uniform Bento / 3-Column Icon Cards**: Ban cookie-cutter rows of equal-padding boxes with circular Lucide icon badges, bold titles, and 2-line blurbs.
4. **Inter / Roboto Monoculture**: Ban single-font sans layouts with zero typographic contrast.
5. **Glassmorphism Overload**: No stacked `backdrop-blur` translucent cards over busy dark backgrounds.
6. **Robotic SaaS Buzzwords**: Strictly ban *"supercharge"*, *"unleash"*, *"revolutionize"*, *"elevate"*, *"empower"*, *"seamless"*, *"next-gen"*, *"in today's fast-paced..."*, fake testimonials, vanity counters, and feature-heading emojis.

### Authentic Editorial Craft & Design System
- **Palette — Warm Editorial Paper & Charcoal Ink** (WCAG AA/AAA verified):
  - `--color-bg-paper`: `#F9F6F0` (Primary canvas, uncoated archival matte feel)
  - `--color-surface`: `#F0EBE1` (Alabaster Tint secondary panels & input surfaces)
  - `--color-surface-raised`: `#FDFBF7` (Crisp paper card / composer sheet)
  - `--color-border-hairline`: `#DED7CA` (1px hairline structural rules)
  - `--color-text-main`: `#22201E` (Deep Charcoal ink, 14.2:1 contrast on `#F9F6F0`)
  - `--color-text-muted`: `#66615C` (Soft Graphite metadata & captions, 5.1:1 contrast on `#F9F6F0`)
  - `--color-accent-primary`: `#A84A32` (Terracotta Ink primary interactive CTA, 4.6:1 contrast on `#F9F6F0`)
  - `--color-accent-secondary`: `#94784E` (Muted Ochre badges & category markers, 4.7:1 contrast on `#F9F6F0`)
  - `--color-success`: `#2D5A3F` (Forest Green, 7.2:1)
  - `--color-error`: `#9E2A2B` (Muted Crimson, 5.3:1)
  - `--color-warning`: `#8C5E14` (Dark Amber, 4.8:1)
- **Typography Pairing**:
  - **Display (`--font-display`)**: `Instrument Serif` (weight 400, `-0.01em` tracking, restrained Italic for single-phrase emphasis)
  - **Editorial / Long-form Analysis (`--font-editorial`)**: `Newsreader` (optical-sized serif, weight 400–500 for rubrics, debrief notes, and charter prose)
  - **UI & Body (`--font-sans`)**: `Plus Jakarta Sans` (clear UI geometry, controls, body text)
  - **Instrumentation (`--font-mono`)**: `JetBrains Mono` (`tabular-nums` for scores, timers, keyword diffs, status tags, keyboard shortcuts)
- **Layout & Motion Craft**:
  - Asymmetric editorial splits (`7/5` or `8/4`), hairline dividers, and tonal surface shifts (`#F9F6F0` vs `#F0EBE1`) instead of drop-shadow bloat.
  - Delete-test discipline: remove any border, badge, or icon that adds zero signal.
  - Frequency-calibrated motion: zero entrance delay on frequent list/tab/keyboard actions; crisp state transitions respecting `prefers-reduced-motion`.
  - Action-named buttons (`"Run gap analysis"`, `"Start 3-question drill"`, `"Re-drill weak spot (90s)"`) and terse, candid peer copy.

---

## 3. Website Type, Tech Stack & Folder Architecture (Phase 1 — Researcher C)

### Brand & Website Type Decision
- **Product Identity**: **Mocklingo** — *Editorial Interview Rehearsal & Gap Studio*
- **Tagline**: *Rehearse the exact follow-ups your resume and target job description invite—with cited rubric feedback and 90-second retakes.*
- **Website Type**: **Hybrid Editorial Flagship & Multi-Route Interactive Simulation Studio**
  - `/` — Editorial Flagship + Above-the-Fold 30-Second Hero Micro-Simulation + Gap-to-Probe Anatomy + Cited Rubric Explorer + Micro-Retake Delta Preview + Plain-English Practice Transparency
  - `/workbench` — Resume + Target JD Gap & Probe Studio (presets or custom text/file-text intake, round/seniority config, computed Gap & Probe Matrix + tailored 3-question Roadmap)
  - `/session` — Adaptive Mock Interview Simulator (distraction-free rehearsal room, tabular timer, keyboard/voice dictation, live adaptive follow-up branching)
  - `/debrief` — Cited Rubric Debrief & 90-Second Micro-Retake Loop (5-axis rubric, bidirectional transcript citations, resume-grounded stronger rewrites, Attempt 1 vs. Attempt 2 delta)
  - `/charter` — Rubric Calibration, Ethical Positioning & Privacy Charter

### Tech Stack
- **Framework**: Vite 6 + React 19 + React Router v7 (declarative client SPA mode)
- **Language**: TypeScript 5.x (`strict: true`, `noUncheckedIndexedAccess: true`)
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`, CSS-first `@theme` in `src/app/styles/tokens.css`) + `clsx` & `tailwind-merge`
- **Icons & Visuals**: Subpath-imported `lucide-react` icons (functional controls only) + bespoke accessible inline SVG hairline meters/charts + `JetBrains Mono` tabular numerals
- **Verification**: Vitest + React Testing Library (`happy-dom`) + Playwright E2E + ESLint 9 flat config + `tsc --noEmit`

### Folder Structure
```text
index.html
vite.config.ts
tsconfig.json
eslint.config.js
package.json
src/
  main.tsx
  app/
    App.tsx
    router.tsx
    StudioEngineProvider.tsx
    styles/
      tokens.css
  shared/
    ui/
      cn.ts
      Button.tsx
      HairlinePanel.tsx
      ScoreBadge.tsx
      TranscriptTag.tsx
      TabularTimer.tsx
    layout/
      SiteHeader.tsx
      SiteFooter.tsx
      PageShell.tsx
  domains/
    interview/
      types/
        interview.types.ts
      contracts/
        interview-service.contract.ts
      engine/
        gapAnalyzer.ts
        adaptiveFollowUp.ts
        rubricScorer.ts
        retakeDelta.ts
      repositories/
        presets.ts
        localSessionRepository.ts
      adapters/
        interviewDto.adapter.ts
      hooks/
        useStudioWorkspace.ts
        useInterviewSession.ts
        useMicroRetake.ts
        useSpeechDictation.ts
  features/
    hero-preview/
      HeroMicroSimulator.tsx
    workbench/
      IntakeForm.tsx
      GapProbeMatrix.tsx
      QuestionRoadmap.tsx
    session/
      RehearsalStage.tsx
      AdaptiveFollowUpCard.tsx
      ResponseComposer.tsx
    debrief/
      RubricScorecard.tsx
      CitedTranscriptViewer.tsx
      MicroRetakePanel.tsx
  pages/
    HomePage.tsx
    WorkbenchPage.tsx
    SessionPage.tsx
    DebriefPage.tsx
    CharterPage.tsx
tests/
  unit/
  e2e/
```

---

## 4. Future Full-Application Build Handoff Boundary (Phase 2+)

1. **Contract-Driven Dependency Injection (`src/domains/interview/contracts/interview-service.contract.ts`)**: All hooks and feature components consume async service interfaces (`IGapAnalyzerService`, `IAdaptiveInterviewerService`, `IRubricEvaluatorService`, `ISessionRepository`) injected via `StudioEngineProvider`, never `localStorage` or deterministic engines directly.
2. **Repository & Transport Swap**: Phase 1 registers `LocalSessionRepository` + deterministic engines. Phase 2 swaps in `HttpSessionRepository` + SSE streaming clients (`VITE_USE_MOCK_ENGINE=false`) via `vite.config.ts` `/api` proxy without rewriting UI components.
3. **DTO Adapter Isolation (`src/domains/interview/adapters/interviewDto.adapter.ts`)**: Normalizes snake_case REST/SSE payloads (`gap_detected`, `follow_up_chunk`, `rubric_evaluated`) into canonical TypeScript domain types.
4. **Streaming-Ready State Machine**: `useInterviewSession` models `idle -> analyzing -> streaming -> ready`, allowing token-by-token LLM responses via `ReadableStream`/SSE to drop straight into `AdaptiveFollowUpCard`.
5. **Document & Speech Ports**: Pasted text / `.txt`/`.md` local upload and optional browser `SpeechRecognition` sit behind `useSpeechDictation` and document intake helpers, ready for server-side PDF/DOCX extraction (`/api/v1/documents/parse`) and Whisper/Deepgram STT.
6. **Zero-Login Tryout + Opt-In Sync**: Anonymous browser sessions persist locally first; Phase 2 layers user accounts and cloud Postgres persistence without blocking initial interactive proof.

---

## 5. Second-Pass Forensic Audit, Startup Extraction & Anti-Slop Rebuild Spec

### A. Forensic Removal Checklist (`@auditor`)
1. **Em-Dash Spam (`30+` hits)**: Remove `—` from `index.html`, `HomePage`, `WorkbenchPage`, `CharterPage`, `SiteFooter`, `HeroMicroSimulator`, `GapProbeMatrix`, `ResponseComposer`, `CitedTranscriptViewer`, `MicroRetakePanel`, `gapAnalyzer.ts`, `adaptiveFollowUp.ts`, `rubricScorer.ts`, and `presets.ts`.
2. **Thin Serif + Italic Accent Word**: Remove `Instrument Serif` 400-weight display + `<span className="italic text-terracotta">` on `HomePage.tsx` and `WorkbenchPage.tsx`.
3. **Cards-Inside-Cards & Equal-Weight Grids**: Flatten all nested `HairlinePanel` / `rounded-sm border` sub-boxes across every route using `divide-y`/`divide-x` rules; replace repetitive `Anatomy 01/02/03` cadence and generic SaaS comparison copy (`TRANSPARENCY_ROWS`) + `"Interactive Studio"` navbar badge + developer meta-jargon in `SiteFooter`.
4. **WCAG AA Contrast Fixes**: Delete `--color-ochre` (`#94784E`, `3.50:1` fail) and low-opacity `text-muted/60` / `opacity-75` styles.
5. **Engine & Hero Polish**: Fix `gapAnalyzer.ts:buildThemeLabel` awkward truncations, replace `rubricScorer.ts:buildStrongerRewrite` robotic `"Context: ... Personal Action & Anchor: ..."` template with natural first-person prose, and add inline Custom Resume + JD mode in `HeroMicroSimulator`.

### B. Startup Benchmarks & Elevated Features (`@market-researcher`)
- **Mock-Interview Benchmarks**: *Hello Interview*, *Interviewing.io*, *Final Round AI*, *Yoodli*, *Expert Hire*, *ClearRound*, *Huru*.
- **Software Craft Benchmarks**: *Linear*, *Stripe*, *Vercel*, *Raycast*, *Cron / Notion*.
- **Elevated Mechanics**:
  1. **Hero-First Custom Resume + JD Gap & Skill-Delta Matcher** (`7/12` above-the-fold product stage supporting both role/seniority presets and direct Resume+JD paste).
  2. **Requirement Coverage Bar** (`Context`, `Mechanics`, `Trade-offs`, `Quantified Result`) updated live during Hero probe and `/session`.
  3. **Hire Calibration Scale** (`Strong Hire` / `Hire` / `Leaning Hire` / `Leaning No Hire` / `No Hire`) integrated into `ScoreBadge`, Hero preview, and `/debrief`.

### C. Upgraded Token & Layout Spec (`@design-architect`)
- **Palette**: `#FAF9F6` (`paper`), `#F2EFE9` (`surface`), `#FFFFFF` (`surface-raised`), `#DED9CE` (`hairline`), `#C2BBB0` (`hairline-strong`), `#141413` (`ink`, 17.5:1), `#524F4A` (`muted`, 7.74:1), `#635F59` (`subtle`, 6.02:1), `#A8381B` (`terracotta` sole accent, 6.14:1, `-hover: #8C2D14`, `-soft: #F9ECE8`), semantic rubric-only `--color-forest: #1B5E3A`, `--color-amber: #854D0E`, `--color-crimson: #991B1B`.
- **Typography**: `Bricolage Grotesque` (600/700 display, `-0.035em` H1), `Plus Jakarta Sans` (UI/body), `Newsreader` (strictly interviewer prompt quotes & transcript excerpts), `JetBrains Mono` (`tabular-nums`).
- **5-Band Asymmetric `/` Rhythm**: Product-first `5/7` Hero -> Full-bleed 4-col `divide-x` Architecture Rail -> `5/7` Gap-to-Probe Split Spec -> `7/5` Cited Transcript & Retake Delta Matrix -> Clean 3-col Calibration Spec Table & Launch Strip.

---

## 6. Full-Platform Expansion Architecture (Indian Placement, Studio & Analytics)

### A. Domain & Route Architecture (`@architect`)
- **Shared Kernel (`src/domains/interview/`)**: Preserves existing Phase 1 engine & DI contracts; adds extended platform unions (`InterviewFormatId` across all 12 formats, `InterviewerPersonality`, `DifficultyLevel`, `SessionDeliveryMode`, `PracticeLocale`, `ExtendedRubricAxisId`, `ApplicationStage`), `STORAGE_KEYS`, and `listSessionHistory` / `appendSessionHistory` / `clearAllStudioStorage`.
- **Career & Resume Domain (`src/domains/resume/` -> `/workbench`, `/tracker`, `/privacy`)**:
  - `resumeParser.ts`, `compatibilityScorer.ts`, `claimCredibilityChecker.ts` (flags toy CRUD/clone titles, missing metrics, CGPA/branch-switch probes), `resumeImprover.ts` (bullet upgrades + ATS keyword fills), `applicationTrackerRepository.ts`, `privacyVaultRepository.ts`.
- **Interview Studio Domain (`src/domains/studio/` -> `/session`)**:
  - `formatCatalog.ts` (12 formats: `hr`, `behavioral`, `technical`, `managerial`, `coding`, `dsa`, `system-design`, `company-specific`, `internship`, `campus-placement`, `experienced`, `general`), `personalityCatalog.ts` (4 personalities), `localeCatalog.ts` (`en-IN`, `hi-IN`, `hinglish`, `ta-IN`, `te-IN`, `mr-IN`, `bn-IN`, `kn-IN`), `difficultyEngine.ts`, `bandwidthDetector.ts` (`navigator.connection` + Data-Saver toggle), `codingSandboxRunner.ts` (isolated Blob Web Worker + 1500ms timeout), `telemetryAnalyzer.ts` (WPM, fillers, pauses, opt-in camera luminance/framing).
- **Analytics & Placement Domain (`src/domains/analytics/` -> `/debrief`, `/roadmap`, `/placement`)**:
  - `extendedReportScorer.ts` (Technical Correctness, Depth, JD Relevance, Problem-Solving, Communication, Structure, strengths/weaknesses/missed concepts, improved answers, actionable steps), `roadmapEngine.ts` (recurring gap tracker + phased practice roadmap), `readinessGamifier.ts` (readiness XP, streaks, earned milestones), `reportExporter.ts` (Markdown/JSON + print-ready PDF + RFC-4180 formula-safe CSV), `placementRepository.ts` (branch/tier readiness, offer funnel, batch gaps).

### B. Worker Ownership Boundary (Phase 2)
- **Coordinator**: `src/domains/interview/**`, `src/app/**`, `src/shared/**`, `HomePage.tsx`, `CharterPage.tsx`, `HeroMicroSimulator.tsx`.
- **`@core-builder`**: `src/domains/resume/**`, `src/features/workbench/**`, `src/features/tracker/**`, `src/features/privacy/**`, `WorkbenchPage.tsx`, `TrackerPage.tsx`, `PrivacyPage.tsx`, `tests/unit/resumeDomain.test.ts`.
- **`@interview-builder`**: `src/domains/studio/**`, `src/features/session/**`, `SessionPage.tsx`, `tests/unit/studioDomain.test.ts`.
- **`@analytics-builder`**: `src/domains/analytics/**`, `src/features/debrief/**`, `src/features/roadmap/**`, `src/features/placement/**`, `DebriefPage.tsx`, `RoadmapPage.tsx`, `PlacementPage.tsx`, `tests/unit/analyticsDomain.test.ts`.
