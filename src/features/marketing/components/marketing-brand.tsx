import Link from 'next/link';

export function MarketingBrand() {
  return (
    <Link
      href="/"
      aria-label="DataPilot AI"
      className="inline-flex items-center gap-2 rounded-sm font-display text-lg font-bold tracking-tight text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <svg
        width="28"
        height="28"
        viewBox="0 0 28 28"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="3"
          y="16"
          width="4.5"
          height="9"
          rx="1.5"
          fill="currentColor"
        />
        <rect
          x="10"
          y="11"
          width="4.5"
          height="14"
          rx="1.5"
          fill="currentColor"
        />
        <rect
          x="17"
          y="6"
          width="4.5"
          height="19"
          rx="1.5"
          fill="currentColor"
        />
        <circle cx="23.5" cy="5.5" r="2.75" className="fill-primary" />
      </svg>
      <span>
        DataPilot <span className="text-primary">AI</span>
      </span>
    </Link>
  );
}
