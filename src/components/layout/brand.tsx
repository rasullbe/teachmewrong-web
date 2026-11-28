import { Link } from 'react-router-dom';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';

export function BrandMark({ size = 'md', linked = true }: { size?: 'sm' | 'md' | 'lg'; linked?: boolean }) {
  const { t } = useI18n();
  const sizes = {
    sm: 'h-8 w-8',
    md: 'h-10 w-10',
    lg: 'h-14 w-14',
  };
  const mark = (
    <span className={cn('inline-flex shrink-0 overflow-hidden rounded-tight border border-line bg-cream', sizes[size])}>
      <img src="/brand/tmw-monogram.png" alt={t('brand.name')} className="h-full w-full object-cover" />
    </span>
  );

  if (!linked) return mark;
  return (
    <Link to="/" aria-label={t('brand.name')} className="inline-flex items-center gap-2.5">
      {mark}
    </Link>
  );
}

export function Wordmark({ compact = false }: { compact?: boolean }) {
  const { t } = useI18n();
  return (
    <Link to="/" className="group inline-flex items-center gap-2.5">
      <BrandMark size="sm" linked={false} />
      <span className="flex flex-col leading-none">
        <span className="text-caption font-extrabold tracking-[-0.03em] text-navy">TEACH ME WRONG</span>
        {!compact ? <span className="mt-1 text-caption font-semibold uppercase tracking-[0.18em] text-muted">{t('brand.wordmarkSub')}</span> : null}
      </span>
    </Link>
  );
}
