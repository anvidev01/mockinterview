import { useRef, useState, type ChangeEvent } from 'react';
import { SlidersHorizontal, Upload } from 'lucide-react';
import type {
  CandidateProfile,
  CandidateSeniority,
  InterviewFormatId,
  InterviewRoundType,
  PracticeLocale,
  RolePreset,
} from '@/domains/interview/types/interview.types';
import { Button } from '@/shared/ui/Button';
import { cn } from '@/shared/ui/cn';

interface IntakeFormProps {
  profile: CandidateProfile;
  presets: RolePreset[];
  isAnalyzing?: boolean;
  onSelectPreset: (presetId: string) => void;
  onUpdateProfile: (patch: Partial<CandidateProfile>) => void;
  onRunGapAnalysis: () => void;
  onApplyPresetProfile?: (patch: Partial<CandidateProfile>) => void;
}

interface CampusPresetConfig {
  id: string;
  title: string;
  companyContext: string;
  targetCompany: string;
  seniority: CandidateSeniority;
  roundType: InterviewRoundType;
  formatId: InterviewFormatId;
  practiceLocale: PracticeLocale;
  branch: string;
  cgpaBand: '<6.5' | '6.5-7.5' | '7.5-8.5' | '8.5+';
  activeBacklogs: boolean;
  resumeText: string;
  jobDescriptionText: string;
}

const INDIAN_CAMPUS_PRESETS: CampusPresetConfig[] = [
  {
    id: 'campus-tcs-digital',
    title: 'Campus Placement (TCS Digital / Infosys SP)',
    companyContext: 'Service-tier prime drive: CS core, SQL & project walkthrough',
    targetCompany: 'TCS Digital',
    seniority: 'early-career',
    roundType: 'technical',
    formatId: 'campus-placement',
    practiceLocale: 'en-IN',
    branch: 'CSE',
    cgpaBand: '7.5-8.5',
    activeBacklogs: false,
    resumeText: [
      'B.Tech CSE (Batch 2026) | 8.1 CGPA | 0 Active Backlogs',
      '- Built a Netflix clone using React and Firebase authentication for college project demo.',
      '- Worked on a student attendance portal with MySQL and PHP where our team stored daily records.',
      '- Built AI model for plant disease detection achieving 96% accuracy.',
      '- Certifications: NPTEL Java Programming, Coursera Python Basics, Udemy Web Bootcamp.',
    ].join('\n'),
    jobDescriptionText: [
      'Role: System Engineer (TCS Digital / Infosys Specialist Programmer)',
      '- Strong foundation in Java or Python, OOP concepts, DBMS normalization, SQL joins, and OS fundamentals.',
      '- Ability to explain final-year academic project architecture, database schema, and personal contribution.',
      '- Clear problem-solving communication across Technical, Managerial, and HR interview rounds.',
    ].join('\n'),
  },
  {
    id: 'fintech-razorpay-fresher',
    title: 'Fintech Backend Fresher (Razorpay / CRED)',
    companyContext: 'Product SDE-1: API latency, Redis locks, PostgreSQL & DSA',
    targetCompany: 'Razorpay',
    seniority: 'early-career',
    roundType: 'technical',
    formatId: 'technical',
    practiceLocale: 'en-IN',
    branch: 'CSE',
    cgpaBand: '8.5+',
    activeBacklogs: false,
    resumeText: [
      'B.Tech CSE (2026) | 8.74 CGPA | SDE Intern at FinLedger',
      '- SDE Intern (8 weeks): Built UPI webhook retry worker in Node.js and PostgreSQL, cutting duplicate settlement alerts by 64% across 12,000 test transactions.',
      '- Campus Ride-Share API: Implemented geospatial driver matching in Go and Redis, maintaining p95 response latency at 78ms under 400 concurrent requests.',
      '- Solved 340+ DSA problems on LeetCode (graphs, DP, sliding window); Smart India Hackathon finalist.',
    ].join('\n'),
    jobDescriptionText: [
      'Role: SDE-1 Backend, Payments Infrastructure (Razorpay / CRED)',
      '- Design idempotent REST APIs using Node.js, Java, or Go with PostgreSQL ACID transactions and Redis caching.',
      '- Apply DSA and concurrency control (advisory locks, rate limiting, dead-letter queues) to prevent double-billing.',
      '- Diagnose slow SQL queries, indexing bottlenecks, and API p95 latency regressions with measurable benchmarks.',
    ].join('\n'),
  },
  {
    id: 'ece-to-swe-switcher',
    title: 'ECE-to-SWE Switcher (Zoho / Product Drive)',
    companyContext: 'Core-to-software transition: DSA, OOP LLD & CS fundamentals',
    targetCompany: 'Zoho',
    seniority: 'early-career',
    roundType: 'technical',
    formatId: 'dsa',
    practiceLocale: 'hinglish',
    branch: 'ECE',
    cgpaBand: '7.5-8.5',
    activeBacklogs: false,
    resumeText: [
      'B.Tech ECE (Batch 2026) | 7.9 CGPA | 0 Active Backlogs',
      '- Embedded Telemetry Logger: Built STM32 UART data pipeline in C++ transmitting 500 sensor frames/sec with CRC error checks.',
      '- Library Seat Booking CLI: Created Java OOP reservation engine with custom scheduling logic for 240 hostel study seats.',
      '- Completed DSA coursework in C++ and built a REST API inventory tracker using Express and MySQL.',
    ].join('\n'),
    jobDescriptionText: [
      'Role: Member Technical Staff / Junior Software Engineer',
      '- Strong problem solving in C++ or Java, OOP low-level design, and clean modular code without heavy framework reliance.',
      '- Solid understanding of DBMS transactions, SQL queries, OS process scheduling, and Computer Networks basics.',
      '- Clear articulation of engineering trade-offs when transitioning from ECE hardware to production software.',
    ].join('\n'),
  },
];

const ROUND_OPTIONS: Array<{ value: InterviewRoundType; label: string; detail: string }> = [
  { value: 'technical', label: 'Technical', detail: 'Architecture, trade-offs & execution depth' },
  { value: 'behavioral', label: 'Behavioral', detail: 'STAR ownership, conflict & measurable impact' },
  { value: 'managerial', label: 'Managerial', detail: 'Scope, prioritization & cross-team alignment' },
];

const SENIORITY_OPTIONS: Array<{ value: CandidateSeniority; label: string }> = [
  { value: 'internship', label: 'Internship' },
  { value: 'early-career', label: 'Early-Career (Fresher / L3-L4)' },
  { value: 'mid-senior', label: 'Mid-Senior (L5)' },
  { value: 'staff-lead', label: 'Staff / Lead (L6+)' },
];

const FORMAT_OPTIONS: Array<{ value: InterviewFormatId; label: string }> = [
  { value: 'campus-placement', label: 'Campus Placement (TR + MR + HR)' },
  { value: 'technical', label: 'Technical Deep Dive' },
  { value: 'dsa', label: 'DSA & Problem Solving' },
  { value: 'coding', label: 'Live Coding / LLD' },
  { value: 'system-design', label: 'System Design' },
  { value: 'behavioral', label: 'Behavioral (STAR)' },
  { value: 'hr', label: 'HR & Fit Screening' },
  { value: 'internship', label: 'Internship Screening' },
  { value: 'company-specific', label: 'Company-Specific Drive' },
  { value: 'managerial', label: 'Managerial Round' },
  { value: 'experienced', label: 'Experienced Lateral' },
  { value: 'general', label: 'General Calibration' },
];

const LOCALE_OPTIONS: Array<{ value: PracticeLocale; label: string }> = [
  { value: 'en-IN', label: 'English (India)' },
  { value: 'hinglish', label: 'Hinglish (Bilingual)' },
  { value: 'hi-IN', label: 'Hindi (hi-IN)' },
  { value: 'ta-IN', label: 'Tamil (ta-IN)' },
  { value: 'te-IN', label: 'Telugu (te-IN)' },
  { value: 'mr-IN', label: 'Marathi (mr-IN)' },
  { value: 'bn-IN', label: 'Bengali (bn-IN)' },
  { value: 'kn-IN', label: 'Kannada (kn-IN)' },
];

const BRANCH_OPTIONS = ['CSE', 'IT', 'ECE', 'EEE', 'MECH', 'CIVIL', 'AI-DS', 'OTHER'];
const CGPA_BAND_OPTIONS: Array<NonNullable<CandidateProfile['cgpaBand']>> = [
  '<6.5',
  '6.5-7.5',
  '7.5-8.5',
  '8.5+',
];

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function IntakeForm({
  profile,
  presets,
  isAnalyzing = false,
  onSelectPreset,
  onUpdateProfile,
  onRunGapAnalysis,
  onApplyPresetProfile,
}: IntakeFormProps) {
  const resumeFileInputRef = useRef<HTMLInputElement | null>(null);
  const jdFileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);

  const handleSelectCampusPreset = (campusPreset: CampusPresetConfig) => {
    setUploadStatus(null);
    const patch: Partial<CandidateProfile> = {
      presetId: campusPreset.id,
      roleTitle: campusPreset.title,
      seniority: campusPreset.seniority,
      roundType: campusPreset.roundType,
      formatId: campusPreset.formatId,
      targetCompany: campusPreset.targetCompany,
      practiceLocale: campusPreset.practiceLocale,
      branch: campusPreset.branch,
      cgpaBand: campusPreset.cgpaBand,
      activeBacklogs: campusPreset.activeBacklogs,
      resumeText: campusPreset.resumeText,
      jobDescriptionText: campusPreset.jobDescriptionText,
    };
    if (onApplyPresetProfile) {
      onApplyPresetProfile(patch);
      return;
    }
    onUpdateProfile(patch);
    setTimeout(() => {
      onRunGapAnalysis();
    }, 0);
  };

  const handleTextFileUpload = (
    event: ChangeEvent<HTMLInputElement>,
    targetField: 'resumeText' | 'jobDescriptionText',
    label: string
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const lower = file.name.toLowerCase();
    const isAllowed =
      lower.endsWith('.txt') ||
      lower.endsWith('.md') ||
      file.type === 'text/plain' ||
      file.type === 'text/markdown';

    if (!isAllowed) {
      setUploadStatus(
        `${file.name} is not a .txt or .md file. Paste plain text directly into the ${label} editor.`
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      if (!content.trim()) {
        setUploadStatus(`${file.name} appears empty.`);
        return;
      }
      onUpdateProfile({
        [targetField]: content.trim(),
        presetId: null,
      });
      setUploadStatus(`Loaded ${file.name} into ${label}.`);
    };
    reader.onerror = () => {
      setUploadStatus(`Could not read ${file.name}. Paste text directly instead.`);
    };
    reader.readAsText(file);
  };

  const canRunAnalysis =
    profile.resumeText.trim().length >= 20 && profile.jobDescriptionText.trim().length >= 20;

  return (
    <div className="border border-hairline bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden">
      {/* 01: Role Preset Segmented Bar */}
      <div className="p-4 sm:p-5 space-y-3 bg-paper">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-subtle">
            01. Load Role Preset or Paste Custom Material
          </span>
          <span className="font-mono text-[11px] text-subtle">
            All edits stay in browser storage
          </span>
        </div>

        <div className="grid grid-cols-1 divide-y divide-hairline border border-hairline-strong rounded-[4px] bg-surface-raised overflow-hidden md:grid-cols-3 md:divide-y-0 md:divide-x">
          {presets.map((preset) => {
            const selected = profile.presetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setUploadStatus(null);
                  onSelectPreset(preset.id);
                }}
                aria-pressed={selected}
                className={cn(
                  'text-left px-3.5 py-3 transition-colors cursor-pointer',
                  selected
                    ? 'bg-accent-soft border-l-2 border-l-terracotta md:border-l-0 md:border-b-2 md:border-b-terracotta'
                    : 'bg-surface-raised hover:bg-surface'
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs sm:text-[13px] font-semibold text-ink">
                    {preset.title}
                  </span>
                  <span
                    className={cn(
                      'shrink-0 rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] uppercase',
                      selected
                        ? 'border-terracotta/35 bg-surface-raised text-terracotta'
                        : 'border-hairline text-subtle'
                    )}
                  >
                    {preset.roundType}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted line-clamp-1">{preset.companyContext}</p>
              </button>
            );
          })}
        </div>

        {/* Indian Campus & Fresher Quick-Loaders */}
        <div className="pt-1 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-terracotta">
              Indian Campus &amp; Fresher Quick-Loaders
            </span>
            <span className="font-mono text-[10px] text-subtle">
              Calibrates CGPA, branch switch &amp; service vs product fit
            </span>
          </div>
          <div className="grid grid-cols-1 divide-y divide-hairline border border-hairline-strong rounded-[4px] bg-surface-raised overflow-hidden md:grid-cols-3 md:divide-y-0 md:divide-x">
            {INDIAN_CAMPUS_PRESETS.map((campusPreset) => {
              const selected = profile.presetId === campusPreset.id;
              return (
                <button
                  key={campusPreset.id}
                  type="button"
                  onClick={() => handleSelectCampusPreset(campusPreset)}
                  aria-pressed={selected}
                  className={cn(
                    'text-left px-3.5 py-2.5 transition-colors cursor-pointer',
                    selected
                      ? 'bg-accent-soft border-l-2 border-l-terracotta md:border-l-0 md:border-b-2 md:border-b-terracotta'
                      : 'bg-surface-raised hover:bg-surface'
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-ink">{campusPreset.title}</span>
                    <span
                      className={cn(
                        'shrink-0 rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] uppercase',
                        selected
                          ? 'border-terracotta/35 bg-surface-raised text-terracotta'
                          : 'border-hairline text-subtle'
                      )}
                    >
                      {campusPreset.branch}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted line-clamp-1">
                    {campusPreset.companyContext}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Role Title + Round Type + Seniority */}
      <div className="p-4 sm:p-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-4 space-y-1.5">
          <label
            htmlFor="workbench-role-title"
            className="block font-mono text-[11px] uppercase tracking-[0.08em] text-subtle"
          >
            Target Role Title
          </label>
          <input
            id="workbench-role-title"
            type="text"
            value={profile.roleTitle}
            onChange={(e) => onUpdateProfile({ roleTitle: e.target.value, presetId: null })}
            placeholder="e.g. Senior Backend Systems Engineer"
            className="w-full h-10 rounded-[4px] border border-hairline-strong bg-paper px-3 text-sm text-ink placeholder:text-subtle focus:border-terracotta focus:outline-none"
          />
        </div>

        <div className="lg:col-span-4 space-y-1.5">
          <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-subtle">
            Round Type
          </span>
          <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Round Type">
            {ROUND_OPTIONS.map((option) => {
              const active = profile.roundType === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => onUpdateProfile({ roundType: option.value })}
                  aria-pressed={active}
                  title={option.detail}
                  className={cn(
                    'h-10 rounded-[4px] border px-2 text-xs font-medium transition-colors cursor-pointer',
                    active
                      ? 'border-ink bg-ink text-paper'
                      : 'border-hairline-strong bg-paper text-ink hover:bg-surface'
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-1.5">
          <label
            htmlFor="workbench-seniority"
            className="block font-mono text-[11px] uppercase tracking-[0.08em] text-subtle"
          >
            Seniority Calibration
          </label>
          <select
            id="workbench-seniority"
            value={profile.seniority}
            onChange={(e) =>
              onUpdateProfile({ seniority: e.target.value as CandidateSeniority })
            }
            className="w-full h-10 rounded-[4px] border border-hairline-strong bg-paper px-3 text-sm text-ink focus:border-terracotta focus:outline-none cursor-pointer"
          >
            {SENIORITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Campus Eligibility, Target Company, Format & Language Calibration */}
      <div className="px-4 py-3.5 sm:px-5 bg-surface grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <div className="space-y-1">
          <label
            htmlFor="workbench-target-company"
            className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle"
          >
            Target Company
          </label>
          <input
            id="workbench-target-company"
            type="text"
            value={profile.targetCompany ?? ''}
            onChange={(e) =>
              onUpdateProfile({ targetCompany: e.target.value || undefined })
            }
            placeholder="e.g. Razorpay, TCS Digital"
            className="w-full h-9 rounded-[4px] border border-hairline-strong bg-paper px-2.5 text-xs text-ink placeholder:text-subtle focus:border-terracotta focus:outline-none"
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor="workbench-format-id"
            className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle"
          >
            Target Format
          </label>
          <select
            id="workbench-format-id"
            value={profile.formatId ?? 'technical'}
            onChange={(e) =>
              onUpdateProfile({ formatId: e.target.value as InterviewFormatId })
            }
            className="w-full h-9 rounded-[4px] border border-hairline-strong bg-paper px-2.5 text-xs text-ink focus:border-terracotta focus:outline-none cursor-pointer"
          >
            {FORMAT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="workbench-practice-locale"
            className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle"
          >
            Practice Language
          </label>
          <select
            id="workbench-practice-locale"
            value={profile.practiceLocale ?? 'en-IN'}
            onChange={(e) =>
              onUpdateProfile({ practiceLocale: e.target.value as PracticeLocale })
            }
            className="w-full h-9 rounded-[4px] border border-hairline-strong bg-paper px-2.5 text-xs text-ink focus:border-terracotta focus:outline-none cursor-pointer"
          >
            {LOCALE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="workbench-branch"
            className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle"
          >
            Branch
          </label>
          <select
            id="workbench-branch"
            value={profile.branch ?? ''}
            onChange={(e) =>
              onUpdateProfile({ branch: e.target.value || undefined })
            }
            className="w-full h-9 rounded-[4px] border border-hairline-strong bg-paper px-2.5 text-xs text-ink focus:border-terracotta focus:outline-none cursor-pointer"
          >
            <option value="">Auto-detect from resume</option>
            {BRANCH_OPTIONS.map((branch) => (
              <option key={branch} value={branch}>
                {branch}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="workbench-cgpa-band"
            className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle"
          >
            CGPA Band
          </label>
          <select
            id="workbench-cgpa-band"
            value={profile.cgpaBand ?? ''}
            onChange={(e) =>
              onUpdateProfile({
                cgpaBand: (e.target.value || undefined) as CandidateProfile['cgpaBand'],
              })
            }
            className="w-full h-9 rounded-[4px] border border-hairline-strong bg-paper px-2.5 text-xs text-ink focus:border-terracotta focus:outline-none cursor-pointer"
          >
            <option value="">Auto-detect</option>
            {CGPA_BAND_OPTIONS.map((band) => (
              <option key={band} value={band}>
                {band}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="workbench-backlogs"
            className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle"
          >
            Active Backlogs
          </label>
          <select
            id="workbench-backlogs"
            value={profile.activeBacklogs ? 'yes' : 'no'}
            onChange={(e) =>
              onUpdateProfile({ activeBacklogs: e.target.value === 'yes' })
            }
            className="w-full h-9 rounded-[4px] border border-hairline-strong bg-paper px-2.5 text-xs text-ink focus:border-terracotta focus:outline-none cursor-pointer"
          >
            <option value="no">0 Active Backlogs</option>
            <option value="yes">Active Backlog(s)</option>
          </select>
        </div>
      </div>

      {/* Resume & Job Description Dual Editors */}
      <div className="grid grid-cols-1 divide-y divide-hairline lg:grid-cols-2 lg:divide-y-0 lg:divide-x">
        {/* Resume Intake */}
        <div className="p-4 sm:p-5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 min-h-8">
            <label
              htmlFor="workbench-resume-input"
              className="font-mono text-[11px] uppercase tracking-[0.08em] text-subtle"
            >
              02. Candidate Resume
            </label>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] tabular-nums text-subtle">
                {countWords(profile.resumeText)} words
              </span>
              <input
                ref={resumeFileInputRef}
                type="file"
                accept=".txt,.md,text/plain,text/markdown"
                onChange={(e) => handleTextFileUpload(e, 'resumeText', 'Resume')}
                className="sr-only"
                aria-label="Upload resume text or markdown file"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => resumeFileInputRef.current?.click()}
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Upload .txt / .md</span>
              </Button>
            </div>
          </div>

          <p className="font-mono text-[10px] text-subtle">
            Local .txt/.md parsing only; paste text from PDF/DOCX resumes.
          </p>

          <textarea
            id="workbench-resume-input"
            rows={10}
            value={profile.resumeText}
            onChange={(e) => onUpdateProfile({ resumeText: e.target.value, presetId: null })}
            placeholder="Paste your resume bullets, systems owned, and measurable outcomes..."
            className="w-full rounded-[4px] border border-hairline-strong bg-paper p-3.5 font-sans text-xs sm:text-[13px] leading-relaxed text-ink placeholder:text-subtle focus:border-terracotta focus:bg-surface-raised focus:outline-none"
          />
        </div>

        {/* Target JD Intake */}
        <div className="p-4 sm:p-5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 min-h-8">
            <label
              htmlFor="workbench-jd-input"
              className="font-mono text-[11px] uppercase tracking-[0.08em] text-subtle"
            >
              03. Target Job Description
            </label>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] tabular-nums text-subtle">
                {countWords(profile.jobDescriptionText)} words
              </span>
              <input
                ref={jdFileInputRef}
                type="file"
                accept=".txt,.md,text/plain,text/markdown"
                onChange={(e) =>
                  handleTextFileUpload(e, 'jobDescriptionText', 'Target Job Description')
                }
                className="sr-only"
                aria-label="Upload job description text or markdown file"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => jdFileInputRef.current?.click()}
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Upload .txt / .md</span>
              </Button>
            </div>
          </div>

          <textarea
            id="workbench-jd-input"
            rows={10}
            value={profile.jobDescriptionText}
            onChange={(e) =>
              onUpdateProfile({ jobDescriptionText: e.target.value, presetId: null })
            }
            placeholder="Paste the target role requirements, responsibilities, and evaluation criteria..."
            className="w-full rounded-[4px] border border-hairline-strong bg-paper p-3.5 font-sans text-xs sm:text-[13px] leading-relaxed text-ink placeholder:text-subtle focus:border-terracotta focus:bg-surface-raised focus:outline-none"
          />
        </div>
      </div>

      {uploadStatus ? (
        <div className="bg-surface px-4 py-2.5 sm:px-5 font-mono text-xs text-ink">
          {uploadStatus}
        </div>
      ) : null}

      {/* Run Analysis CTA Footer */}
      <div className="bg-paper px-4 py-4 sm:px-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted">
          {canRunAnalysis
            ? 'Cross-references your resume metrics against JD requirements to surface missing proof and tailored probes.'
            : 'Provide at least a short resume excerpt and target job description (20+ characters each) to run analysis.'}
        </p>
        <Button
          variant="primary"
          size="lg"
          onClick={onRunGapAnalysis}
          disabled={!canRunAnalysis || isAnalyzing}
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          <span>{isAnalyzing ? 'Analyzing Resume & JD...' : 'Run gap analysis'}</span>
        </Button>
      </div>
    </div>
  );
}
