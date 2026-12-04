'use client';

import { useI18n } from '@/shared/i18n/i18n-provider';

export function SkipLink() {
  const { t } = useI18n();
  return (
    <a
      href="#main-content"
      className="sr-only fixed top-3 left-3 z-50 rounded-lg bg-primary px-4 py-2 font-semibold text-primary-foreground focus:not-sr-only"
    >
      {t('skipContent')}
    </a>
  );
}
