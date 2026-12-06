import type { CandidateProfile } from '@/domains/interview/types/interview.types';
import {
  extractTechStackTokens,
  parseResumeProfile,
  type ParsedResumeProfile,
} from '@/domains/resume/engine/resumeParser';

export interface TrackFitAssessment {
  score: number;
  label: string;
  readinessBand: 'Strong Fit' | 'Moderate Fit' | 'Needs Prep';
  highlights: string[];
  gaps: string[];
}

export interface EligibilityCue {
  id: string;
  level: 'pass' | 'caution' | 'blocker';
  title: string;
  detail: string;
}

export interface CompatibilityReport {
  overallCompatibilityScore: number;
  atsKeywordCoverage: number;
  matchedSkills: string[];
  missingSkills: string[];
  serviceTrackFit: TrackFitAssessment;
  productTrackFit: TrackFitAssessment;
  recommendedTrack: 'service' | 'product' | 'balanced';
  eligibilityCues: EligibilityCue[];
}

const SERVICE_FUNDAMENTAL_TOKENS = ['Java', 'Python', 'C++', 'SQL', 'DBMS', 'OOP', 'OS', 'Git', 'REST APIs'];
const PRODUCT_DEPTH_TOKENS = [
  'DSA',
  'System Design',
  'PostgreSQL',
  'Redis',
  'Kafka',
  'Docker',
  'AWS',
  'TypeScript',
  'Spring Boot',
  'Node.js',
  'React',
];

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function toBand(score: number): 'Strong Fit' | 'Moderate Fit' | 'Needs Prep' {
  if (score >= 75) return 'Strong Fit';
  if (score >= 52) return 'Moderate Fit';
  return 'Needs Prep';
}

function extractJdKeywords(jdText: string): string[] {
  const techTokens = extractTechStackTokens(jdText);
  const extraDomainPatterns: Array<{ pattern: RegExp; label: string }> = [
    { pattern: /\b(?:oops|object[- ]oriented)\b/i, label: 'OOP' },
    { pattern: /\b(?:dbms|database management|normalization|acid)\b/i, label: 'DBMS' },
    { pattern: /\b(?:dsa|data structures|algorithms|time complexity)\b/i, label: 'DSA' },
    { pattern: /\b(?:concurrency|multithreading|locking|idempotency)\b/i, label: 'Concurrency' },
    { pattern: /\b(?:unit testing|integration testing|pytest|junit|vitest)\b/i, label: 'Testing' },
    { pattern: /\b(?:ci\/cd|github actions|jenkins)\b/i, label: 'CI/CD' },
    { pattern: /\b(?:microservices|distributed systems|scalability)\b/i, label: 'Distributed Systems' },
    { pattern: /\b(?:aptitude|coding round|problem solving)\b/i, label: 'Problem Solving' },
  ];

  const merged = [...techTokens];
  const seen = new Set(merged.map((t) => t.toLowerCase()));
  for (const item of extraDomainPatterns) {
    if (item.pattern.test(jdText) && !seen.has(item.label.toLowerCase())) {
      seen.add(item.label.toLowerCase());
      merged.push(item.label);
    }
  }
  return merged;
}

export function scoreCompatibility(
  profile: CandidateProfile,
  parsedInput?: ParsedResumeProfile
): CompatibilityReport {
  const parsed = parsedInput ?? parseResumeProfile(profile.resumeText, profile);
  const resumeLower = profile.resumeText.toLowerCase();
  const jdKeywords = extractJdKeywords(profile.jobDescriptionText);

  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const kw of jdKeywords) {
    const kwLower = kw.toLowerCase();
    const inTokens = parsed.techStackTokens.some((t) => t.toLowerCase() === kwLower);
    const inRaw = resumeLower.includes(kwLower);
    if (inTokens || inRaw) {
      matchedSkills.push(kw);
    } else {
      missingSkills.push(kw);
    }
  }

  const atsKeywordCoverage =
    jdKeywords.length > 0
      ? clampScore((matchedSkills.length / jdKeywords.length) * 100)
      : parsed.techStackTokens.length >= 4
        ? 68
        : 45;

  // Service Track (TCS Digital / Infosys SP / Wipro / Accenture)
  const serviceMatched = SERVICE_FUNDAMENTAL_TOKENS.filter(
    (t) => parsed.techStackTokens.includes(t) || resumeLower.includes(t.toLowerCase())
  );
  const serviceMissing = SERVICE_FUNDAMENTAL_TOKENS.filter((t) => !serviceMatched.includes(t));
  let serviceScore = 38 + serviceMatched.length * 7;
  if (parsed.academicProjects.length >= 1) serviceScore += 10;
  if (parsed.certifications.length >= 1) serviceScore += 6;
  if (parsed.effectiveCgpaBand === '8.5+' || parsed.effectiveCgpaBand === '7.5-8.5') serviceScore += 8;
  if (parsed.effectiveCgpaBand === '<6.5') serviceScore -= 14;
  if (parsed.activeBacklogs) serviceScore -= 25;
  serviceScore = clampScore(serviceScore);

  const serviceHighlights: string[] = [];
  if (serviceMatched.length > 0) {
    serviceHighlights.push(`Core stack match: ${serviceMatched.slice(0, 4).join(', ')}`);
  }
  if (parsed.academicProjects.length > 0) {
    serviceHighlights.push(`${parsed.academicProjects.length} academic project(s) ready for technical walkthrough`);
  }
  if (parsed.effectiveCgpaBand === '8.5+' || parsed.effectiveCgpaBand === '7.5-8.5') {
    serviceHighlights.push(`CGPA band (${parsed.effectiveCgpaBand}) clears standard 7.0+ campus cutoffs`);
  }

  const serviceGaps: string[] = [];
  if (serviceMissing.includes('SQL') || serviceMissing.includes('DBMS')) {
    serviceGaps.push('Explicit SQL / DBMS normalization and join practice missing from resume');
  }
  if (serviceMissing.includes('OOP')) {
    serviceGaps.push('OOP principles (polymorphism, abstraction) not anchored to project code');
  }
  if (parsed.activeBacklogs) {
    serviceGaps.push('Active backlog blocks most on-campus mass-recruiter drives until cleared');
  }

  // Product Track (Flipkart / Razorpay / Zoho / CRED)
  const productMatched = PRODUCT_DEPTH_TOKENS.filter(
    (t) => parsed.techStackTokens.includes(t) || resumeLower.includes(t.toLowerCase())
  );
  const quantifiedProjects = parsed.academicProjects.filter((p) => p.hasMetrics).length;
  const quantifiedInternships = parsed.internships.filter((i) => i.hasMetrics).length;
  let productScore = 24 + productMatched.length * 7 + quantifiedProjects * 9 + quantifiedInternships * 12;
  if (parsed.internships.length > 0) productScore += 8;
  if (/\b(?:latency|p99|throughput|indexing|cache|redis|concurrency|idempotency|scale)\b/i.test(profile.resumeText)) {
    productScore += 10;
  }
  if (parsed.effectiveCgpaBand === '<6.5') productScore -= 8;
  if (parsed.activeBacklogs) productScore -= 15;
  productScore = clampScore(productScore);

  const productHighlights: string[] = [];
  if (productMatched.length > 0) {
    productHighlights.push(`Production / DSA signals: ${productMatched.slice(0, 4).join(', ')}`);
  }
  if (quantifiedInternships > 0 || quantifiedProjects > 0) {
    productHighlights.push(
      `${quantifiedInternships + quantifiedProjects} bullet(s) backed by measurable latency, accuracy, or scale metrics`
    );
  }
  if (parsed.internships.length > 0) {
    productHighlights.push(`Includes ${parsed.internships.length} internship experience anchor(s)`);
  }

  const productGaps: string[] = [];
  if (quantifiedProjects + quantifiedInternships === 0) {
    productGaps.push('Zero quantified performance, latency, or user-impact metrics in bullets');
  }
  if (!parsed.techStackTokens.includes('DSA')) {
    productGaps.push('No DSA / algorithmic complexity signals for OA and coding rounds');
  }
  if (!/\b(?:redis|kafka|postgresql|mysql|indexing|concurrency|idempotency|docker)\b/i.test(profile.resumeText)) {
    productGaps.push('Missing backend systems depth (caching, indexing, queues, or trade-offs)');
  }

  // Eligibility cues
  const eligibilityCues: EligibilityCue[] = [];
  if (parsed.activeBacklogs) {
    eligibilityCues.push({
      id: 'elig-backlog',
      level: 'blocker',
      title: 'Active Backlog Flagged',
      detail:
        'Most Indian campus placement drives (TCS, Infosys, Wipro, Razorpay, Flipkart) enforce a 0-active-backlog policy at interview time.',
    });
  } else {
    eligibilityCues.push({
      id: 'elig-backlog-clear',
      level: 'pass',
      title: 'Zero Active Backlogs',
      detail: 'Clears the standard no-active-backlog campus drive requirement.',
    });
  }

  if (parsed.effectiveCgpaBand === '<6.5') {
    eligibilityCues.push({
      id: 'elig-cgpa-low',
      level: 'caution',
      title: 'CGPA Cutoff Risk (<6.5)',
      detail:
        'Many Tier-1 campus shortlists filter at 7.0 or 7.5 CGPA. Prioritize off-campus referrals, hackathons, and Zoho/startup drives without strict CGPA cutoffs.',
    });
  } else if (parsed.effectiveCgpaBand === '6.5-7.5') {
    eligibilityCues.push({
      id: 'elig-cgpa-mid',
      level: 'caution',
      title: 'Moderate CGPA Band (6.5-7.5)',
      detail:
        'Clears 60-65% eligibility for TCS/Infosys/Wipro, but some product campus drives shortlist at 7.5+ or 8.0+.',
    });
  } else if (parsed.effectiveCgpaBand) {
    eligibilityCues.push({
      id: 'elig-cgpa-strong',
      level: 'pass',
      title: `Strong CGPA Band (${parsed.effectiveCgpaBand})`,
      detail: 'Clears shortlisting thresholds across both service-tier and product-tier campus drives.',
    });
  } else {
    eligibilityCues.push({
      id: 'elig-cgpa-missing',
      level: 'caution',
      title: 'CGPA Not Detected in Resume',
      detail:
        'Indian campus recruiters screen for B.Tech CGPA or aggregate percentage upfront. Add it to your Education header or select a CGPA Band.',
    });
  }

  if (parsed.branch && ['ECE', 'EEE', 'MECH', 'CIVIL'].includes(parsed.branch)) {
    eligibilityCues.push({
      id: 'elig-branch-switch',
      level: 'caution',
      title: `${parsed.branch} to Software Switcher`,
      detail:
        'Expect explicit CS fundamentals verification (DBMS, OS, Computer Networks, OOP) and why you pivoted from core engineering.',
    });
  }

  const metricsBonus = quantifiedProjects + quantifiedInternships > 0 ? 12 : 0;
  const overallCompatibilityScore = clampScore(
    atsKeywordCoverage * 0.52 +
      Math.max(serviceScore, productScore) * 0.36 +
      metricsBonus -
      (parsed.activeBacklogs ? 12 : 0)
  );

  const recommendedTrack: CompatibilityReport['recommendedTrack'] =
    productScore - serviceScore >= 10
      ? 'product'
      : serviceScore - productScore >= 10
        ? 'service'
        : 'balanced';

  return {
    overallCompatibilityScore,
    atsKeywordCoverage,
    matchedSkills,
    missingSkills,
    serviceTrackFit: {
      score: serviceScore,
      label: 'TCS / Infosys / Wipro / Accenture',
      readinessBand: toBand(serviceScore),
      highlights: serviceHighlights,
      gaps: serviceGaps,
    },
    productTrackFit: {
      score: productScore,
      label: 'Flipkart / Razorpay / Zoho / CRED',
      readinessBand: toBand(productScore),
      highlights: productHighlights,
      gaps: productGaps,
    },
    recommendedTrack,
    eligibilityCues,
  };
}
