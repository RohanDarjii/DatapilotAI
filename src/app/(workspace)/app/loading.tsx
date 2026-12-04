'use client';

import { useI18n } from '@/shared/i18n/i18n-provider';
import { LoadingState } from '@/shared/ui/states';

export default function WorkspaceLoading() {
  const { t } = useI18n();
  return (
    <LoadingState title={t('loadingTitle')} description={t('loadingBody')} />
  );
}
