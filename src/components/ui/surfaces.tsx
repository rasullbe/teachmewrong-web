import { useEffect, useState, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import type { Locale } from '@/i18n';

export function Panel({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('tmw-panel rounded-panel border border-line bg-paper', className)} {...props} />;
}

export function PanelHeader({
  title,
  action,
  className,
}: {
  title: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex items-center justify-between gap-4 border-b border-line px-5 py-4', className)}>
      <h2 className="text-subhead font-bold tracking-tight text-navy">{title}</h2>
      {action}
    </div>
  );
}

type BadgeTone = 'neutral' | 'navy' | 'success' | 'danger' | 'warning';

const badgeTones: Record<BadgeTone, string> = {
  neutral: 'border-line bg-paper text-muted',
  navy: 'border-navy/20 bg-navy-soft text-navy',
  success: 'border-success/25 bg-success-soft text-success',
  danger: 'border-danger/25 bg-danger-soft text-danger',
  warning: 'border-warning/25 bg-warning-soft text-warning',
};

export function Badge({
  tone = 'neutral',
  children,
  className,
}: {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-tight border px-2.5 py-1 text-caption font-bold leading-5',
        badgeTones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function ProgressBar({
  value,
  max = 100,
  label,
  className,
  tone = 'navy',
}: {
  value: number;
  max?: number;
  label?: string;
  className?: string;
  tone?: 'navy' | 'success' | 'warning';
}) {
  const percent = max === 0 ? 0 : Math.min(100, Math.max(0, (value / max) * 100));
  const fill = tone === 'success' ? 'bg-success' : tone === 'warning' ? 'bg-warning' : 'bg-navy';
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setWidth(percent));
    return () => cancelAnimationFrame(frame);
  }, [percent]);

  return (
    <div
      className={cn('h-1.5 w-full overflow-hidden rounded-full bg-line', className)}
      role="progressbar"
      aria-valuenow={Math.round(percent)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div
        className={cn('h-full will-change-[width] transition-[width] duration-[720ms] ease-[cubic-bezier(0.22,0.8,0.24,1)]', fill)}
        style={{ width: `${width}%` }}
      />
    </div>
  );
}

type StatTone = 'default' | 'inverse';

const statTones: Record<StatTone, { label: string; value: string; hint: string }> = {
  default: {
    label: '',
    value: 'text-navy',
    hint: 'text-muted',
  },
  inverse: {
    label: 'text-on-navy-muted',
    value: 'text-on-navy',
    hint: 'text-on-navy-muted',
  },
};

export function Stat({
  label,
  value,
  hint,
  tone = 'default',
}: {
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  tone?: StatTone;
}) {
  const colors = statTones[tone];
  return (
    <div className="min-w-0">
      <p className={cn('tmw-eyebrow', colors.label)}>{label}</p>
      <p className={cn('mt-1 text-xl font-bold tracking-tight', colors.value)}>{value}</p>
      {hint ? <p className={cn('mt-0.5 text-caption leading-snug', colors.hint)}>{hint}</p> : null}
    </div>
  );
}

export function localeTag(locale: Locale): string {
  return locale === 'en' ? 'EN' : locale === 'uz' ? 'UZ' : 'RU';
}
