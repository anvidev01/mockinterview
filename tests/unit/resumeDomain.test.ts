import { act, renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StudioEngineProvider } from '@/app/StudioEngineProvider';
import { STORAGE_KEYS } from '@/domains/interview/contracts/interview-service.contract';
import type { CandidateProfile } from '@/domains/interview/types/interview.types';
import { checkClaimCredibility } from '@/domains/resume/engine/claimCredibilityChecker';
import { scoreCompatibility } from '@/domains/resume/engine/compatibilityScorer';
import {
  applySuggestionToResumeText,
  generateResumeImprovements,
} from '@/domains/resume/engine/resumeImprover';
import {
  extractBranch,
  extractCgpaInfo,
  parseResumeProfile,
} from '@/domains/resume/engine/resumeParser';
import { useJobTracker } from '@/domains/resume/hooks/useJobTracker';
import { usePrivacyVault } from '@/domains/resume/hooks/usePrivacyVault';
import { useResumeAudit } from '@/domains/resume/hooks/useResumeAudit';
import {
  applicationTrackerRepository,
  JOB_TRACKER_STORAGE_KEY,
} from '@/domains/resume/repositories/applicationTrackerRepository';
import {
  PRIVACY_PREFS_STORAGE_KEY,
  privacyVaultRepository,
} from '@/domains/resume/repositories/privacyVaultRepository';

function wrapper({ children }: { children: ReactNode }) {
  return createElement(StudioEngineProvider, null, children);
}

describe('resumeParser', () => {
  it('extracts CGPA, percentage, engineering branch, internships, projects, certifications, and stack tokens', () => {
    const resumeText = [
      'B.Tech CSE (Batch 2026) | 8.4 CGPA | 0 Active Backlogs',
      '- SDE Intern (8 weeks) at PayStack: Built Node.js and Redis rate limiter handling 1,200 req/s with PostgreSQL backing.',
      '- Capstone Project: Distributed Exam Portal using Java, Spring Boot, and Docker with 99.9% uptime.',
      '- Certifications: AWS Certified Cloud Practitioner, NPTEL DBMS, Smart India Hackathon Finalist.',
    ].join('\n');

    const parsed = parseResumeProfile(resumeText);

    expect(parsed.cgpa?.normalizedTenScale).toBe(8.4);
    expect(parsed.cgpa?.band).toBe('7.5-8.5');
    expect(parsed.branch).toBe('CSE');
    expect(parsed.activeBacklogs).toBe(false);
    expect(parsed.graduationYear).toBe('2026');
    expect(parsed.internships).toHaveLength(1);
    expect(parsed.internships[0]?.hasMetrics).toBe(true);
    expect(parsed.academicProjects.length).toBeGreaterThanOrEqual(1);
    expect(parsed.certifications.length).toBeGreaterThanOrEqual(2);
    expect(parsed.techStackTokens).toEqual(
      expect.arrayContaining(['Java', 'Spring Boot', 'Node.js', 'Redis', 'PostgreSQL', 'Docker', 'AWS', 'DBMS'])
    );
  });

  it('converts academic percentage to normalized 10-scale band and detects non-CS branches', () => {
    const pct = extractCgpaInfo('B.Tech ECE Aggregate: 84% with 1 active backlog');
    expect(pct?.isPercentage).toBe(true);
    expect(pct?.band).toBe('8.5+');
    expect(extractBranch('B.Tech Mechanical Engineering')).toBe('MECH');
    expect(extractBranch('Electronics and Communication Engineering')).toBe('ECE');
  });
});

describe('compatibilityScorer', () => {
  it('computes compatibility score, service vs product readiness, and backlog/CGPA eligibility cues', () => {
    const profile: CandidateProfile = {
      presetId: null,
      roleTitle: 'SDE-1 Backend (Payments)',
      seniority: 'early-career',
      roundType: 'technical',
      branch: 'ECE',
      cgpaBand: '<6.5',
      activeBacklogs: true,
      resumeText: [
        'B.Tech ECE | 6.2 CGPA | 1 Active Backlog',
        '- Built an inventory REST API in Python and SQL for 200 hostel students.',
        '- Practiced OOP and DBMS normalization.',
      ].join('\n'),
      jobDescriptionText: [
        'Role: SDE-1 Backend',
        '- Strong DSA, PostgreSQL indexing, Redis caching, and concurrency control.',
        '- Build resilient REST APIs in Java or Python with automated testing.',
      ].join('\n'),
    };

    const report = scoreCompatibility(profile);
    expect(report.overallCompatibilityScore).toBeGreaterThanOrEqual(0);
    expect(report.overallCompatibilityScore).toBeLessThanOrEqual(100);
    expect(report.serviceTrackFit.label).toContain('TCS');
    expect(report.productTrackFit.label).toContain('Razorpay');
    expect(report.missingSkills).toEqual(expect.arrayContaining(['DSA', 'PostgreSQL', 'Redis']));
    expect(report.eligibilityCues.some((c) => c.level === 'blocker')).toBe(true);
    expect(report.eligibilityCues.some((c) => c.id === 'elig-cgpa-low')).toBe(true);
    expect(report.eligibilityCues.some((c) => c.id === 'elig-branch-switch')).toBe(true);
  });
});

describe('claimCredibilityChecker', () => {
  it('flags toy clones, unverified AI claims, passive ownership, and branch switches without em-dashes', () => {
    const profile: CandidateProfile = {
      presetId: null,
      roleTitle: 'Junior Software Engineer',
      seniority: 'early-career',
      roundType: 'technical',
      branch: 'MECH',
      resumeText: [
        'B.Tech MECH | 7.8 CGPA',
        '- Built a Netflix clone using React and Firebase.',
        '- Built AI model for traffic prediction with 98% accuracy.',
        '- Worked on college event portal with our team and improved performance.',
      ].join('\n'),
      jobDescriptionText: 'Looking for Backend / Full-Stack SWE with strong CS fundamentals.',
    };

    const report = checkClaimCredibility(profile);
    const categories = report.flags.map((f) => f.category);

    expect(categories).toContain('toy-crud-clone');
    expect(categories).toContain('unverified-ai-ml');
    expect(categories).toContain('missing-ownership');
    expect(categories).toContain('unquantified-impact');
    expect(categories).toContain('branch-switch-probe');
    expect(report.highRiskCount).toBeGreaterThanOrEqual(2);
    expect(report.branchSwitchSummary).toContain('MECH');

    for (const flag of report.flags) {
      expect(flag.title).not.toContain('—');
      expect(flag.whyFlagged).not.toContain('—');
      expect(flag.interviewerQuestion).not.toContain('—');
      expect(flag.howToDefend).not.toContain('—');
    }
  });
});

describe('resumeImprover', () => {
  it('generates bullet rewrites and applies 1-click replacement cleanly without em-dashes', () => {
    const profile: CandidateProfile = {
      presetId: null,
      roleTitle: 'Backend Fresher',
      seniority: 'early-career',
      roundType: 'technical',
      resumeText: [
        '- Worked on a Netflix clone API for streaming metadata.',
        '- Built user login service using Node.js.',
      ].join('\n'),
      jobDescriptionText: 'Require Node.js, PostgreSQL, Redis, and Testing experience.',
    };

    const plan = generateResumeImprovements(profile);
    expect(plan.suggestions.length).toBeGreaterThanOrEqual(1);
    expect(plan.missingKeywords.map((k) => k.keyword)).toEqual(
      expect.arrayContaining(['PostgreSQL', 'Redis'])
    );

    const first = plan.suggestions[0]!;
    expect(first.improvedBullet).not.toContain('—');
    expect(first.applied).toBe(false);

    const updated = applySuggestionToResumeText(
      profile.resumeText,
      first.originalBullet,
      first.improvedBullet
    );
    expect(updated).toContain(first.improvedBullet);
    expect(updated).not.toContain(first.originalBullet);
  });

  it('skips education and certification header lines and avoids forcing OS onto ML bullets', () => {
    const profile: CandidateProfile = {
      presetId: null,
      roleTitle: 'System Engineer',
      seniority: 'early-career',
      roundType: 'technical',
      resumeText: [
        'B.Tech CSE (Batch 2026) | 8.1 CGPA | 0 Active Backlogs',
        '- Built AI model for plant disease detection achieving 96% accuracy.',
        '- Certifications: NPTEL Java Programming, Coursera Python Basics.',
      ].join('\n'),
      jobDescriptionText: 'Require Java, DBMS, SQL, OS fundamentals.',
    };

    const plan = generateResumeImprovements(profile);
    expect(plan.suggestions.some((s) => /B\.Tech CSE/i.test(s.originalBullet))).toBe(false);
    expect(plan.suggestions.some((s) => /Certifications:/i.test(s.originalBullet))).toBe(false);
    expect(plan.suggestions.some((s) => /applying OS practices/i.test(s.improvedBullet))).toBe(false);
  });
});

describe('applicationTrackerRepository & useJobTracker', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('seeds 4 realistic Indian campus/off-campus applications and supports full CRUD + session linking', () => {
    const seeded = applicationTrackerRepository.list();
    expect(seeded).toHaveLength(4);
    expect(seeded.map((a) => a.company)).toEqual(
      expect.arrayContaining(['Razorpay', 'TCS Digital', 'Zoho', 'Flipkart'])
    );

    const created = applicationTrackerRepository.create({
      company: 'CRED',
      roleTitle: 'Backend Intern',
      source: 'off-campus',
      ctcOrStipend: 'INR 60,000/mo',
      stage: 'applied',
    });
    expect(applicationTrackerRepository.list()).toHaveLength(5);

    applicationTrackerRepository.updateStage(created.id, 'interview');
    applicationTrackerRepository.linkSession(created.id, 'sess-42', 86);
    const reloaded = applicationTrackerRepository.getById(created.id);
    expect(reloaded?.stage).toBe('interview');
    expect(reloaded?.linkedSessionId).toBe('sess-42');
    expect(reloaded?.linkedReadinessScore).toBe(86);

    const removed = applicationTrackerRepository.remove(created.id);
    expect(removed).toBe(true);
    expect(applicationTrackerRepository.list()).toHaveLength(4);
  });

  it('recovers cleanly from corrupt localStorage and works via useJobTracker hook', () => {
    window.localStorage.setItem(JOB_TRACKER_STORAGE_KEY, '{corrupt-json');
    const { result } = renderHook(() => useJobTracker());
    expect(result.current.applications).toHaveLength(4);

    act(() => {
      result.current.updateStage(result.current.applications[0]!.id, 'offer');
    });
    expect(result.current.stageCounts.offer).toBe(1);
  });
});

describe('privacyVaultRepository & usePrivacyVault', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('persists privacy preferences, inspects byte sizes across all STORAGE_KEYS, exports JSON, and wipes storage', async () => {
    window.localStorage.setItem(STORAGE_KEYS.activeSession, JSON.stringify({ id: 's-1' }));
    const saved = privacyVaultRepository.savePrefs({
      resumeRetention: 'session-only',
      localOnlyMediaProcessing: true,
      stripContactPiiOnExport: true,
    });
    expect(saved.resumeRetention).toBe('session-only');
    expect(window.localStorage.getItem(PRIVACY_PREFS_STORAGE_KEY)).toBeTruthy();

    const inspection = privacyVaultRepository.inspectStorage();
    expect(inspection.items).toHaveLength(Object.keys(STORAGE_KEYS).length);
    expect(inspection.totalBytes).toBeGreaterThan(0);

    window.localStorage.setItem(
      STORAGE_KEYS.resumeAudit,
      JSON.stringify({ email: 'candidate@example.in', phone: '+91 9876543210' })
    );
    const exported = privacyVaultRepository.exportAllStudioData();
    expect(JSON.stringify(exported.keys.resumeAudit)).toContain('[REDACTED_EMAIL]');
    expect(JSON.stringify(exported.keys.resumeAudit)).toContain('[REDACTED_PHONE]');

    const clearSpy = vi.fn(async () => {
      Object.values(STORAGE_KEYS).forEach((k) => window.localStorage.removeItem(k));
    });
    await privacyVaultRepository.wipeAllStudioData(clearSpy);
    expect(clearSpy).toHaveBeenCalledTimes(1);
    expect(privacyVaultRepository.inspectStorage().totalBytes).toBe(0);
  });

  it('integrates usePrivacyVault and useResumeAudit hooks cleanly', async () => {
    const { result: vault } = renderHook(() => usePrivacyVault(), { wrapper });
    act(() => {
      vault.current.updatePrefs({ rubricCalibrationOptIn: false });
    });
    expect(vault.current.prefs.rubricCalibrationOptIn).toBe(false);

    const profile: CandidateProfile = {
      presetId: null,
      roleTitle: 'SDE-1',
      seniority: 'early-career',
      roundType: 'technical',
      resumeText: '- Worked on a Netflix clone using React and Firebase.',
      jobDescriptionText: '- Build scalable REST APIs with PostgreSQL and Redis.',
    };
    const updateSpy = vi.fn();
    const { result: audit } = renderHook(() => useResumeAudit(profile, updateSpy));

    expect(audit.current.credibility.flags.length).toBeGreaterThanOrEqual(1);
    expect(audit.current.improvementPlan.suggestions.length).toBeGreaterThanOrEqual(1);

    act(() => {
      audit.current.applyBulletSuggestion(audit.current.improvementPlan.suggestions[0]!.id);
    });
    expect(updateSpy).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vault.current.wipeAllData();
    });
    await waitFor(() => {
      expect(vault.current.inspection.totalBytes).toBe(0);
    });
  });
});
