import type { ReactNode } from 'react';

import { MarketingFooter } from '@/features/marketing/components/marketing-footer';
import { MarketingHeader } from '@/features/marketing/components/marketing-header';
import { SkipLink } from '@/shared/ui/skip-link';

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <SkipLink />
      <MarketingHeader />
      <main id="main-content">{children}</main>
      <MarketingFooter />
    </div>
  );
}
