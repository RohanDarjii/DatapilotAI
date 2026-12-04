'use client';

import { useI18n } from '@/shared/i18n/i18n-provider';
import { Button } from '@/shared/ui/button';
import { ErrorState } from '@/shared/ui/states';

export default function WorkspaceError({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  const { t } = useI18n();
  return (
    <div className="space-y-4">
      <ErrorState title={t('errorTitle')} description={t('errorBody')} />
      <Button onClick={reset}>{t('retry')}</Button>
    </div>
  );
}
