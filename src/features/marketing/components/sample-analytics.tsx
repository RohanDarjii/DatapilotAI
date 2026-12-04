'use client';

import { useState } from 'react';

import { useI18n } from '@/shared/i18n/i18n-provider';
import { Badge } from '@/shared/ui/badge';
import { ButtonLink } from '@/shared/ui/button';

import { landingText } from '../content/landing-copy';
import type { LandingKey } from '../content/landing-copy';
import {
  averageMonthlyRevenue,
  monthlyRevenue,
  productRevenue,
  regionalRevenue,
  revenueGrowthPercent,
  totalRevenue,
} from '../content/sample-data';
import type { SamplePoint } from '../content/sample-data';

function currency(locale: 'en' | 'de', value: number) {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(value);
}

function compactCurrency(locale: 'en' | 'de', value: number) {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'EUR',
    notation: 'compact',
    maximumFractionDigits: 0,
  }).format(value);
}

function SampleBarChart({
  points,
  compact = false,
}: {
  points: SamplePoint[];
  compact?: boolean;
}) {
  const { locale } = useI18n();
  const max = Math.max(...points.map((point) => point.value));
  const summary = points
    .map(
      (point) =>
        `${landingText(locale, point.label)}: ${currency(locale, point.value)}`,
    )
    .join(', ');

  return (
    <div role="img" aria-label={summary}>
      <div
        aria-hidden="true"
        className={`flex items-end gap-2 border-b border-border sm:gap-3 ${compact ? 'h-28' : 'h-44'}`}
      >
        {points.map((point, index) => (
          <div
            key={point.label}
            className="flex h-full min-w-0 flex-1 flex-col justify-end gap-1"
          >
            <span className="truncate text-center text-[10px] font-semibold text-muted tabular-nums sm:text-xs">
              {compactCurrency(locale, point.value)}
            </span>
            <div
              className={`min-h-3 rounded-t-md ${index === points.length - 1 ? 'bg-primary' : 'bg-[var(--app-chart-muted)]'}`}
              style={{
                height: `${Math.round((point.value / max) * (compact ? 72 : 80))}%`,
              }}
            />
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="mt-2 flex gap-2 sm:gap-3">
        {points.map((point) => (
          <span
            key={point.label}
            className="min-w-0 flex-1 truncate text-center text-[10px] font-semibold text-muted sm:text-xs"
          >
            {landingText(locale, point.label)}
          </span>
        ))}
      </div>
    </div>
  );
}

const previewNavigation: LandingKey[] = [
  'sampleOverview',
  'sampleDataset',
  'sampleAnalyst',
  'sampleCleaning',
  'sampleSql',
  'sampleCharts',
];

export function SampleDashboard() {
  const { locale, t } = useI18n();
  const l = (key: LandingKey) => landingText(locale, key);
  const growth = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(revenueGrowthPercent);

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface text-foreground shadow-[0_12px_32px_-8px_rgba(25,36,59,0.12)]">
      <div className="flex h-10 items-center justify-between gap-2 border-b border-border bg-surface-soft px-4 text-xs text-muted">
        <div aria-hidden="true" className="flex gap-1">
          <span className="h-2 w-2 rounded-full bg-border" />
          <span className="h-2 w-2 rounded-full bg-border" />
          <span className="h-2 w-2 rounded-full bg-border" />
        </div>
        <span className="hidden truncate font-mono sm:block">
          workspace / {l('sampleFile')}
        </span>
        <span className="rounded border border-border bg-surface px-2 py-1 text-[10px] font-semibold">
          {l('sampleShort')}
        </span>
      </div>
      <div className="grid sm:grid-cols-[145px_1fr]">
        <div className="hidden flex-col bg-[#19243b] p-4 text-[#cbd4e4] sm:flex">
          <p className="mb-4 text-[10px] font-bold tracking-widest text-[#a5b4fc] uppercase">
            {l('sampleWorkspace')}
          </p>
          <div className="space-y-1">
            {previewNavigation.map((key, index) => (
              <span
                key={key}
                className={`block rounded-md px-2 py-1.5 text-[11px] font-medium ${index === 0 ? 'bg-[#4f46b5] text-white' : ''}`}
              >
                {l(key)}
              </span>
            ))}
          </div>
          <p className="mt-auto border-t border-white/15 pt-3 text-[10px]">
            {l('sampleLocal')}
          </p>
        </div>
        <div className="min-w-0 space-y-4 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-md border border-border bg-surface-soft px-2 py-1 font-mono text-[10px] sm:text-xs">
              {l('sampleFile')}
            </span>
            <Badge className="shrink-0 rounded-md px-2 py-1 text-[10px]">
              {t('preview')}
            </Badge>
          </div>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-3">
            <div className="rounded-lg border border-border p-2.5">
              <p className="text-[10px] font-semibold text-muted">
                {l('sampleRevenue')}
              </p>
              <p className="mt-1 text-lg font-bold tabular-nums sm:text-xl">
                {currency(locale, totalRevenue)}
              </p>
            </div>
            <div className="rounded-lg border border-border p-2.5">
              <p className="text-[10px] font-semibold text-muted">
                {l('sampleGrowth')}
              </p>
              <p className="mt-1 text-lg font-bold text-[var(--app-positive)] tabular-nums sm:text-xl">
                +{growth}%
              </p>
            </div>
            <div className="hidden rounded-lg border border-border p-2.5 lg:block">
              <p className="text-[10px] font-semibold text-muted">
                {l('sampleAverage')}
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums">
                {currency(locale, averageMonthlyRevenue)}
              </p>
            </div>
          </div>
          <div className="rounded-lg border border-border p-3 sm:p-4">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <p className="font-semibold">{l('sampleMonthly')}</p>
              <p className="text-muted">{l('samplePeak')}</p>
            </div>
            <SampleBarChart points={monthlyRevenue} compact />
          </div>
          <div className="rounded-lg border border-border bg-accent p-3 text-[11px] leading-5 text-accent-foreground">
            <p className="font-semibold">“{l('samplePrompt')}”</p>
            <p>{l('sampleFinding')}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

type ScenarioId = 'revenue' | 'region' | 'product';

const scenarios: Record<
  ScenarioId,
  {
    question: LandingKey;
    title: LandingKey;
    body: LandingKey;
    points: SamplePoint[];
  }
> = {
  revenue: {
    question: 'demoQuestionRevenue',
    title: 'demoRevenueTitle',
    body: 'demoRevenueBody',
    points: monthlyRevenue,
  },
  region: {
    question: 'demoQuestionRegion',
    title: 'demoRegionTitle',
    body: 'demoRegionBody',
    points: regionalRevenue,
  },
  product: {
    question: 'demoQuestionProduct',
    title: 'demoProductTitle',
    body: 'demoProductBody',
    points: productRevenue,
  },
};

export function SampleDemo() {
  const { locale } = useI18n();
  const l = (key: LandingKey) => landingText(locale, key);
  const [selected, setSelected] = useState<ScenarioId>('revenue');
  const scenario = scenarios[selected];

  return (
    <div className="rounded-2xl border border-border bg-surface-soft p-4 sm:p-6">
      <div className="grid gap-5 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-surface p-4">
            <div className="flex items-center justify-between gap-2 border-b border-border pb-3 text-xs font-semibold">
              <span className="font-mono">{l('sampleFile')}</span>
              <span className="text-muted">{l('sampleShort')}</span>
            </div>
            <table className="mt-3 w-full text-left text-xs tabular-nums">
              <caption className="sr-only">{l('sampleMonthly')}</caption>
              <thead className="text-muted">
                <tr>
                  <th scope="col" className="pb-2 font-semibold">
                    {l('demoTableName')}
                  </th>
                  <th scope="col" className="pb-2 text-right font-semibold">
                    {l('demoTableValue')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {monthlyRevenue.map((point) => (
                  <tr key={point.label} className="border-t border-border">
                    <th scope="row" className="py-1.5 font-medium">
                      {l(point.label)}
                    </th>
                    <td className="py-1.5 text-right">
                      {currency(locale, point.value)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div>
            <p className="mb-2 text-xs font-bold tracking-wide text-muted uppercase">
              {l('demoSelect')}
            </p>
            <div className="space-y-2">
              {(Object.keys(scenarios) as ScenarioId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={selected === id}
                  onClick={() => setSelected(id)}
                  className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${selected === id ? 'border-primary bg-accent text-accent-foreground' : 'border-border bg-surface text-foreground hover:bg-surface-soft'}`}
                >
                  <span>{l(scenarios[id].question)}</span>
                  <span aria-hidden="true">→</span>
                </button>
              ))}
            </div>
          </div>
        </div>
        <div
          aria-live="polite"
          className="min-w-0 rounded-xl border border-border bg-surface p-4 sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border pb-4">
            <div>
              <p className="text-xs font-bold tracking-wider text-primary uppercase">
                {l('demoResult')}
              </p>
              <h3 className="mt-2 font-display text-xl font-bold sm:text-2xl">
                {l(scenario.title)}
              </h3>
            </div>
            <Badge className="rounded-md">{l('sampleShort')}</Badge>
          </div>
          <div className="mt-6">
            <SampleBarChart points={scenario.points} />
          </div>
          <div className="mt-6 rounded-lg border border-border bg-surface-soft p-4">
            <p className="text-sm leading-6">{l(scenario.body)}</p>
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer font-semibold text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                {l('demoBreakdown')}
              </summary>
              <table className="mt-3 w-full text-left text-xs tabular-nums">
                <caption className="sr-only">{l('demoBreakdown')}</caption>
                <thead>
                  <tr>
                    <th scope="col" className="pb-2">
                      {l('demoTableName')}
                    </th>
                    <th scope="col" className="pb-2 text-right">
                      {l('demoTableValue')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {scenario.points.map((point) => (
                    <tr key={point.label} className="border-t border-border">
                      <th scope="row" className="py-1.5 font-medium">
                        {l(point.label)}
                      </th>
                      <td className="py-1.5 text-right">
                        {currency(locale, point.value)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </div>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-surface p-4 text-sm text-muted">
        <p className="max-w-3xl">{l('demoDisclaimer')}</p>
        <ButtonLink href="/app/" size="sm" className="shrink-0">
          {l('demoCta')}
        </ButtonLink>
      </div>
    </div>
  );
}
