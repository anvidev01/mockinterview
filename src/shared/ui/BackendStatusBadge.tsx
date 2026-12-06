import { useState } from 'react';
import { Activity } from 'lucide-react';
import { useStudioEngine } from '@/app/StudioEngineProvider';
import { cn } from '@/shared/ui/cn';

interface BackendStatusBadgeProps {
  compact?: boolean;
  className?: string;
}

type ProbeState = 'idle' | 'probing' | 'online' | 'offline';

export function BackendStatusBadge({ compact = false, className }: BackendStatusBadgeProps) {
  const { mode } = useStudioEngine();
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim() ?? '';
  const useMockEngine = import.meta.env.VITE_USE_MOCK_ENGINE;

  const isLiveConfigured =
    mode === 'phase2-live-api' || (Boolean(apiBaseUrl) && useMockEngine !== 'true');

  const [probeState, setProbeState] = useState<ProbeState>('idle');
  const [probeMessage, setProbeMessage] = useState<string | null>(null);

  const healthUrl = apiBaseUrl ? `${apiBaseUrl.replace(/\/+$/, '')}/api/health` : '/api/health';

  const handleProbeHealth = async () => {
    if (probeState === 'probing') return;
    setProbeState('probing');
    setProbeMessage(null);

    try {
      const response = await fetch(healthUrl, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });

      const contentType = response.headers.get('content-type') ?? '';
      if (!response.ok || !contentType.toLowerCase().includes('application/json')) {
        setProbeState('offline');
        setProbeMessage('API offline: continuing in local browser engine');
        return;
      }

      const payload: unknown = await response.json();
      if (payload && typeof payload === 'object') {
        setProbeState('online');
        setProbeMessage('API reachable: /api/health responded');
      } else {
        setProbeState('offline');
        setProbeMessage('API offline: continuing in local browser engine');
      }
    } catch {
      setProbeState('offline');
      setProbeMessage('API offline: continuing in local browser engine');
    }
  };

  const statusLabel = isLiveConfigured ? 'Live API Mode' : 'Local Browser Engine · Phase 1';

  return (
    <div
      className={cn(
        'inline-flex flex-wrap items-center gap-2 font-mono text-[11px]',
        compact ? 'text-[10px]' : 'text-[11px]',
        className
      )}
    >
      <span
        className={cn(
          'inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-0.5',
          isLiveConfigured
            ? 'border-forest/35 bg-forest-soft text-forest'
            : 'border-hairline-strong bg-paper text-ink'
        )}
      >
        <Activity className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>{statusLabel}</span>
      </span>

      <button
        type="button"
        onClick={() => void handleProbeHealth()}
        disabled={probeState === 'probing'}
        className="rounded-[2px] border border-hairline-strong bg-paper px-2 py-0.5 text-muted hover:text-ink hover:border-ink transition-colors disabled:opacity-60 cursor-pointer"
      >
        {probeState === 'probing' ? 'Probing...' : 'Probe /api/health'}
      </button>

      {probeMessage ? (
        <span
          role="status"
          className={cn(
            probeState === 'online' ? 'text-forest' : 'text-amber'
          )}
        >
          {probeMessage}
        </span>
      ) : null}
    </div>
  );
}
