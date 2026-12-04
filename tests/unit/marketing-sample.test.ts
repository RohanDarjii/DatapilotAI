import { describe, expect, it } from 'vitest';

import { landingCopy } from '../../src/features/marketing/content/landing-copy';
import {
  averageMonthlyRevenue,
  monthlyRevenue,
  productRevenue,
  regionalRevenue,
  revenueGrowthPercent,
  totalRevenue,
} from '../../src/features/marketing/content/sample-data';

describe('landing sample', () => {
  it('keeps German landing copy complete', () => {
    expect(Object.keys(landingCopy.de).sort()).toEqual(
      Object.keys(landingCopy.en).sort(),
    );
    expect(
      Object.values(landingCopy.de).every((value) => value.trim().length > 0),
    ).toBe(true);
  });

  it('keeps every synthetic breakdown consistent with the displayed totals', () => {
    expect(totalRevenue).toBe(405_000);
    expect(averageMonthlyRevenue).toBe(67_500);
    expect(revenueGrowthPercent).toBeCloseTo(44.8, 1);
    for (const points of [monthlyRevenue, regionalRevenue, productRevenue]) {
      expect(points.reduce((sum, point) => sum + point.value, 0)).toBe(
        totalRevenue,
      );
    }
  });
});
