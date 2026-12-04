export function SectionIntro({
  eyebrow,
  title,
  lead,
  centered = false,
}: {
  eyebrow?: string;
  title: string;
  lead?: string;
  centered?: boolean;
}) {
  return (
    <div className={centered ? 'mx-auto max-w-3xl text-center' : 'max-w-3xl'}>
      {eyebrow && (
        <p className="text-xs font-bold tracking-widest text-primary uppercase">
          {eyebrow}
        </p>
      )}
      <h2 className="mt-3 font-display text-3xl leading-tight font-bold tracking-tight sm:text-4xl">
        {title}
      </h2>
      {lead && (
        <p className="mt-4 text-base leading-7 text-muted sm:text-lg">{lead}</p>
      )}
    </div>
  );
}
