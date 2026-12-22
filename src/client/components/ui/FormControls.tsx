import * as React from 'react';
import { cn } from '@/lib/utils';

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type = 'text', ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    className={cn(
      'flex h-11 w-full border border-border-strong bg-paper px-3.5 text-sm text-ink placeholder:text-ink-muted transition-colors focus:border-ink focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-surface disabled:opacity-60',
      className,
    )}
    {...props}
  />
));
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'flex min-h-[104px] w-full border border-border-strong bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted transition-colors focus:border-ink focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-surface disabled:opacity-60',
      className,
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      'flex h-11 w-full border border-border-strong bg-paper px-3.5 text-sm text-ink transition-colors focus:border-ink focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-surface disabled:opacity-60',
      className,
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = 'Select';

export const Label = React.forwardRef<
  HTMLLabelElement,
  React.LabelHTMLAttributes<HTMLLabelElement>
>(({ className, ...props }, ref) => (
  <label
    ref={ref}
    className={cn(
      'block text-[11px] font-medium uppercase tracking-[0.14em] text-ink-secondary',
      className,
    )}
    {...props}
  />
));
Label.displayName = 'Label';
