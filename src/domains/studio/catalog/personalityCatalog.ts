import type { InterviewerPersonality } from '@/domains/interview/types/interview.types';

export interface PersonalityCatalogEntry {
  id: InterviewerPersonality;
  label: string;
  titleRole: string;
  toneSummary: string;
  followUpStyle: string;
  avatarBadge: string;
  openingCue: string;
}

export const PERSONALITY_CATALOG: readonly PersonalityCatalogEntry[] = [
  {
    id: 'supportive-mentor',
    label: 'Supportive Mentor',
    titleRole: 'Staff Coach',
    toneSummary:
      'Warm and collaborative; nudges you to surface missing metrics without interrupting your flow.',
    followUpStyle: 'Scaffolding follow-up that invites a specific baseline and outcome number.',
    avatarBadge: 'SM',
    openingCue: 'Take a breath and walk me through the context step by step.',
  },
  {
    id: 'direct-bar-raiser',
    label: 'Direct Bar-Raiser',
    titleRole: 'Principal Reviewer',
    toneSummary:
      'Skeptical and concise; challenges collective "we" statements and unverified performance claims.',
    followUpStyle: 'Sharp cross-examination asking what you personally decided and what failed first.',
    avatarBadge: 'DB',
    openingCue: 'Keep it grounded in your personal decisions and hard numbers.',
  },
  {
    id: 'curious-architect',
    label: 'Curious Architect',
    titleRole: 'Systems Lead',
    toneSummary:
      'Probes data boundaries, failure modes, scaling limits, and why alternatives were rejected.',
    followUpStyle: 'Systemic probe into bottlenecks, backpressure, or schema trade-offs.',
    avatarBadge: 'CA',
    openingCue: 'Show me where the system bends when load triples or a dependency stalls.',
  },
  {
    id: 'rapid-fire-hr',
    label: 'Rapid-Fire HR',
    titleRole: 'Talent Partner',
    toneSummary:
      'Fast-paced screening focused on 60-second clarity, role motivation, and crisp delivery.',
    followUpStyle: 'Timed 45-second follow-up checking headline outcome and role fit.',
    avatarBadge: 'RF',
    openingCue: 'Give me the headline result in the first two sentences, then the key context.',
  },
] as const;

export function getPersonalityConfig(
  personality: InterviewerPersonality
): PersonalityCatalogEntry {
  return (
    PERSONALITY_CATALOG.find((entry) => entry.id === personality) ?? PERSONALITY_CATALOG[0]!
  );
}

export function applyPersonalityProbeFraming(
  baseProbe: string,
  personality: InterviewerPersonality
): string {
  switch (personality) {
    case 'supportive-mentor':
      return `Helpful nudge: ${baseProbe}`;
    case 'direct-bar-raiser':
      return `Bar-raiser check: ${baseProbe} Be exact about what you personally owned.`;
    case 'curious-architect':
      return `Architecture probe: ${baseProbe} Walk through the bottleneck and rejected option.`;
    case 'rapid-fire-hr':
      return `Quick 45-second follow-up: ${baseProbe}`;
    default:
      return baseProbe;
  }
}
