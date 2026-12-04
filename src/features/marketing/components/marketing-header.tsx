'use client';

import Link from 'next/link';
import { useState } from 'react';

import { useI18n } from '@/shared/i18n/i18n-provider';
import { useTheme } from '@/shared/theme/theme-provider';
import { Button, ButtonLink } from '@/shared/ui/button';
import { PageContainer } from '@/shared/ui/page-container';
import { Preferences } from '@/shared/ui/preferences';

import { landingText } from '../content/landing-copy';
import { MarketingBrand } from './marketing-brand';

const links = [
  { href: '/#capabilities', label: 'navProduct' },
  { href: '/#solutions', label: 'navSolutions' },
  { href: '/#privacy', label: 'privacy' },
  { href: '/#faq', label: 'navResources' },
] as const;

export function MarketingHeader() {
  const { locale, t } = useI18n();
  const { theme, setTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);

  function toggleTheme() {
    if (theme === 'system') {
      setTheme(
        window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'light'
          : 'dark',
      );
    } else {
      setTheme(theme === 'dark' ? 'light' : 'dark');
    }
  }

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-surface">
      <PageContainer>
        <div className="flex min-h-16 items-center justify-between gap-4">
          <MarketingBrand />
          <nav
            aria-label={t('primaryNavigation')}
            className="hidden items-center gap-5 lg:flex"
          >
            {links.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className="rounded-sm text-sm font-medium text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {label === 'privacy'
                  ? t('privacy')
                  : landingText(locale, label)}
              </Link>
            ))}
          </nav>
          <div className="hidden items-center gap-3 lg:flex">
            <Preferences compact />
            <Link
              href="/login/"
              className="rounded-sm text-sm font-medium text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {t('signIn')}
            </Link>
            <ButtonLink href="/register/" size="sm">
              {landingText(locale, 'heroPrimary')}
            </ButtonLink>
          </div>
          <div className="flex items-center gap-2 lg:hidden">
            <Button
              variant="secondary"
              size="sm"
              aria-label={`${t('theme')}: ${t(theme === 'dark' ? 'themeDark' : theme === 'light' ? 'themeLight' : 'themeSystem')}`}
              onClick={toggleTheme}
            >
              <span aria-hidden="true">{theme === 'dark' ? '☀' : '☾'}</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              aria-label={menuOpen ? t('closeMenu') : t('openMenu')}
              aria-controls="marketing-mobile-nav"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(!menuOpen)}
            >
              <span aria-hidden="true">{menuOpen ? '×' : '☰'}</span>
            </Button>
          </div>
        </div>
        {menuOpen && (
          <nav
            id="marketing-mobile-nav"
            aria-label={t('mobileNavigation')}
            className="flex flex-col gap-1 border-t border-border py-4 lg:hidden"
          >
            {links.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-2 py-2 text-sm font-medium text-foreground hover:bg-surface-soft focus-visible:outline-2 focus-visible:outline-primary"
              >
                {label === 'privacy'
                  ? t('privacy')
                  : landingText(locale, label)}
              </Link>
            ))}
            <div className="mt-3 flex flex-wrap gap-4 border-t border-border pt-4">
              <Preferences compact />
            </div>
            <div className="mt-3 flex items-center gap-4">
              <Link
                href="/login/"
                onClick={() => setMenuOpen(false)}
                className="text-sm font-semibold text-muted"
              >
                {t('signIn')}
              </Link>
              <ButtonLink href="/register/" size="sm">
                {landingText(locale, 'heroPrimary')}
              </ButtonLink>
            </div>
          </nav>
        )}
      </PageContainer>
    </header>
  );
}
