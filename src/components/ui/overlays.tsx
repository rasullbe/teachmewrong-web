import * as DialogPrimitive from '@radix-ui/react-dialog';
import * as DropdownPrimitive from '@radix-ui/react-dropdown-menu';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import * as SwitchPrimitive from '@radix-ui/react-switch';
import { X } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export function DialogContent({
  title,
  description,
  children,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const { t } = useI18n();
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="tmw-dialog-overlay fixed inset-0 z-50 bg-navy-deep/45 backdrop-blur-[1px]" />
      <DialogPrimitive.Content
        className={cn(
          'tmw-dialog-content fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-panel border border-line-strong bg-paper p-6 shadow-[0_18px_50px_rgba(0,34,49,0.18)] focus:outline-none',
          className,
        )}
      >
        <div className="mb-5 flex items-start justify-between gap-6">
          <div>
            <DialogPrimitive.Title className="text-base font-bold tracking-tight text-navy">{title}</DialogPrimitive.Title>
            {description ? (
              <DialogPrimitive.Description className="mt-1.5 text-sm text-muted">
                {description}
              </DialogPrimitive.Description>
            ) : null}
          </div>
          <DialogPrimitive.Close
            className="rounded-tight p-1 text-muted hover:bg-navy-soft hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy"
            aria-label={t('common.close')}
          >
            <X className="h-4 w-4" />
          </DialogPrimitive.Close>
        </div>
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export const DropdownMenu = DropdownPrimitive.Root;
export const DropdownMenuTrigger = DropdownPrimitive.Trigger;

export function DropdownMenuContent({
  children,
  align = 'end',
  className,
}: {
  children: ReactNode;
  align?: 'start' | 'center' | 'end';
  className?: string;
}) {
  return (
    <DropdownPrimitive.Portal>
      <DropdownPrimitive.Content
        align={align}
        sideOffset={6}
        className={cn(
          'tmw-popover-content z-50 min-w-44 rounded-panel border border-line-strong bg-paper p-1 shadow-[0_10px_30px_rgba(0,34,49,0.12)] focus:outline-none',
          className,
        )}
      >
        {children}
      </DropdownPrimitive.Content>
    </DropdownPrimitive.Portal>
  );
}

export function DropdownMenuItem({
  children,
  className,
  ...props
}: ComponentProps<typeof DropdownPrimitive.Item>) {
  return (
    <DropdownPrimitive.Item
      className={cn(
        'flex cursor-pointer select-none items-center gap-2 rounded-tight px-2.5 py-2 text-sm text-ink outline-none data-[highlighted]:bg-navy-soft data-[highlighted]:text-navy data-[disabled]:cursor-not-allowed data-[disabled]:text-muted data-[disabled]:hover:bg-transparent',
        className,
      )}
      {...props}
    >
      {children}
    </DropdownPrimitive.Item>
  );
}

export const DropdownMenuSeparator = () => <DropdownPrimitive.Separator className="my-1 h-px bg-line" />;

export const Tabs = TabsPrimitive.Root;

export function TabsList({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <TabsPrimitive.List
      className={cn('no-scrollbar inline-flex max-w-full gap-1 overflow-x-auto border-b border-line', className)}
    >
      {children}
    </TabsPrimitive.List>
  );
}

export function TabsTrigger({
  value,
  children,
  className,
}: {
  value: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <TabsPrimitive.Trigger
      value={value}
      className={cn(
        'tmw-tab-trigger relative shrink-0 border-b-2 border-transparent px-3 py-2 text-sm font-semibold text-muted transition-colors hover:text-navy data-[state=active]:border-navy data-[state=active]:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy',
        className,
      )}
    >
      {children}
    </TabsPrimitive.Trigger>
  );
}

export const TabsContent = TabsPrimitive.Content;

export const TooltipProvider = TooltipPrimitive.Provider;
export const Tooltip = TooltipPrimitive.Root;
export const TooltipTrigger = TooltipPrimitive.Trigger;

export function TooltipContent({ children }: { children: ReactNode }) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        sideOffset={6}
        className="tmw-tooltip-content z-50 rounded-tight bg-navy px-2.5 py-1.5 text-caption text-on-navy shadow-md"
      >
        {children}
        <TooltipPrimitive.Arrow className="fill-navy" />
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  );
}

export function Switch({
  className,
  ...props
}: SwitchPrimitive.SwitchProps) {
  return (
    <SwitchPrimitive.Root
      className={cn(
        'relative inline-flex h-5 w-9 shrink-0 rounded-full border border-line-strong bg-line transition-colors data-[state=checked]:border-navy data-[state=checked]:bg-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy focus-visible:ring-offset-2',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="block h-4 w-4 translate-x-0.5 rounded-full bg-surface shadow-sm transition-transform data-[state=checked]:translate-x-[18px]" />
    </SwitchPrimitive.Root>
  );
}
