# Master Decision Log (`DECISIONS.md`)

> Every major architectural, product, stack, visual design, and scope decision is recorded here with researched alternatives, rationale, and trade-offs.

## Format
- **ID & Title**
- **Date**
- **Status**: Proposed | Accepted | Superseded
- **Decision**
- **Alternatives Researched**
- **Rationale & Evidence**
- **Trade-offs**

---

## DEC-001: Governance & Memory Tracking Structure
- **Date**: 2026-12-06
- **Status**: Accepted
- **Decision**: Use `GEMINI.md` at the repository root for permanent rules, paired with `docs/memory/` containing `DECISIONS.md`, `RESEARCH_AND_ARCH.md`, and `STATE.md`.
- **Alternatives Researched**: Single root `NOTES.md`, `.gemini/` local-only notes, or `decisions/` ADR-per-file directory.
- **Rationale & Evidence**: Placing `docs/memory/` inside the tracked Git repository ensures every session, agent, and collaborator shares persistent context immediately without scattering dozens of tiny ADR files prematurely.
- **Trade-offs**: Files must be updated atomically at each milestone to avoid drift; mitigated by enforcing updates in `GEMINI.md`.

*(Subsequent technology, website type, visual design system, and architecture decisions will be logged here after Phase 1 live web research.)*
