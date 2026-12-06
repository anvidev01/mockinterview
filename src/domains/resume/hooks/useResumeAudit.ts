import { useCallback, useEffect, useMemo } from 'react';
import { STORAGE_KEYS } from '@/domains/interview/contracts/interview-service.contract';
import type { CandidateProfile } from '@/domains/interview/types/interview.types';
import {
  checkClaimCredibility,
  type ClaimCredibilityReport,
} from '@/domains/resume/engine/claimCredibilityChecker';
import {
  scoreCompatibility,
  type CompatibilityReport,
} from '@/domains/resume/engine/compatibilityScorer';
import {
  applySuggestionToResumeText,
  generateResumeImprovements,
  type ResumeImprovementPlan,
} from '@/domains/resume/engine/resumeImprover';
import {
  parseResumeProfile,
  type ParsedResumeProfile,
} from '@/domains/resume/engine/resumeParser';

export interface UseResumeAuditResult {
  parsedResume: ParsedResumeProfile;
  compatibility: CompatibilityReport;
  credibility: ClaimCredibilityReport;
  improvementPlan: ResumeImprovementPlan;
  applyBulletSuggestion: (suggestionId: string) => void;
  insertMissingKeyword: (keyword: string, contextHint: string) => void;
}

export function useResumeAudit(
  profile: CandidateProfile,
  onUpdateProfile?: (patch: Partial<CandidateProfile>) => void
): UseResumeAuditResult {
  const parsedResume = useMemo(
    () => parseResumeProfile(profile.resumeText, profile),
    [profile]
  );

  const compatibility = useMemo(
    () => scoreCompatibility(profile, parsedResume),
    [profile, parsedResume]
  );

  const credibility = useMemo(
    () => checkClaimCredibility(profile, parsedResume),
    [profile, parsedResume]
  );

  const improvementPlan = useMemo(
    () => generateResumeImprovements(profile, compatibility),
    [profile, compatibility]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const snapshot = {
        roleTitle: profile.roleTitle,
        targetCompany: profile.targetCompany ?? null,
        compatibilityScore: compatibility.overallCompatibilityScore,
        credibilityScore: credibility.credibilityScore,
        branch: parsedResume.branch,
        cgpaBand: parsedResume.effectiveCgpaBand,
        activeBacklogs: parsedResume.activeBacklogs,
        flagCount: credibility.flags.length,
        updatedAt: new Date().toISOString(),
      };
      window.localStorage.setItem(STORAGE_KEYS.resumeAudit, JSON.stringify(snapshot));
    } catch {
      // Ignore storage quota failures.
    }
  }, [
    profile.roleTitle,
    profile.targetCompany,
    compatibility.overallCompatibilityScore,
    credibility.credibilityScore,
    credibility.flags.length,
    parsedResume.branch,
    parsedResume.effectiveCgpaBand,
    parsedResume.activeBacklogs,
  ]);

  const applyBulletSuggestion = useCallback(
    (suggestionId: string) => {
      if (!onUpdateProfile) return;
      const target = improvementPlan.suggestions.find((s) => s.id === suggestionId);
      if (!target) return;
      const updatedText = applySuggestionToResumeText(
        profile.resumeText,
        target.originalBullet,
        target.improvedBullet
      );
      onUpdateProfile({
        resumeText: updatedText,
        presetId: null,
      });
    },
    [improvementPlan.suggestions, onUpdateProfile, profile.resumeText]
  );

  const insertMissingKeyword = useCallback(
    (keyword: string, contextHint: string) => {
      if (!onUpdateProfile) return;
      if (profile.resumeText.toLowerCase().includes(keyword.toLowerCase())) {
        return;
      }
      const trimmed = profile.resumeText.trimEnd();
      const bullet = `- Applied ${keyword}: ${contextHint.replace(/\.$/, '')}.`;
      const updatedText = trimmed ? `${trimmed}\n${bullet}` : bullet;
      onUpdateProfile({
        resumeText: updatedText,
        presetId: null,
      });
    },
    [onUpdateProfile, profile.resumeText]
  );

  return {
    parsedResume,
    compatibility,
    credibility,
    improvementPlan,
    applyBulletSuggestion,
    insertMissingKeyword,
  };
}
