import type { Metadata } from 'next';
import Script from 'next/script';
import type { ReactNode } from 'react';

import '@fontsource-variable/inter/wght.css';
import '@fontsource-variable/manrope/wght.css';

import { AppProviders } from './app-providers';
import './globals.css';

export const metadata: Metadata = {
  title: 'DataPilot AI',
  description: 'Local-first analytics with a privacy-first architecture.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <Script src="/theme-init.js" strategy="beforeInteractive" />
      </head>
      <body className="font-sans antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
