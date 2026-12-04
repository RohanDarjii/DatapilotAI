'use client';

import { useI18n } from '@/shared/i18n/i18n-provider';
import { ButtonLink } from '@/shared/ui/button';
import { PageContainer } from '@/shared/ui/page-container';

import { landingText } from '../content/landing-copy';
import type { LandingKey } from '../content/landing-copy';
import {
  AudienceSection,
  CapabilitiesSection,
  ClosingSection,
  FreeAndFaqSection,
  PrivacySection,
  WorkflowSection,
} from './marketing-sections';
import { SampleDashboard, SampleDemo } from './sample-analytics';
import { SectionIntro } from './section-intro';

export function MarketingHome() {
  const { locale } = useI18n();
  const l = (key: LandingKey) => landingText(locale, key);

  return (
    <>
      <section
        id="top"
        className="analytical-grid border-b border-border bg-surface-soft"
      >
        <PageContainer>
          <div className="grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-[0.85fr_1.15fr] lg:gap-10 lg:py-24">
            <div>
              <p className="text-xs font-bold tracking-widest text-primary uppercase">
                {l('heroEyebrow')}
              </p>
              <h1 className="mt-6 font-display text-[2.4rem] leading-[1.13] font-bold tracking-tight text-foreground sm:text-5xl lg:text-[4rem]">
                {l('heroLineOne')}{' '}
                <span className="text-primary">{l('heroLineTwo')}</span>
              </h1>
              <p className="mt-6 max-w-xl text-base leading-7 text-muted sm:text-lg sm:leading-8">
                {l('heroLead')}
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <ButtonLink href="/register/" className="sm:self-start">
                  {l('heroPrimary')}
                </ButtonLink>
                <ButtonLink
                  href="/#demo"
                  variant="secondary"
                  className="sm:self-start"
                >
                  {l('heroSecondary')}
                </ButtonLink>
              </div>
              <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
                <span>◇ {l('heroLocal')}</span>
                <span>⌘ {l('heroNoCode')}</span>
              </div>
            </div>
            <SampleDashboard />
          </div>
        </PageContainer>
      </section>

      <section id="demo" className="scroll-mt-20 bg-surface py-16 sm:py-24">
        <PageContainer>
          <SectionIntro
            eyebrow={l('demoEyebrow')}
            title={l('demoTitle')}
            lead={l('demoLead')}
          />
          <div className="mt-10">
            <SampleDemo />
          </div>
        </PageContainer>
      </section>

      <CapabilitiesSection />
      <WorkflowSection />
      <PrivacySection />
      <AudienceSection />
      <FreeAndFaqSection />
      <ClosingSection />
    </>
  );
}
