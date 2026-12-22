import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap text-xs font-medium uppercase tracking-[0.14em] transition-colors duration-200 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'bg-ink text-canvas hover:bg-taupe border border-ink hover:border-taupe',
        secondary:
          'bg-transparent text-ink border border-border-strong hover:bg-surface hover:border-ink',
        accent:
          'bg-accent text-canvas border border-accent hover:bg-accent-hover hover:border-accent-hover',
        ghost: 'bg-transparent text-ink-secondary hover:bg-surface hover:text-ink',
        danger: 'bg-danger text-canvas border border-danger hover:opacity-90',
      },
      size: {
        sm: 'h-9 px-4 text-[11px]',
        md: 'h-11 px-6',
        lg: 'h-12 px-8',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

export interface ButtonProps
  extends
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  ),
);
Button.displayName = 'Button';
