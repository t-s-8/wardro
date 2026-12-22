import { Link } from 'react-router-dom';
import { BrandMark } from './BrandMark';

export function PublicFooter() {
  return (
    <footer className="border-t border-border bg-surface/60">
      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:px-12">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <BrandMark to="/" />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink-secondary">
              Your wardrobe, reimagined. Organise what you genuinely own, explore balanced
              pairings, and dress with intention — privately by default.
            </p>
          </div>
          <div>
            <p className="editorial-kicker mb-4">Platform</p>
            <ul className="space-y-2.5 text-sm text-ink-secondary">
              <li>
                <Link to="/app/wardrobe" className="hover:text-ink">
                  Digital Wardrobe
                </Link>
              </li>
              <li>
                <Link to="/app/stylist" className="hover:text-ink">
                  AI Stylist
                </Link>
              </li>
              <li>
                <Link to="/app/try-on" className="hover:text-ink">
                  Virtual Try-On
                </Link>
              </li>
              <li>
                <Link to="/app/insights" className="hover:text-ink">
                  Gap Analysis
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="editorial-kicker mb-4">Transparency</p>
            <ul className="space-y-2.5 text-sm text-ink-secondary">
              <li>
                <Link to="/providers" className="hover:text-ink">
                  Provider Status
                </Link>
              </li>
              <li>
                <Link to="/app/settings" className="hover:text-ink">
                  Privacy &amp; Controls
                </Link>
              </li>
              <li>
                <Link to="/onboarding" className="hover:text-ink">
                  Onboarding Preview
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-border pt-6 text-xs text-ink-muted sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} WARDRO. Built privately, honestly, and openly.
          </p>
          <p className="uppercase tracking-[0.12em]">
            Milestone 1 — Editorial Foundation
          </p>
        </div>
      </div>
    </footer>
  );
}
