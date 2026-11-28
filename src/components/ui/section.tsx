import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function PageHeading({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn('flex flex-col gap-5 border-b border-line pb-6 md:flex-row md:items-end md:justify-between', className)}>
      <div className="max-w-2xl">
        {eyebrow ? <p className="tmw-eyebrow mb-2">{eyebrow}</p> : null}
        <h1 className="text-3xl font-bold tracking-tight text-navy md:text-4xl">{title}</h1>
        {description ? <p className="mt-3 text-subhead leading-relaxed text-muted md:text-base">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('max-w-2xl', className)}>
      {eyebrow ? <p className="tmw-eyebrow mb-3">{eyebrow}</p> : null}
      <h2 className="text-2xl font-bold tracking-tight text-navy md:text-3xl">{title}</h2>
      {description ? <p className="mt-3 text-subhead leading-relaxed text-muted md:text-base">{description}</p> : null}
    </div>
  );
}
