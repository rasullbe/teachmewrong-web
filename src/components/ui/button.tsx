import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-tight font-semibold transition-[transform,background-color,border-color,box-shadow,color] duration-200 ease-out hover:-translate-y-px active:translate-y-0 active:scale-[0.98] disabled:pointer-events-none disabled:border-line disabled:bg-line/70 disabled:text-muted disabled:shadow-none disabled:hover:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy focus-visible:ring-offset-2 focus-visible:ring-offset-cream',
  {
    variants: {
      variant: {
        primary: 'bg-navy font-bold text-on-navy shadow-sm hover:bg-navy-deep hover:text-on-navy hover:shadow-md',
        secondary: 'bg-navy-soft text-navy hover:bg-[color-mix(in_srgb,var(--tmw-navy-soft)_82%,var(--tmw-navy))] hover:text-navy',
        outline: 'border border-line-strong bg-surface/60 text-navy hover:border-navy/40 hover:bg-navy-soft/70',
        ghost: 'bg-transparent text-ink hover:bg-navy-soft/80 hover:text-navy',
        danger: 'bg-danger text-white shadow-sm hover:bg-[color-mix(in_srgb,var(--tmw-danger)_85%,black)] hover:shadow-md',
        link: 'bg-transparent p-0 text-navy underline decoration-navy/40 underline-offset-4 hover:decoration-navy',
      },
      size: {
        sm: 'h-8 px-3 text-caption',
        md: 'h-10 px-4 text-sm',
        lg: 'h-12 px-5 text-sm',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  children?: ReactNode;
}

export function Button({ className, variant, size, asChild, type, ...props }: ButtonProps) {
  const Component = asChild ? Slot : 'button';
  return (
    <Component
      className={cn(buttonVariants({ variant, size }), className)}
      type={asChild ? undefined : (type ?? 'button')}
      {...props}
    />
  );
}

export { buttonVariants };
