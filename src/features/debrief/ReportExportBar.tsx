import { useState } from 'react';
import { Download, FileCode2, Printer } from 'lucide-react';
import { Button } from '@/shared/ui/Button';

interface ReportExportBarProps {
  onExportMarkdown: () => boolean;
  onExportJson: () => boolean;
  onPrintPdf: () => boolean;
}

export function ReportExportBar({
  onExportMarkdown,
  onExportJson,
  onPrintPdf,
}: ReportExportBarProps) {
  const [feedback, setFeedback] = useState<string | null>(null);

  const notify = (label: string) => {
    setFeedback(label);
    if (typeof window !== 'undefined') {
      window.setTimeout(() => setFeedback(null), 2200);
    }
  };

  return (
    <div className="no-print flex flex-wrap items-center justify-between gap-3 border border-hairline-strong bg-surface rounded-[4px] px-4 py-3">
      <div className="space-y-0.5">
        <div className="font-mono text-[10px] uppercase tracking-wider text-subtle">
          Export Evidence Report
        </div>
        <p className="text-xs text-muted">
          {feedback ?? 'Download full rubric breakdown, timestamped citations, and rewrites.'}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            onExportMarkdown();
            notify('Exported Markdown (.md) debrief report.');
          }}
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Markdown (.md)
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            onExportJson();
            notify('Exported JSON (.json) debrief report.');
          }}
        >
          <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
          JSON (.json)
        </Button>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            onPrintPdf();
            notify('Opened print-ready PDF dialog.');
          }}
        >
          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
          Print / Save PDF
        </Button>
      </div>
    </div>
  );
}
