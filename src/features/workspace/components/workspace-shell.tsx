'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import { useI18n } from '@/shared/i18n/i18n-provider';
import type { MessageKey } from '@/shared/i18n/messages';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Preferences } from '@/shared/ui/preferences';
import { SkipLink } from '@/shared/ui/skip-link';

const navigation: MessageKey[] = [
  'overview',
  'projects',
  'datasets',
  'analyst',
  'cleaning',
  'sql',
  'visualizations',
  'dashboards',
  'dataScience',
  'reports',
  'settings',
  'organization',
];

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const sidebar = useRef<HTMLElement>(null);

  function closeMenu() {
    setMenuOpen(false);
    requestAnimationFrame(() => menuButton.current?.focus());
  }

  useEffect(() => {
    if (!menuOpen) return;
    closeButton.current?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        requestAnimationFrame(() => menuButton.current?.focus());
      }
      if (event.key === 'Tab') {
        const focusable =
          sidebar.current?.querySelectorAll<HTMLElement>('a, button, select');
        if (!focusable?.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const onResize = () => {
      if (desktop.matches) setMenuOpen(false);
    };
    desktop.addEventListener('change', onResize);
    return () => desktop.removeEventListener('change', onResize);
  }, []);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[17rem_1fr]">
      <SkipLink />
      {menuOpen && (
        <button
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          aria-label={t('closeMenu')}
          onClick={closeMenu}
        />
      )}
      <aside
        ref={sidebar}
        id="workspace-sidebar"
        role={menuOpen ? 'dialog' : undefined}
        aria-modal={menuOpen || undefined}
        aria-label={menuOpen ? t('workspaceNavigation') : undefined}
        className={`${menuOpen ? 'fixed inset-y-0 left-0 z-40 flex w-68' : 'hidden'} flex-col border-r border-border bg-surface lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-auto`}
      >
        <div className="flex min-h-17 items-center justify-between border-b border-border px-5">
          <Link
            href="/"
            className="font-display text-lg font-extrabold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {t('brand')}
          </Link>
          <Button
            ref={closeButton}
            variant="ghost"
            size="sm"
            className="lg:hidden"
            aria-label={t('closeMenu')}
            onClick={closeMenu}
          >
            ×
          </Button>
        </div>
        <nav
          aria-label={t('workspaceNavigation')}
          className="flex-1 space-y-1 overflow-y-auto p-4"
        >
          {navigation.map((key) =>
            key === 'overview' ? (
              <Link
                key={key}
                href="/app/"
                aria-current="page"
                onClick={closeMenu}
                className="flex min-h-10 items-center rounded-xl bg-accent px-3 text-sm font-semibold text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {t(key)}
              </Link>
            ) : (
              <span
                key={key}
                className="flex min-h-10 items-center justify-between gap-2 rounded-xl px-3 text-sm text-muted"
              >
                <span>{t(key)}</span>
                <span className="text-[0.65rem] font-semibold tracking-wide uppercase">
                  {t('planned')}
                </span>
              </span>
            ),
          )}
        </nav>
        <div className="space-y-4 border-t border-border p-5">
          <Preferences />
          <p className="text-xs leading-5 text-muted">{t('footerStatus')}</p>
        </div>
      </aside>
      <div className="min-w-0" inert={menuOpen}>
        <header className="border-b border-border bg-surface">
          <div className="flex min-h-17 items-center justify-between gap-4 px-5 sm:px-8">
            <div className="flex items-center gap-3">
              <Button
                ref={menuButton}
                variant="secondary"
                size="sm"
                className="lg:hidden"
                aria-label={t('openMenu')}
                aria-controls="workspace-sidebar"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen(true)}
              >
                ☰
              </Button>
              <span className="font-display text-sm font-bold sm:text-base">
                {t('workspaceTitle')}
              </span>
            </div>
            <Badge>{t('preview')}</Badge>
          </div>
        </header>
        <main
          id="main-content"
          className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
