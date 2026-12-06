import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type {
  ApplicationStage,
  CandidateSeniority,
  InterviewFormatId,
  InterviewRoundType,
} from '@/domains/interview/types/interview.types';
import type {
  ApplicationSource,
  CreateJobApplicationInput,
  JobApplicationRecord,
} from '@/domains/resume/repositories/applicationTrackerRepository';
import { Button } from '@/shared/ui/Button';

interface ApplicationFormDrawerProps {
  open: boolean;
  editingRecord: JobApplicationRecord | null;
  onClose: () => void;
  onSave: (input: CreateJobApplicationInput, editingId?: string) => void;
}

const STAGE_OPTIONS: Array<{ value: ApplicationStage; label: string }> = [
  { value: 'saved', label: 'Saved' },
  { value: 'applied', label: 'Applied' },
  { value: 'oa', label: 'OA / Online Test' },
  { value: 'interview', label: 'Interview' },
  { value: 'offer', label: 'Offer' },
  { value: 'rejected', label: 'Rejected' },
];

const SOURCE_OPTIONS: Array<{ value: ApplicationSource; label: string }> = [
  { value: 'campus-drive', label: 'Campus Drive' },
  { value: 'off-campus', label: 'Off-Campus' },
  { value: 'referral', label: 'Referral' },
];

const FORMAT_OPTIONS: Array<{ value: InterviewFormatId; label: string }> = [
  { value: 'campus-placement', label: 'Campus Placement' },
  { value: 'technical', label: 'Technical' },
  { value: 'dsa', label: 'DSA' },
  { value: 'coding', label: 'Coding / LLD' },
  { value: 'system-design', label: 'System Design' },
  { value: 'behavioral', label: 'Behavioral' },
  { value: 'internship', label: 'Internship' },
  { value: 'hr', label: 'HR Screening' },
];

export function ApplicationFormDrawer({
  open,
  editingRecord,
  onClose,
  onSave,
}: ApplicationFormDrawerProps) {
  const [company, setCompany] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [stage, setStage] = useState<ApplicationStage>('saved');
  const [source, setSource] = useState<ApplicationSource>('campus-drive');
  const [ctcOrStipend, setCtcOrStipend] = useState('');
  const [location, setLocation] = useState('Bengaluru');
  const [formatId, setFormatId] = useState<InterviewFormatId>('campus-placement');
  const [roundType, setRoundType] = useState<InterviewRoundType>('technical');
  const [seniority, setSeniority] = useState<CandidateSeniority>('early-career');
  const [targetDate, setTargetDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [jobDescriptionText, setJobDescriptionText] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingRecord) {
      setCompany(editingRecord.company);
      setRoleTitle(editingRecord.roleTitle);
      setStage(editingRecord.stage);
      setSource(editingRecord.source);
      setCtcOrStipend(editingRecord.ctcOrStipend);
      setLocation(editingRecord.location);
      setFormatId(editingRecord.formatId);
      setRoundType(editingRecord.roundType);
      setSeniority(editingRecord.seniority);
      setTargetDate(editingRecord.targetDate);
      setNotes(editingRecord.notes);
      setJobDescriptionText(editingRecord.jobDescriptionText);
    } else {
      setCompany('');
      setRoleTitle('');
      setStage('saved');
      setSource('campus-drive');
      setCtcOrStipend('');
      setLocation('Bengaluru');
      setFormatId('campus-placement');
      setRoundType('technical');
      setSeniority('early-career');
      setTargetDate(new Date().toISOString().slice(0, 10));
      setNotes('');
      setJobDescriptionText('');
    }
  }, [open, editingRecord]);

  if (!open) {
    return null;
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!company.trim() || !roleTitle.trim()) return;
    onSave(
      {
        company,
        roleTitle,
        stage,
        source,
        ctcOrStipend,
        location,
        formatId,
        roundType,
        seniority,
        targetDate,
        notes,
        jobDescriptionText,
      },
      editingRecord?.id
    );
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={editingRecord ? 'Edit Application' : 'Add Job Application'}
      className="fixed inset-0 z-50 flex justify-end bg-ink/35"
    >
      <div className="h-full w-full max-w-xl overflow-y-auto border-l border-hairline-strong bg-paper divide-y divide-hairline">
        <div className="px-5 py-4 flex items-center justify-between bg-surface-raised">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-terracotta">
              {editingRecord ? 'Update Tracked Role' : 'New Tracked Role'}
            </span>
            <h2 className="font-display font-semibold text-xl text-ink">
              {editingRecord ? `${editingRecord.company} (${editingRecord.roleTitle})` : 'Add Campus / Off-Campus Application'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close application drawer"
            className="h-8 w-8 inline-flex items-center justify-center rounded-[4px] border border-hairline-strong bg-surface text-ink hover:bg-hairline/60 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="app-company" className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
                Company Name *
              </label>
              <input
                id="app-company"
                type="text"
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Razorpay, Infosys SP, CRED"
                className="w-full h-9 rounded-[4px] border border-hairline-strong bg-surface-raised px-3 text-sm text-ink focus:border-terracotta focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="app-role" className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
                Role Title *
              </label>
              <input
                id="app-role"
                type="text"
                required
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                placeholder="e.g. SDE-1 Backend"
                className="w-full h-9 rounded-[4px] border border-hairline-strong bg-surface-raised px-3 text-sm text-ink focus:border-terracotta focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1">
              <label htmlFor="app-stage" className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
                Stage
              </label>
              <select
                id="app-stage"
                value={stage}
                onChange={(e) => setStage(e.target.value as ApplicationStage)}
                className="w-full h-9 rounded-[4px] border border-hairline-strong bg-surface-raised px-2.5 text-xs text-ink focus:border-terracotta focus:outline-none"
              >
                {STAGE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="app-source" className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
                Channel
              </label>
              <select
                id="app-source"
                value={source}
                onChange={(e) => setSource(e.target.value as ApplicationSource)}
                className="w-full h-9 rounded-[4px] border border-hairline-strong bg-surface-raised px-2.5 text-xs text-ink focus:border-terracotta focus:outline-none"
              >
                {SOURCE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="app-ctc" className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
                CTC / Stipend
              </label>
              <input
                id="app-ctc"
                type="text"
                value={ctcOrStipend}
                onChange={(e) => setCtcOrStipend(e.target.value)}
                placeholder="e.g. 12 LPA / INR 40k/mo"
                className="w-full h-9 rounded-[4px] border border-hairline-strong bg-surface-raised px-2.5 text-xs text-ink focus:border-terracotta focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1">
              <label htmlFor="app-format" className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
                Mock Format
              </label>
              <select
                id="app-format"
                value={formatId}
                onChange={(e) => setFormatId(e.target.value as InterviewFormatId)}
                className="w-full h-9 rounded-[4px] border border-hairline-strong bg-surface-raised px-2.5 text-xs text-ink focus:border-terracotta focus:outline-none"
              >
                {FORMAT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="app-location" className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
                Location
              </label>
              <input
                id="app-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full h-9 rounded-[4px] border border-hairline-strong bg-surface-raised px-2.5 text-xs text-ink focus:border-terracotta focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="app-date" className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
                Drive / Round Date
              </label>
              <input
                id="app-date"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full h-9 rounded-[4px] border border-hairline-strong bg-surface-raised px-2.5 text-xs text-ink focus:border-terracotta focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="app-notes" className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
              Round Notes &amp; Prep Focus
            </label>
            <textarea
              id="app-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="OA syllabus, cutoff CGPA, interviewer focus areas..."
              className="w-full rounded-[4px] border border-hairline-strong bg-surface-raised p-2.5 text-xs text-ink focus:border-terracotta focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="app-jd" className="block font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
              Target Job Description (Loaded when launching mock)
            </label>
            <textarea
              id="app-jd"
              rows={5}
              value={jobDescriptionText}
              onChange={(e) => setJobDescriptionText(e.target.value)}
              placeholder="Paste JD bullets so launching a mock immediately builds the Gap & Probe Matrix..."
              className="w-full rounded-[4px] border border-hairline-strong bg-surface-raised p-2.5 text-xs text-ink focus:border-terracotta focus:outline-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2 border-t border-hairline">
            <Button variant="outline" size="md" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="md">
              {editingRecord ? 'Save Changes' : 'Create Application'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
