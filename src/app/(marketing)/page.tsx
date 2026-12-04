import Link from 'next/link';

import { PageContainer } from '@/shared/ui/page-container';

export default function HomePage() {
  return (
    <PageContainer>
      <section className="max-w-3xl py-20 sm:py-28">
        <p className="text-sm font-semibold tracking-widest text-teal-700 uppercase">
          DataPilot AI
        </p>
        <h1 className="mt-5 text-4xl font-semibold tracking-tight sm:text-6xl">
          Turn your data into decisions.
        </h1>
        <p className="mt-6 text-lg leading-8 text-slate-600">
          A local-first analytics workspace in development. Data processing is
          planned for your browser, while the cloud control plane will manage
          identity and organization permissions.
        </p>
        <Link
          href="/app/"
          className="mt-8 inline-flex rounded-lg bg-slate-900 px-5 py-3 font-medium text-white hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
        >
          View workspace foundation
        </Link>
      </section>
    </PageContainer>
  );
}
