import { Card } from './card';

type StateProps = { title: string; description: string };

export function LoadingState({ title, description }: StateProps) {
  return (
    <Card role="status" aria-live="polite" className="flex items-start gap-4">
      <span
        aria-hidden="true"
        className="mt-1 h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-border border-t-primary motion-reduce:animate-none"
      />
      <div>
        <h2 className="font-display text-lg font-bold">{title}</h2>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </div>
    </Card>
  );
}

export function EmptyState({ title, description }: StateProps) {
  return (
    <Card className="text-center">
      <div
        aria-hidden="true"
        className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-accent-foreground"
      >
        ○
      </div>
      <h2 className="font-display text-lg font-bold">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
        {description}
      </p>
    </Card>
  );
}

export function ErrorState({ title, description }: StateProps) {
  return (
    <Card role="alert" className="border-danger/40">
      <h2 className="font-display text-lg font-bold text-danger">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
    </Card>
  );
}
