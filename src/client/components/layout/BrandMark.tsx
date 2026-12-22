import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

export function BrandMark({ to = '/', className }: { to?: string; className?: string }) {
  return (
    <Link
      to={to}
      className={cn(
        'inline-flex shrink-0 items-baseline gap-1.5 text-ink transition-opacity hover:opacity-75',
        className,
      )}
      aria-label="WARDRO home"
    >
      <span className="font-editorial text-2xl font-semibold tracking-[0.2em] uppercase">
        Wardro
      </span>
      <span
        className="hidden h-1 w-1 rounded-full bg-accent sm:inline-block"
        aria-hidden="true"
      />
    </Link>
  );
}
