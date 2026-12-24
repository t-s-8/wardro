import * as React from 'react';
import { Info, ShieldAlert } from 'lucide-react';

export function PageHeader({
  kicker,
  title,
  description,
  actions,
}: {
  kicker?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-5 border-b border-border pb-7 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        {kicker && <p className="editorial-kicker mb-2.5">{kicker}</p>}
        <h1 className="font-editorial text-3xl font-medium text-ink sm:text-4xl lg:text-[2.75rem] lg:leading-[1.08]">
          {title}
        </h1>
        {description && (
          <p className="mt-3 text-sm leading-relaxed text-ink-secondary">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}

export function InlineNotice({
  title,
  description,
  tone = 'info',
}: {
  title: string;
  description: string;
  tone?: 'info' | 'warning';
}) {
  return (
    <div
      role="note"
      className={
        tone === 'warning'
          ? 'flex flex-col gap-3 border border-warning/35 bg-warning-bg px-5 py-4 sm:flex-row sm:items-start'
          : 'flex flex-col gap-3 border border-border-strong bg-surface px-5 py-4 sm:flex-row sm:items-start'
      }
    >
      {tone === 'warning' ? (
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
      ) : (
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-taupe" />
      )}
      <div className="min-w-0 flex-1 text-xs leading-relaxed text-ink-secondary">
        <p className="font-medium uppercase tracking-[0.12em] text-ink">{title}</p>
        <p className="mt-1">{description}</p>
      </div>
    </div>
  );
}
