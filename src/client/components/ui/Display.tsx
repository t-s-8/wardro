import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 border px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em]',
  {
    variants: {
      tone: {
        neutral: 'border-border bg-surface text-ink-secondary',
        ink: 'border-ink bg-ink text-canvas',
        success: 'border-success/30 bg-success-bg text-success',
        warning: 'border-warning/30 bg-warning-bg text-warning',
        danger: 'border-danger/30 bg-danger-bg text-danger',
      },
    },
    defaultVariants: {
      tone: 'neutral',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('border border-border bg-paper', className)} {...props} />;
}

export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse bg-surface-strong', className)}
      {...props}
    />
  );
}

export interface EmptyStateProps {
  icon?: React.ReactNode;
  kicker?: string;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  kicker,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center border border-dashed border-border-strong bg-surface/50 px-6 py-16 text-center',
        className,
      )}
    >
      {icon && (
        <div className="mb-5 flex h-12 w-12 items-center justify-center border border-border bg-paper text-taupe">
          {icon}
        </div>
      )}
      {kicker && <p className="editorial-kicker mb-2">{kicker}</p>}
      <h3 className="font-editorial text-2xl font-medium text-ink sm:text-3xl">
        {title}
      </h3>
      <p className="mt-2.5 max-w-md text-sm leading-relaxed text-ink-secondary">
        {description}
      </p>
      {action && <div className="mt-7 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}
