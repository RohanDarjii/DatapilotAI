import Link from 'next/link';

import { PageContainer } from '@/shared/ui/page-container';

export function MarketingHeader() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <PageContainer>
        <nav
          className="flex h-16 items-center justify-between"
          aria-label="Primary"
        >
          <Link href="/" className="font-semibold tracking-tight">
            DataPilot AI
          </Link>
          <Link
            href="/app/"
            className="text-sm font-medium text-slate-700 hover:text-slate-950"
          >
            Workspace foundation
          </Link>
        </nav>
      </PageContainer>
    </header>
  );
}
