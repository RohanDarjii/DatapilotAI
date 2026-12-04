import type { LandingKey } from './landing-copy';

export type SamplePoint = { label: LandingKey; value: number };

export const monthlyRevenue: SamplePoint[] = [
  { label: 'monthJun', value: 58_000 },
  { label: 'monthJul', value: 62_000 },
  { label: 'monthAug', value: 54_000 },
  { label: 'monthSep', value: 71_000 },
  { label: 'monthOct', value: 76_000 },
  { label: 'monthNov', value: 84_000 },
];

export const regionalRevenue: SamplePoint[] = [
  { label: 'regionGermany', value: 168_000 },
  { label: 'regionFrance', value: 112_000 },
  { label: 'regionItaly', value: 75_000 },
  { label: 'categoryOther', value: 50_000 },
];

export const productRevenue: SamplePoint[] = [
  { label: 'productA', value: 142_000 },
  { label: 'productB', value: 118_000 },
  { label: 'productC', value: 86_000 },
  { label: 'categoryOther', value: 59_000 },
];

export const totalRevenue = monthlyRevenue.reduce(
  (sum, point) => sum + point.value,
  0,
);
export const averageMonthlyRevenue = totalRevenue / monthlyRevenue.length;
export const revenueGrowthPercent =
  ((monthlyRevenue[monthlyRevenue.length - 1].value - monthlyRevenue[0].value) /
    monthlyRevenue[0].value) *
  100;
