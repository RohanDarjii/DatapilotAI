import type { InputHTMLAttributes } from 'react';

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> & {
  id: string;
  label: string;
  hint?: string;
  error?: string;
};

export function Input({
  id,
  label,
  hint,
  error,
  className = '',
  ...props
}: InputProps) {
  const descriptionId = hint || error ? `${id}-description` : undefined;
  return (
    <div className="space-y-2">
      <label
        htmlFor={id}
        className="block text-sm font-semibold text-foreground"
      >
        {label}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={descriptionId}
        className={`min-h-11 w-full rounded-lg border border-border bg-surface px-3 text-foreground placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:bg-surface-soft disabled:opacity-65 ${className}`}
        {...props}
      />
      {(hint || error) && (
        <p
          id={descriptionId}
          className={`text-sm ${error ? 'text-danger' : 'text-muted'}`}
        >
          {error || hint}
        </p>
      )}
    </div>
  );
}
