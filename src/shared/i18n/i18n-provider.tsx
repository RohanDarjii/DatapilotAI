'use client';

import {
  createContext,
  useContext,
  useEffect,
  useSyncExternalStore,
} from 'react';
import type { ReactNode } from 'react';

import { translate } from './messages';
import type { Locale, MessageKey } from './messages';

type I18nContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: MessageKey) => string;
};

const I18nContext = createContext<I18nContextValue | null>(null);
const storageKey = 'datapilot.locale';
const changeEvent = 'datapilot-locale-change';
let memoryLocale: Locale = 'en';

export function parseLocale(value: string | null): Locale {
  return value === 'de' ? 'de' : 'en';
}

function getLocaleSnapshot(): Locale {
  try {
    return parseLocale(localStorage.getItem(storageKey));
  } catch {
    return memoryLocale;
  }
}

function subscribeLocale(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === storageKey) onChange();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(changeEvent, onChange);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(changeEvent, onChange);
  };
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const locale = useSyncExternalStore(
    subscribeLocale,
    getLocaleSnapshot,
    (): Locale => 'en',
  );

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  function updateLocale(nextLocale: Locale) {
    memoryLocale = nextLocale;
    try {
      localStorage.setItem(storageKey, nextLocale);
    } catch {
      // Locale still changes for this page when storage is unavailable.
    }
    window.dispatchEvent(new Event(changeEvent));
  }

  return (
    <I18nContext.Provider
      value={{
        locale,
        setLocale: updateLocale,
        t: (key) => translate(locale, key),
      }}
    >
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used within I18nProvider.');
  return context;
}
