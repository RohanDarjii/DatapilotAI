'use client';

import { useI18n } from '@/shared/i18n/i18n-provider';
import { Badge } from '@/shared/ui/badge';
import { Card } from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/states';

export function WorkspaceOverview() {
  const { t } = useI18n();
  return (
    <div className="space-y-8">
      <div>
        <Badge>{t('workspaceEyebrow')}</Badge>
        <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
          {t('workspaceTitle')}
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-muted sm:text-base">
          {t('workspaceLead')}
        </p>
      </div>
      <div className="grid gap-4 xl:grid-cols-[1.4fr_0.6fr]">
        <EmptyState
          title={t('emptyProjectsTitle')}
          description={t('emptyProjectsBody')}
        />
        <Card>
          <h2 className="font-display text-lg font-bold">{t('statusTitle')}</h2>
          <p className="mt-3 text-sm leading-7 text-muted">{t('statusBody')}</p>
        </Card>
      </div>
      <Card className="border-primary/30 bg-accent">
        <h2 className="font-display text-lg font-bold text-accent-foreground">
          {t('accessTitle')}
        </h2>
        <p className="mt-2 text-sm leading-7 text-accent-foreground">
          {t('accessBody')}
        </p>
      </Card>
    </div>
  );
}
