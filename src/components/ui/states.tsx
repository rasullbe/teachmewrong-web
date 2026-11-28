import { AlertTriangle, Inbox, LoaderCircle, RotateCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';
import { Button } from './button';
import { Panel } from './surfaces';

export function LoadingState({ label }: { label?: ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="flex items-center justify-center gap-3 px-6 py-10 text-sm text-muted" role="status">
      <LoaderCircle className="h-4 w-4 animate-spin text-navy" aria-hidden="true" />
      {label ?? t('common.loading')}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
  retryLabel,
}: {
  message?: ReactNode;
  onRetry?: () => void;
  retryLabel?: ReactNode;
}) {
  const { t } = useI18n();
  return (
    <Panel className="flex flex-col items-start gap-4 p-6" role="alert">
      <div className="flex items-center gap-2 text-danger">
        <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        <h3 className="text-sm font-bold">{t('state.error.title')}</h3>
      </div>
      <p className="text-sm text-muted">{message ?? t('state.error.message')}</p>
      {onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
          {retryLabel ?? t('common.retry')}
        </Button>
      ) : null}
    </Panel>
  );
}

export function EmptyState({
  title,
  message,
  action,
  compact = false,
}: {
  title?: ReactNode;
  message?: ReactNode;
  action?: ReactNode;
  compact?: boolean;
}) {
  const { t } = useI18n();
  return (
    <Panel className={cn('flex flex-col items-start gap-3', compact ? 'p-5' : 'p-8')}>
      <Inbox className="h-5 w-5 text-muted" aria-hidden="true" />
      <div>
        <h3 className="text-sm font-bold">{title ?? t('state.empty.title')}</h3>
        <p className="mt-1 max-w-md text-sm text-muted">{message ?? t('state.empty.message')}</p>
      </div>
      {action}
    </Panel>
  );
}
