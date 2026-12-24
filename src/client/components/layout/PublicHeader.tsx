import * as React from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { Button } from '@/components/ui/Button';

const NAV_LINKS: Array<{ href?: string; to?: string; label: string }> = [
  { href: '#features', label: 'Features' },
  { href: '#philosophy', label: 'Philosophy' },
  { href: '#privacy', label: 'Privacy' },
];

export function PublicHeader() {
  const [open, setOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-canvas/95 backdrop-blur-sm">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-12">
        <BrandMark to="/" />

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 lg:flex"
        >
          {NAV_LINKS.map((item) =>
            item.to ? (
              <Link
                key={item.label}
                to={item.to}
                className="whitespace-nowrap text-xs font-medium uppercase tracking-[0.14em] text-ink-secondary transition-colors hover:text-ink"
              >
                {item.label}
              </Link>
            ) : (
              <a
                key={item.label}
                href={item.href}
                className="whitespace-nowrap text-xs font-medium uppercase tracking-[0.14em] text-ink-secondary transition-colors hover:text-ink"
              >
                {item.label}
              </a>
            ),
          )}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Link
            to="/auth?mode=signin"
            className="whitespace-nowrap px-3 py-2 text-xs font-medium uppercase tracking-[0.14em] text-ink-secondary transition-colors hover:text-ink"
          >
            Sign in
          </Link>
          <Link to="/app">
            <Button size="sm">Open Studio</Button>
          </Link>
        </div>

        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center border border-border text-ink lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-public-nav"
          aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setOpen((prev) => !prev)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <nav
          id="mobile-public-nav"
          aria-label="Mobile navigation"
          className="border-t border-border bg-canvas px-5 py-5 lg:hidden"
        >
          <div className="flex flex-col gap-4">
            {NAV_LINKS.map((item) =>
              item.to ? (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={() => setOpen(false)}
                  className="text-xs font-medium uppercase tracking-[0.14em] text-ink-secondary"
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="text-xs font-medium uppercase tracking-[0.14em] text-ink-secondary"
                >
                  {item.label}
                </a>
              ),
            )}
            <div className="mt-2 flex flex-col gap-2.5 border-t border-border pt-4">
              <Link to="/auth?mode=signin" onClick={() => setOpen(false)}>
                <Button variant="secondary" className="w-full">
                  Sign in
                </Button>
              </Link>
              <Link to="/app" onClick={() => setOpen(false)}>
                <Button className="w-full">Open Studio</Button>
              </Link>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
