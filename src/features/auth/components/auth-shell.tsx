'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';

import { useI18n } from '@/shared/i18n/i18n-provider';
import { PageContainer } from '@/shared/ui/page-container';
import { Preferences } from '@/shared/ui/preferences';
import { SkipLink } from '@/shared/ui/skip-link';

export function AuthShell({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="min-h-screen bg-background">
      <SkipLink />
      <header className="border-b border-border bg-surface">
        <PageContainer>
          <div className="flex min-h-17 flex-wrap items-center justify-between gap-3 py-3">
            <Link
              href="/"
              className="font-display text-lg font-extrabold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {t('brand')}
            </Link>
            <Preferences compact />
          </div>
        </PageContainer>
      </header>
      <main id="main-content" className="px-5 py-14 sm:py-20">
        <div className="mx-auto max-w-md">{children}</div>
      </main>
    </div>
  );
}
