import * as React from 'react';
import { NavLink, Outlet, Link, useLocation } from 'react-router-dom';
import {
  LayoutGrid,
  Shirt,
  Sparkles,
  ScanFace,
  Compass,
  BarChart3,
  ShoppingBag,
  CalendarDays,
  Settings,
  Server,
  Menu,
  X,
  Plus,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { cn } from '@/lib/utils';
import { useSession } from '@/hooks/useSession';
import { api } from '@/lib/api';
import { useQueryClient } from '@tanstack/react-query';

const PRIMARY_NAV = [
  { to: '/app', label: 'Overview', icon: LayoutGrid, end: true },
  { to: '/app/wardrobe', label: 'Wardrobe', icon: Shirt, end: false },
  { to: '/app/stylist', label: 'AI Stylist', icon: Sparkles, end: false },
  { to: '/app/try-on', label: 'Virtual Try-On', icon: ScanFace, end: false },
  { to: '/app/inspiration', label: 'Inspiration', icon: Compass, end: false },
  { to: '/app/insights', label: 'Insights', icon: BarChart3, end: false },
  { to: '/app/wishlist', label: 'Wishlist', icon: ShoppingBag, end: false },
  { to: '/app/planner', label: 'Planner', icon: CalendarDays, end: false },
];

const SECONDARY_NAV = [
  { to: '/app/settings', label: 'Profile & Privacy', icon: Settings },
  { to: '/providers', label: 'Service Status', icon: Server },
];

const MOBILE_BOTTOM_NAV = [
  { to: '/app', label: 'Home', icon: LayoutGrid, end: true },
  { to: '/app/wardrobe', label: 'Closet', icon: Shirt, end: false },
  { to: '/app/stylist', label: 'Stylist', icon: Sparkles, end: false },
  { to: '/app/try-on', label: 'Try-On', icon: ScanFace, end: false },
  { to: '/app/planner', label: 'Plan', icon: CalendarDays, end: false },
];

export function AppShell() {
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const location = useLocation();
  const { user, isAuthenticated } = useSession();
  const queryClient = useQueryClient();

  const handleSignOut = async () => {
    await api.signOut();
    await queryClient.invalidateQueries();
  };

  React.useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  const renderLinks = (items: typeof PRIMARY_NAV) =>
    items.map(({ to, label, icon: Icon, end }) => (
      <NavLink
        key={to}
        to={to}
        end={end}
        className={({ isActive }) =>
          cn(
            'flex items-center gap-3 px-3.5 py-2.5 text-xs font-medium uppercase tracking-[0.12em] transition-colors',
            isActive
              ? 'bg-ink text-canvas'
              : 'text-ink-secondary hover:bg-surface-strong/70 hover:text-ink',
          )
        }
      >
        <Icon className="h-4 w-4 shrink-0" strokeWidth={1.6} />
        <span className="truncate">{label}</span>
      </NavLink>
    ));

  return (
    <div className="min-h-screen bg-canvas text-ink lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-surface/65 lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div className="flex h-18 items-center justify-between border-b border-border px-6">
          <BrandMark to="/" />
        </div>
        <div className="flex flex-1 flex-col justify-between overflow-y-auto px-4 py-6">
          <nav aria-label="Workspace navigation" className="space-y-1">
            <p className="editorial-kicker mb-3 px-3.5">Atelier</p>
            {renderLinks(PRIMARY_NAV)}
          </nav>

          <div className="mt-8 space-y-1 border-t border-border pt-6">
            <p className="editorial-kicker mb-3 px-3.5">System</p>
            {SECONDARY_NAV.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 px-3.5 py-2.5 text-xs font-medium uppercase tracking-[0.12em] transition-colors',
                    isActive
                      ? 'bg-ink text-canvas'
                      : 'text-ink-secondary hover:bg-surface-strong/70 hover:text-ink',
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.6} />
                <span className="truncate">{label}</span>
              </NavLink>
            ))}
          </div>
        </div>
        <div className="border-t border-border px-5 py-4 text-[11px] leading-relaxed text-ink-muted">
          {isAuthenticated && user ? (
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-medium uppercase tracking-[0.12em] text-ink">
                  {user.name}
                </p>
                <p className="truncate text-[10px] text-ink-muted">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="shrink-0 text-[10px] uppercase tracking-[0.12em] text-taupe underline underline-offset-4 hover:text-ink"
              >
                Sign out
              </button>
            </div>
          ) : (
            <div>
              <p className="font-medium uppercase tracking-[0.12em] text-ink-secondary">
                Guest Session
              </p>
              <Link
                to="/auth?mode=signin"
                className="mt-1 inline-block text-taupe underline underline-offset-4 hover:text-ink"
              >
                Sign in to save your closet
              </Link>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile / Tablet Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-ink/40 backdrop-blur-[1px]"
            aria-hidden="true"
            onClick={() => setDrawerOpen(false)}
          />
          <aside
            aria-label="Mobile workspace menu"
            className="relative z-10 flex w-72 max-w-[82vw] flex-col border-r border-border bg-canvas shadow-lg"
          >
            <div className="flex h-16 items-center justify-between border-b border-border px-5">
              <BrandMark to="/" />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close workspace menu"
                className="flex h-9 w-9 items-center justify-center border border-border text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-5">
              <nav className="space-y-1">{renderLinks(PRIMARY_NAV)}</nav>
              <div className="mt-6 space-y-1 border-t border-border pt-5">
                {SECONDARY_NAV.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 px-3.5 py-2.5 text-xs font-medium uppercase tracking-[0.12em] transition-colors',
                        isActive
                          ? 'bg-ink text-canvas'
                          : 'text-ink-secondary hover:bg-surface',
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.6} />
                    <span>{label}</span>
                  </NavLink>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-canvas/95 px-4 backdrop-blur-sm sm:px-6 lg:h-18 lg:px-10">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open workspace menu"
              className="flex h-9 w-9 items-center justify-center border border-border text-ink lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="lg:hidden">
              <BrandMark to="/app" />
            </div>
            <span className="hidden text-[11px] uppercase tracking-[0.16em] text-ink-muted lg:inline-block">
              Personal Wardrobe Studio
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/app/wardrobe/new"
              className="inline-flex h-9 items-center gap-1.5 border border-ink bg-ink px-3.5 text-[11px] font-medium uppercase tracking-[0.12em] text-canvas transition-colors hover:bg-taupe hover:border-taupe"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Add Item</span>
              <span className="sm:hidden">Add</span>
            </Link>
            <Link
              to={isAuthenticated ? '/app/settings' : '/auth?mode=signin'}
              aria-label={isAuthenticated ? 'Profile and privacy settings' : 'Sign in'}
              className="flex h-9 w-9 items-center justify-center border border-border bg-surface text-xs font-medium uppercase text-ink transition-colors hover:border-ink"
            >
              {isAuthenticated && user ? user.name.charAt(0).toUpperCase() : 'W'}
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 pt-7 pb-24 sm:px-6 lg:px-10 lg:py-10">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Quick navigation"
        className="fixed right-0 bottom-0 left-0 z-30 grid grid-cols-5 border-t border-border bg-canvas/98 backdrop-blur-sm lg:hidden"
      >
        {MOBILE_BOTTOM_NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                'flex flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-medium uppercase tracking-[0.08em]',
                isActive ? 'text-ink' : 'text-ink-muted',
              )
            }
          >
            <Icon className="h-4 w-4" strokeWidth={1.6} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
