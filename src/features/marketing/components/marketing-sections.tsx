'use client';

import Link from 'next/link';
import { useState } from 'react';

import { useI18n } from '@/shared/i18n/i18n-provider';
import { Badge } from '@/shared/ui/badge';
import { ButtonLink } from '@/shared/ui/button';
import { PageContainer } from '@/shared/ui/page-container';

import { landingText } from '../content/landing-copy';
import type { LandingKey } from '../content/landing-copy';
import { SectionIntro } from './section-intro';

function useLandingText() {
  const { locale, t } = useI18n();
  return { l: (key: LandingKey) => landingText(locale, key), t };
}

function CapabilityVisual({
  index,
  l,
}: {
  index: number;
  l: (key: LandingKey) => string;
}) {
  if (index === 0) {
    return (
      <div className="mt-7 rounded-lg border border-border bg-surface-soft p-3 text-xs">
        <p className="rounded-md border border-border bg-surface px-3 py-2">
          “{l('capabilityExampleAsk')}”
        </p>
        <div className="mt-3 flex items-end justify-between gap-3">
          <div>
            <p className="text-muted">{l('demoResult')}</p>
            <p className="mt-1 font-semibold">{l('capabilityExampleResult')}</p>
          </div>
          <div aria-hidden="true" className="flex h-9 items-end gap-1">
            <span className="h-9 w-3 rounded-t bg-primary" />
            <span className="h-6 w-3 rounded-t bg-[var(--app-chart-muted)]" />
            <span className="h-4 w-3 rounded-t bg-[var(--app-chart-muted)]" />
          </div>
        </div>
      </div>
    );
  }
  if (index === 1) {
    return (
      <div className="mt-7 rounded-lg border border-border bg-surface-soft p-3 text-xs">
        <div className="flex items-center justify-between gap-2">
          <p className="font-semibold">{l('capabilityQuality')}</p>
          <Badge className="rounded-md px-2 py-0.5">{l('futureNote')}</Badge>
        </div>
        <p className="mt-3 rounded-md border border-border bg-surface px-3 py-3 text-muted">
          {l('capabilityQualityRows')}
        </p>
      </div>
    );
  }
  if (index === 2) {
    return (
      <div className="mt-7 rounded-lg border border-border bg-surface-soft p-3 text-xs">
        <p className="mb-3 font-semibold">{l('capabilityChart')}</p>
        {[88, 72, 53].map((width, bar) => (
          <div key={bar} className="mb-2 flex items-center gap-3">
            <span className="w-3 text-muted">
              {String.fromCharCode(65 + bar)}
            </span>
            <div className="h-2 flex-1 rounded-full bg-border">
              <div
                className={`h-2 rounded-full ${bar === 0 ? 'bg-primary' : 'bg-[var(--app-chart-muted)]'}`}
                style={{ width: `${width}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="mt-7 overflow-hidden rounded-lg border border-[#324057] bg-[#19243b] font-mono text-xs text-[#cbd4e4]">
      <p className="border-b border-white/10 px-3 py-2 text-[#a5b4fc]">
        sql_studio.sql
      </p>
      <pre className="overflow-x-auto px-3 py-4 leading-6">
        <code>
          {l('capabilitySqlLine')}
          {'\nFROM sales_data\nGROUP BY region;'}
        </code>
      </pre>
    </div>
  );
}

const capabilities: { title: LandingKey; body: LandingKey }[] = [
  { title: 'capabilityAsk', body: 'capabilityAskBody' },
  { title: 'capabilityClean', body: 'capabilityCleanBody' },
  { title: 'capabilityVisualize', body: 'capabilityVisualizeBody' },
  { title: 'capabilitySql', body: 'capabilitySqlBody' },
];

export function CapabilitiesSection() {
  const { l, t } = useLandingText();
  return (
    <section
      id="capabilities"
      className="scroll-mt-20 border-y border-border bg-surface-soft py-16 sm:py-24"
    >
      <PageContainer>
        <SectionIntro
          eyebrow={l('capabilitiesEyebrow')}
          title={l('capabilitiesTitle')}
          lead={l('capabilitiesLead')}
        />
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {capabilities.map((item, index) => (
            <article
              key={item.title}
              className="flex flex-col rounded-2xl border border-border bg-surface p-6 sm:p-8"
            >
              <p className="text-xs font-bold tracking-wider text-primary uppercase">
                {String(index + 1).padStart(2, '0')} · {t('planned')}
              </p>
              <h3 className="mt-3 font-display text-xl font-bold">
                {l(item.title)}
              </h3>
              <p className="mt-2 text-sm leading-6 text-muted">
                {l(item.body)}
              </p>
              <div className="mt-auto">
                <CapabilityVisual index={index} l={l} />
              </div>
            </article>
          ))}
        </div>
      </PageContainer>
    </section>
  );
}

const workflow: { title: LandingKey; body: LandingKey; visual: LandingKey }[] =
  [
    {
      title: 'workflowImport',
      body: 'workflowImportBody',
      visual: 'sampleFile',
    },
    {
      title: 'workflowExplore',
      body: 'workflowExploreBody',
      visual: 'demoQuestionRegion',
    },
    {
      title: 'workflowAct',
      body: 'workflowActBody',
      visual: 'capabilityExampleResult',
    },
  ];

export function WorkflowSection() {
  const { l } = useLandingText();
  return (
    <section id="workflow" className="scroll-mt-20 bg-surface py-16 sm:py-24">
      <PageContainer>
        <SectionIntro title={l('workflowTitle')} lead={l('workflowLead')} />
        <div className="mt-10 grid gap-5 lg:grid-cols-3">
          {workflow.map((item, index) => (
            <article
              key={item.title}
              className="rounded-2xl border border-border bg-surface-soft p-6"
            >
              <p className="text-xs font-bold tracking-wider text-primary uppercase">
                {l('workflowStep')} {String(index + 1).padStart(2, '0')}
              </p>
              <h3 className="mt-4 font-display text-xl font-bold">
                {l(item.title)}
              </h3>
              <p className="mt-2 min-h-18 text-sm leading-6 text-muted">
                {l(item.body)}
              </p>
              <div className="mt-6 rounded-lg border border-border bg-surface px-4 py-4 text-sm font-medium">
                <span className="mr-2 text-primary" aria-hidden="true">
                  {['▣', '◇', '▥'][index]}
                </span>
                {l(item.visual)}
              </div>
            </article>
          ))}
        </div>
      </PageContainer>
    </section>
  );
}

const privacyPillars: { title: LandingKey; body: LandingKey }[] = [
  { title: 'privacyLocalTitle', body: 'privacyLocalBody' },
  { title: 'privacyWorkspaceTitle', body: 'privacyWorkspaceBody' },
  { title: 'privacyFlexTitle', body: 'privacyFlexBody' },
];

export function PrivacySection() {
  const { l } = useLandingText();
  return (
    <section
      id="privacy"
      className="scroll-mt-20 bg-[#19243b] py-16 text-white sm:py-24"
    >
      <PageContainer>
        <div className="grid items-center gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-xs font-bold tracking-widest text-[#a5b4fc] uppercase">
              {l('privacyEyebrow')}
            </p>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              {l('privacyTitle')}
            </h2>
            <p className="mt-4 max-w-xl leading-7 text-[#c5cee0]">
              {l('privacyLead')}
            </p>
            <Link
              href="/privacy/"
              className="mt-6 inline-block rounded-sm text-sm font-semibold text-[#a5b4fc] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a5b4fc]"
            >
              {l('privacyLearn')} →
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-[1.5fr_1fr]">
            <div className="rounded-2xl border border-[#8a98ca] bg-[#101827] p-5">
              <p className="border-b border-white/15 pb-3 text-sm font-semibold">
                {l('privacyDevice')}
              </p>
              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                {(
                  [
                    'privacyStorage',
                    'privacyAi',
                    'privacyCalculations',
                  ] as LandingKey[]
                ).map((key) => (
                  <span
                    key={key}
                    className="rounded-lg border border-white/10 bg-[#24324c] p-3 text-xs font-medium leading-5"
                  >
                    {l(key)}
                  </span>
                ))}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#24324c] p-5">
              <p className="text-sm font-semibold">{l('privacyCloud')}</p>
              <p className="mt-4 text-xs leading-6 text-[#c5cee0]">
                {l('privacyAuth')}
                <br />
                {l('privacyOrg')}
              </p>
              <p className="mt-5 text-xs font-semibold text-[#a5b4fc]">
                {l('privacyNoRaw')}
              </p>
            </div>
          </div>
        </div>
        <div className="mt-12 grid gap-8 border-t border-white/15 pt-8 md:grid-cols-3">
          {privacyPillars.map((item) => (
            <div key={item.title}>
              <h3 className="font-semibold">{l(item.title)}</h3>
              <p className="mt-2 text-sm leading-6 text-[#c5cee0]">
                {l(item.body)}
              </p>
            </div>
          ))}
        </div>
      </PageContainer>
    </section>
  );
}

const audiences = [
  {
    id: 'business',
    label: 'audienceBusiness',
    title: 'audienceBusinessTitle',
    body: 'audienceBusinessBody',
    question: 'audienceBusinessQuestion',
  },
  {
    id: 'analysts',
    label: 'audienceAnalysts',
    title: 'audienceAnalystsTitle',
    body: 'audienceAnalystsBody',
    question: 'audienceAnalystsQuestion',
  },
  {
    id: 'research',
    label: 'audienceResearch',
    title: 'audienceResearchTitle',
    body: 'audienceResearchBody',
    question: 'audienceResearchQuestion',
  },
  {
    id: 'education',
    label: 'audienceEducation',
    title: 'audienceEducationTitle',
    body: 'audienceEducationBody',
    question: 'audienceEducationQuestion',
  },
] as const;

const future: LandingKey[] = [
  'futureDashboards',
  'futureForecasts',
  'futureMl',
  'futureReports',
];

export function AudienceSection() {
  const { l, t } = useLandingText();
  const [audience, setAudience] =
    useState<(typeof audiences)[number]['id']>('business');
  const active = audiences.find((item) => item.id === audience) ?? audiences[0];
  return (
    <section id="solutions" className="scroll-mt-20 bg-surface py-16 sm:py-24">
      <PageContainer>
        <SectionIntro title={l('audienceTitle')} lead={l('audienceLead')} />
        <div className="mt-8 flex gap-2 overflow-x-auto border-b border-border pb-2">
          {audiences.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={audience === item.id}
              onClick={() => setAudience(item.id)}
              className={`shrink-0 rounded-lg px-4 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${audience === item.id ? 'bg-[#19243b] text-white' : 'text-muted hover:bg-surface-soft'}`}
            >
              {l(item.label)}
            </button>
          ))}
        </div>
        <div
          aria-live="polite"
          className="mt-5 grid gap-6 rounded-2xl border border-border bg-surface-soft p-6 sm:p-8 lg:grid-cols-[1fr_0.7fr] lg:items-center"
        >
          <div>
            <p className="text-xs font-bold tracking-wider text-primary uppercase">
              {l(active.label)}
            </p>
            <h3 className="mt-3 font-display text-xl font-bold sm:text-2xl">
              {l(active.title)}
            </h3>
            <p className="mt-3 text-sm leading-6 text-muted">
              {l(active.body)}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-5 text-sm">
            <p className="text-xs font-bold tracking-wider text-muted uppercase">
              {l('audienceExample')}
            </p>
            <p className="mt-3 font-medium">“{l(active.question)}”</p>
            <Badge className="mt-4 rounded-md">{t('planned')}</Badge>
          </div>
        </div>
        <div className="mt-12 border-t border-border pt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-display text-xl font-bold">
              {l('futureTitle')}
            </h3>
            <p className="text-xs font-semibold text-muted">
              {l('futureNote')}
            </p>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {future.map((key) => (
              <div
                key={key}
                className="rounded-lg border border-border bg-surface-soft p-4"
              >
                <p className="text-xs font-semibold text-primary">
                  {t('planned')}
                </p>
                <p className="mt-2 text-sm font-semibold">{l(key)}</p>
              </div>
            ))}
          </div>
        </div>
      </PageContainer>
    </section>
  );
}

const faqs: { question: LandingKey; answer: LandingKey }[] = [
  { question: 'faqOneQ', answer: 'faqOneA' },
  { question: 'faqTwoQ', answer: 'faqTwoA' },
  { question: 'faqThreeQ', answer: 'faqThreeA' },
  { question: 'faqFourQ', answer: 'faqFourA' },
  { question: 'faqFiveQ', answer: 'faqFiveA' },
  { question: 'faqSixQ', answer: 'faqSixA' },
];

export function FreeAndFaqSection() {
  const { l } = useLandingText();
  return (
    <section className="bg-[var(--app-lavender)] py-16 sm:py-24">
      <PageContainer>
        <div className="grid gap-8 rounded-2xl border border-border bg-surface p-6 sm:p-10 lg:grid-cols-[1fr_0.7fr] lg:items-center">
          <div>
            <p className="text-xs font-bold tracking-widest text-primary uppercase">
              {l('freeEyebrow')}
            </p>
            <h2 className="mt-4 max-w-2xl font-display text-3xl font-bold tracking-tight sm:text-4xl">
              {l('freeTitle')}
            </h2>
            <p className="mt-4 max-w-2xl leading-7 text-muted">
              {l('freeLead')}
            </p>
            <ButtonLink href="/register/" className="mt-6">
              {l('heroPrimary')}
            </ButtonLink>
            <p className="mt-4 text-xs leading-5 text-muted">{l('freeNote')}</p>
          </div>
          <div className="rounded-xl border border-border bg-surface-soft p-6">
            <h3 className="font-semibold">{l('freeIncludes')}</h3>
            <ul className="mt-4 space-y-3 text-sm">
              {(
                [
                  'freeItemOne',
                  'freeItemTwo',
                  'freeItemThree',
                  'freeItemFour',
                ] as LandingKey[]
              ).map((key) => (
                <li key={key} className="flex gap-2">
                  <span className="font-bold text-primary" aria-hidden="true">
                    ✓
                  </span>
                  {l(key)}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div id="faq" className="scroll-mt-20 pt-16 sm:pt-24">
          <SectionIntro title={l('faqTitle')} centered />
          <div className="mx-auto mt-8 max-w-3xl overflow-hidden rounded-2xl border border-border bg-surface">
            {faqs.map((item, index) => (
              <details
                key={item.question}
                className="group border-b border-border last:border-b-0"
                open={index === 0}
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary sm:px-6 [&::-webkit-details-marker]:hidden">
                  {l(item.question)}
                  <span
                    aria-hidden="true"
                    className="text-lg text-muted group-open:rotate-180"
                  >
                    ⌄
                  </span>
                </summary>
                <p className="px-5 pb-5 text-sm leading-6 text-muted sm:px-6">
                  {l(item.answer)}
                </p>
              </details>
            ))}
          </div>
        </div>
      </PageContainer>
    </section>
  );
}

export function ClosingSection() {
  const { l } = useLandingText();
  return (
    <section className="bg-[#19243b] py-16 text-center text-white sm:py-20">
      <PageContainer>
        <h2 className="font-display text-3xl font-bold sm:text-4xl">
          {l('finalTitle')}
        </h2>
        <p className="mx-auto mt-4 max-w-2xl leading-7 text-[#c5cee0]">
          {l('finalLead')}
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <ButtonLink href="/register/">{l('heroPrimary')}</ButtonLink>
          <ButtonLink
            href="/#demo"
            variant="secondary"
            className="border-white/30 bg-transparent text-white hover:bg-white/10"
          >
            {l('heroSecondary')}
          </ButtonLink>
        </div>
      </PageContainer>
    </section>
  );
}
