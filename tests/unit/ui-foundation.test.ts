import { describe, expect, it } from 'vitest';

import { parseLocale } from '../../src/shared/i18n/i18n-provider';
import { de, en, translate } from '../../src/shared/i18n/messages';
import { parseThemePreference } from '../../src/shared/theme/theme-provider';

describe('UI preferences and translations', () => {
  it('provides a nonempty German translation for every English key', () => {
    expect(Object.keys(de).sort()).toEqual(Object.keys(en).sort());
    expect(Object.values(de).every((value) => value.trim().length > 0)).toBe(
      true,
    );
  });

  it('falls back to English and system theme for unknown stored values', () => {
    expect(parseLocale('fr')).toBe('en');
    expect(parseThemePreference('unknown')).toBe('system');
  });

  it('returns the selected locale string', () => {
    expect(translate('de', 'tagline')).toBe(
      'Verwandle deine Daten in Entscheidungen.',
    );
  });
});
