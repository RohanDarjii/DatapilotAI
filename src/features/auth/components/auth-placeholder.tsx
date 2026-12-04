'use client';

import Link from 'next/link';

import { useI18n } from '@/shared/i18n/i18n-provider';
import type { MessageKey } from '@/shared/i18n/messages';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Input } from '@/shared/ui/input';

type Mode = 'signIn' | 'register' | 'recover';

const content: Record<Mode, { title: MessageKey; body: MessageKey }> = {
  signIn: { title: 'signInTitle', body: 'signInBody' },
  register: { title: 'registerTitle', body: 'registerBody' },
  recover: { title: 'recoverTitle', body: 'recoverBody' },
};

export function AuthPlaceholder({ mode }: { mode: Mode }) {
  const { t } = useI18n();
  const { title, body } = content[mode];
  return (
    <Card className="p-7 sm:p-9">
      <Badge>{t('preview')}</Badge>
      <h1 className="mt-6 font-display text-3xl font-extrabold tracking-tight">
        {t(title)}
      </h1>
      <p className="mt-3 text-sm leading-7 text-muted">{t(body)}</p>
      <p className="mt-5 rounded-xl bg-accent p-3 text-sm leading-6 text-accent-foreground">
        {t('authNotice')}
      </p>
      <fieldset disabled className="mt-7 space-y-4">
        <legend className="sr-only">{t('preview')}</legend>
        <Input
          id={`${mode}-email`}
          label={t('email')}
          type="email"
          autoComplete="off"
          disabled
        />
        {mode !== 'recover' && (
          <Input
            id={`${mode}-password`}
            label={t('password')}
            type="password"
            autoComplete="off"
            disabled
          />
        )}
        <Button className="w-full" disabled>
          {t(title)}
        </Button>
      </fieldset>
      <nav
        aria-label={t('primaryNavigation')}
        className="mt-7 flex flex-wrap gap-x-4 gap-y-2 border-t border-border pt-5 text-sm font-medium text-primary"
      >
        {mode !== 'signIn' && (
          <Link href="/login/" className="hover:underline">
            {t('signInPreview')}
          </Link>
        )}
        {mode !== 'register' && (
          <Link href="/register/" className="hover:underline">
            {t('registerPreview')}
          </Link>
        )}
        {mode !== 'recover' && (
          <Link href="/forgot-password/" className="hover:underline">
            {t('recoverPreview')}
          </Link>
        )}
      </nav>
    </Card>
  );
}
