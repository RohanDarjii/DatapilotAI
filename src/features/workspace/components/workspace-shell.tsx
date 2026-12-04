import Link from 'next/link';
import type { ReactNode } from 'react';

import { PageContainer } from '@/shared/ui/page-container';

export function WorkspaceShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <PageContainer>
          <nav
            className="flex h-16 items-center justify-between"
            aria-label="Workspace"
          >
            <Link href="/" className="font-semibold tracking-tight">
              DataPilot AI
            </Link>
            <span className="text-sm text-slate-500">Workspace foundation</span>
          </nav>
        </PageContainer>
      </header>
      <main id="main-content">
        <PageContainer>
          <div className="py-10">{children}</div>
        </PageContainer>
      </main>
    </div>
  );
}
