import type { ReactNode } from 'react';
import { SiteHeader } from '@/shared/layout/SiteHeader';
import { SiteFooter } from '@/shared/layout/SiteFooter';

interface PageShellProps {
  children: ReactNode;
}

export function PageShell({ children }: PageShellProps) {
  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
