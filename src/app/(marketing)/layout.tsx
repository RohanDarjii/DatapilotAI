import type { ReactNode } from 'react';

import { MarketingHeader } from '@/features/marketing/components/marketing-header';

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <MarketingHeader />
      <main id="main-content">{children}</main>
    </div>
  );
}
