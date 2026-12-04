'use client';

import { useI18n } from '@/shared/i18n/i18n-provider';
import type { Locale } from '@/shared/i18n/messages';
import { useTheme } from '@/shared/theme/theme-provider';
import type { ThemePreference } from '@/shared/theme/theme-provider';

const selectClasses =
  'min-h-9 rounded-lg border border-border bg-surface px-2 text-xs font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

export function Preferences({ compact = false }: { compact?: boolean }) {
  const { locale, setLocale, t } = useI18n();
  const { theme, setTheme } = useTheme();
  return (
    <div className={`flex ${compact ? 'flex-wrap' : 'flex-col'} gap-3`}>
      <label className="flex items-center gap-2 text-xs font-medium text-muted">
        <span>{t('language')}</span>
        <select
          value={locale}
          onChange={(event) => setLocale(event.target.value as Locale)}
          className={selectClasses}
        >
          <option value="en">EN</option>
          <option value="de">DE</option>
        </select>
      </label>
      <label className="flex items-center gap-2 text-xs font-medium text-muted">
        <span>{t('theme')}</span>
        <select
          value={theme}
          onChange={(event) => setTheme(event.target.value as ThemePreference)}
          className={selectClasses}
        >
          <option value="system">{t('themeSystem')}</option>
          <option value="light">{t('themeLight')}</option>
          <option value="dark">{t('themeDark')}</option>
        </select>
      </label>
    </div>
  );
}
