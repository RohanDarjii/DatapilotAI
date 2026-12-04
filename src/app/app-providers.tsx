'use client';

import type { ReactNode } from 'react';

import { I18nProvider } from '@/shared/i18n/i18n-provider';
import { ThemeProvider } from '@/shared/theme/theme-provider';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <I18nProvider>{children}</I18nProvider>
    </ThemeProvider>
  );
}
