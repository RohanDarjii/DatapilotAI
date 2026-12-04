'use client';

import Link from 'next/link';

import { useI18n } from '@/shared/i18n/i18n-provider';
import { PageContainer } from '@/shared/ui/page-container';
import { Preferences } from '@/shared/ui/preferences';

import { landingText } from '../content/landing-copy';
import { MarketingBrand } from './marketing-brand';

const footerLink =
  'rounded-sm text-sm text-muted hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

export function MarketingFooter() {
  const { locale, t } = useI18n();
  const l = (key: Parameters<typeof landingText>[1]) =>
    landingText(locale, key);

  return (
    <footer className="border-t border-border bg-surface py-10">
      <PageContainer>
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
          <div>
            <MarketingBrand />
            <p className="mt-3 max-w-xs text-sm text-muted">{t('tagline')}</p>
            <p className="mt-3 text-xs text-muted">{t('footerStatus')}</p>
          </div>
          <nav
            aria-label={l('footerProduct')}
            className="flex flex-col items-start gap-3"
          >
            <h2 className="text-xs font-bold tracking-wider text-foreground uppercase">
              {l('footerProduct')}
            </h2>
            <Link href="/#capabilities" className={footerLink}>
              {l('navProduct')}
            </Link>
            <Link href="/#demo" className={footerLink}>
              {l('demoEyebrow')}
            </Link>
            <Link href="/app/" className={footerLink}>
              {t('workspacePreview')}
            </Link>
          </nav>
          <nav
            aria-label={l('footerResources')}
            className="flex flex-col items-start gap-3"
          >
            <h2 className="text-xs font-bold tracking-wider text-foreground uppercase">
              {l('footerResources')}
            </h2>
            <Link href="/#workflow" className={footerLink}>
              {l('workflowTitle')}
            </Link>
            <Link href="/#faq" className={footerLink}>
              {l('faqTitle')}
            </Link>
            <Link href="/help/" className={footerLink}>
              {t('help')}
            </Link>
          </nav>
          <nav
            aria-label={l('footerLegal')}
            className="flex flex-col items-start gap-3"
          >
            <h2 className="text-xs font-bold tracking-wider text-foreground uppercase">
              {l('footerLegal')}
            </h2>
            <Link href="/#privacy" className={footerLink}>
              {l('privacyTitle')}
            </Link>
            <Link href="/privacy/" className={footerLink}>
              {t('privacy')}
            </Link>
          </nav>
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-5 border-t border-border pt-6">
          <p className="text-xs text-muted">© DataPilot AI</p>
          <Preferences compact />
        </div>
      </PageContainer>
    </footer>
  );
}
