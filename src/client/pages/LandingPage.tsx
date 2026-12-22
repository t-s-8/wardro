import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Lock,
  Layers,
  Sparkles,
  ScanFace,
  Compass,
  BarChart3,
  CalendarDays,
  ShieldCheck,
} from 'lucide-react';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { Button } from '@/components/ui/Button';

const CAPABILITIES = [
  {
    icon: Layers,
    number: '01',
    title: 'Digital Wardrobe',
    description:
      'Catalogue every garment with category, colour, fit, fabric, season, and notes. Original photos are preserved separately from enhancements.',
  },
  {
    icon: Sparkles,
    number: '02',
    title: 'Grounded Outfit Studio',
    description:
      'Build cohesive outfits strictly from clothes you actually own. Rule-based harmony works out of the box; optional AI adds ranking and reasoning.',
  },
  {
    icon: ScanFace,
    number: '03',
    title: 'Private Virtual Try-On',
    description:
      'Consent-first preview workflow designed for real try-on providers. Clear limitations, independent deletion, and zero fake generated images.',
  },
  {
    icon: Compass,
    number: '04',
    title: 'Lawful Inspiration',
    description:
      'Save attributed looks you submit or license. Break references into palette and silhouette, then map what you own against what is missing.',
  },
  {
    icon: BarChart3,
    number: '05',
    title: 'Wardrobe Gap Analysis',
    description:
      'Identify overrepresented tones, underrepresented occasions, and versatile essentials that unlock meaningful combinations without impulse buys.',
  },
  {
    icon: CalendarDays,
    number: '06',
    title: 'Planner & Wear History',
    description:
      'Schedule looks across the week, log wear history when desired, and surface neglected pieces instead of repeating the same rotation.',
  },
];

const PRINCIPLES = [
  'Your real closet is the sole source of truth — AI never invents garments you do not own.',
  'Original photographs remain untouched; enhancements require your explicit approval.',
  'Every account and photograph is private by default with independent deletion controls.',
  'Optional paid AI providers are never activated silently or faked with mock results.',
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <PublicHeader />

      <main>
        {/* Hero Section */}
        <section className="mx-auto max-w-7xl px-5 pt-12 pb-16 sm:px-8 lg:px-12 lg:pt-20 lg:pb-24">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-6">
              <p className="editorial-kicker mb-5">
                Editorial Wardrobe &amp; Styling Platform
              </p>
              <h1 className="font-editorial text-5xl font-medium leading-[1.03] text-ink sm:text-6xl lg:text-[4.5rem]">
                Your wardrobe.
                <br />
                <span className="italic text-taupe">Reimagined.</span>
              </h1>
              <p className="mt-6 max-w-lg text-base leading-relaxed text-ink-secondary">
                Photograph what you own, build a serene digital closet, discover outfits
                grounded in your actual garments, explore virtual try-on responsibly, and
                shop with greater clarity.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-4">
                <Link to="/app">
                  <Button size="lg">
                    Enter Studio
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/auth?mode=signup">
                  <Button variant="secondary" size="lg">
                    Create Account
                  </Button>
                </Link>
              </div>
              <p className="mt-5 flex items-center gap-2 text-xs text-ink-muted">
                <Lock className="h-3.5 w-3.5 text-taupe" />
                Private by default · Works without paid AI keys · No personal photo
                required
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="relative mx-auto max-w-xl border border-border bg-surface p-3 sm:p-4">
                <div className="aspect-[4/3] overflow-hidden bg-surface-strong">
                  <img
                    src="/images/feature-flatlay.jpg"
                    alt="Illustrative editorial garment flatlay on warm linen featuring a knit sweater, olive overshirt, denim, leather loafers, and watch"
                    className="h-full w-full object-cover object-center transition-transform duration-700 hover:scale-[1.02]"
                  />
                </div>
                <div className="mt-3 flex items-center justify-between px-1 text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                  <span>Illustrative Brand Photography</span>
                  <span>Edition 01 — Archive</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Philosophy Band */}
        <section
          id="philosophy"
          className="border-y border-border bg-surface/65 py-16 lg:py-24"
        >
          <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:items-center lg:px-12">
            <div className="lg:col-span-5">
              <div className="border border-border bg-paper p-3">
                <div className="aspect-[3/4] overflow-hidden bg-surface-strong">
                  <img
                    src="/images/feature-atelier.jpg"
                    alt="Minimalist fashion atelier corner with an arched brass mirror reflecting ivory drapes and neutral tailored jackets"
                    className="h-full w-full object-cover object-center"
                    loading="lazy"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 lg:pl-8">
              <p className="editorial-kicker mb-4">Product Philosophy</p>
              <h2 className="font-editorial text-4xl font-medium leading-[1.1] text-ink sm:text-5xl">
                Built around honesty, garment fidelity, and restraint.
              </h2>
              <p className="mt-5 max-w-xl text-sm leading-relaxed text-ink-secondary">
                Most styling apps push noisy shopping feeds or pretend generative mockups
                are real previews. WARDRO starts with the garments already hanging in your
                room — respecting your privacy, preserving original photos, and explaining
                every pairing clearly.
              </p>

              <ul className="mt-8 space-y-4 border-t border-border pt-7">
                {PRINCIPLES.map((text) => (
                  <li key={text} className="flex items-start gap-3.5 text-sm text-ink">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border border-taupe/40 bg-paper text-taupe">
                      <Check className="h-3 w-3" />
                    </span>
                    <span className="leading-relaxed text-ink-secondary">{text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Capabilities Grid */}
        <section id="features" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-12">
          <div className="mb-12 flex flex-col justify-between gap-6 border-b border-border pb-8 md:flex-row md:items-end">
            <div className="max-w-xl">
              <p className="editorial-kicker mb-3">Core Modules</p>
              <h2 className="font-editorial text-4xl font-medium text-ink sm:text-5xl">
                Everything a thoughtful closet requires.
              </h2>
            </div>
            <Link
              to="/providers"
              className="editorial-link uppercase tracking-[0.14em] text-ink-secondary hover:text-ink"
            >
              Inspect live provider status
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map(({ icon: Icon, number, title, description }) => (
              <article key={number} className="flex flex-col bg-canvas p-8 lg:p-9">
                <div className="mb-6 flex items-center justify-between">
                  <span className="font-editorial text-xl text-taupe">{number}</span>
                  <Icon className="h-5 w-5 text-ink-muted" strokeWidth={1.5} />
                </div>
                <h3 className="font-editorial text-2xl font-medium text-ink">{title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                  {description}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Privacy & Trust CTA */}
        <section id="privacy" className="border-t border-border bg-ink text-canvas">
          <div className="mx-auto grid max-w-7xl gap-10 px-5 py-18 sm:px-8 lg:grid-cols-12 lg:items-center lg:px-12 lg:py-22">
            <div className="lg:col-span-8">
              <p className="mb-3 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.16em] text-sand">
                <ShieldCheck className="h-4 w-4" />
                Privacy-First Architecture
              </p>
              <h2 className="font-editorial text-3xl font-medium leading-[1.12] sm:text-5xl">
                Your photos stay yours. No scraping, no training, no fake previews.
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-canvas/75">
                Uploading a personal photograph is never required to use the digital
                wardrobe. When optional AI providers are unavailable, WARDRO tells you
                plainly and keeps core wardrobe tools working.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
              <Link to="/app">
                <Button
                  size="lg"
                  className="border-canvas bg-canvas text-ink hover:border-sand hover:bg-sand"
                >
                  Open Studio
                </Button>
              </Link>
              <Link to="/onboarding">
                <Button
                  variant="secondary"
                  size="lg"
                  className="border-canvas/35 text-canvas hover:border-canvas hover:bg-canvas/10"
                >
                  Onboarding Flow
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
