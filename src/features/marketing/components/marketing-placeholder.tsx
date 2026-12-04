'use client';

import { useI18n } from '@/shared/i18n/i18n-provider';
import type { MessageKey } from '@/shared/i18n/messages';
import { Badge } from '@/shared/ui/badge';
import { ButtonLink } from '@/shared/ui/button';
import { PageContainer } from '@/shared/ui/page-container';

export function MarketingPlaceholder({
  title,
  body,
}: {
  title: MessageKey;
  body: MessageKey;
}) {
  const { t } = useI18n();
  return (
    <PageContainer>
      <section className="max-w-2xl py-20 sm:py-28">
        <Badge>{t('preview')}</Badge>
        <h1 className="mt-6 font-display text-4xl font-extrabold tracking-tight">
          {t(title)}
        </h1>
        <p className="mt-5 text-lg leading-8 text-muted">{t(body)}</p>
        <ButtonLink href="/" variant="secondary" className="mt-8">
          {t('backHome')}
        </ButtonLink>
      </section>
    </PageContainer>
  );
}
