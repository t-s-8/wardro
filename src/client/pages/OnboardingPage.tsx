import * as React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowRight, Check, Shield } from 'lucide-react';
import {
  OCCASION_LABELS,
  STYLE_LABELS,
  type Occasion,
  type StyleDirection,
} from '@shared/schemas';
import { BrandMark } from '@/components/layout/BrandMark';
import { Button } from '@/components/ui/Button';
import { Input, Label } from '@/components/ui/FormControls';
import { useToast } from '@/components/ui/Toast';
import { useSession } from '@/hooks/useSession';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';

const STYLE_OPTIONS = Object.keys(STYLE_LABELS).filter(
  (k) => k !== 'custom',
) as StyleDirection[];
const OCCASION_OPTIONS = Object.keys(OCCASION_LABELS).filter(
  (k) => k !== 'custom',
) as Occasion[];

export function OnboardingPage() {
  const navigate = useNavigate();
  const { notify } = useToast();
  const { isAuthenticated, invalidateSession } = useSession();
  const [selectedStyles, setSelectedStyles] = React.useState<StyleDirection[]>([]);
  const [selectedOccasions, setSelectedOccasions] = React.useState<Occasion[]>([]);
  const [presentation, setPresentation] = React.useState('');
  const [city, setCity] = React.useState('');
  const [consentChecked, setConsentChecked] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const toggleStyle = (style: StyleDirection) =>
    setSelectedStyles((prev) =>
      prev.includes(style) ? prev.filter((item) => item !== style) : [...prev, style],
    );

  const toggleOccasion = (occasion: Occasion) =>
    setSelectedOccasions((prev) =>
      prev.includes(occasion)
        ? prev.filter((item) => item !== occasion)
        : [...prev, occasion],
    );

  const handleContinue = async (skipped: boolean) => {
    if (!isAuthenticated) {
      navigate('/app');
      return;
    }
    setSaving(true);
    try {
      await api.updateProfile({
        preferredStyles: skipped ? [] : selectedStyles,
        commonOccasions: skipped ? [] : selectedOccasions,
        stylePresentation: skipped ? null : presentation || null,
        locationCity: skipped ? null : city || null,
        imageProcessingConsent: consentChecked,
        onboardingCompleted: true,
      });
      await invalidateSession();
      notify({
        tone: 'success',
        title: skipped ? 'Onboarding skipped' : 'Preferences saved',
        description: 'You can update these settings anytime in Profile & Privacy.',
      });
      navigate('/app');
    } catch {
      notify({
        tone: 'error',
        title: 'Unable to save preferences',
        description: 'You can still continue and update settings later.',
      });
      navigate('/app');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-border bg-canvas">
        <div className="mx-auto flex h-18 max-w-4xl items-center justify-between px-5 sm:px-8">
          <BrandMark to="/" />
          <Link
            to="/app"
            className="text-xs font-medium uppercase tracking-[0.14em] text-ink-muted hover:text-ink"
          >
            Skip all
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-12 sm:px-8 lg:py-16">
        <p className="editorial-kicker mb-3">First-Run Preferences · All Optional</p>
        <h1 className="font-editorial text-4xl font-medium text-ink sm:text-5xl">
          Tailor your styling context.
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-secondary">
          Every question below is optional and can be changed later in Settings. You never
          need to upload a personal photograph to use the digital wardrobe.
        </p>

        <div className="mt-10 space-y-10">
          <section className="border-t border-border pt-8">
            <h2 className="font-editorial text-2xl font-medium text-ink">
              1. Preferred Style Directions
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              Select any that resonate with you.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              {STYLE_OPTIONS.map((style) => {
                const active = selectedStyles.includes(style);
                return (
                  <button
                    key={style}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleStyle(style)}
                    className={cn(
                      'inline-flex items-center gap-2 border px-4 py-2.5 text-xs font-medium uppercase tracking-[0.12em] transition-colors',
                      active
                        ? 'border-ink bg-ink text-canvas'
                        : 'border-border-strong bg-paper text-ink-secondary hover:border-ink hover:text-ink',
                    )}
                  >
                    {active && <Check className="h-3.5 w-3.5" />}
                    {STYLE_LABELS[style]}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="border-t border-border pt-8">
            <h2 className="font-editorial text-2xl font-medium text-ink">
              2. Common Occasions
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              Helps gap analysis highlight underrepresented situations.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              {OCCASION_OPTIONS.map((occ) => {
                const active = selectedOccasions.includes(occ);
                return (
                  <button
                    key={occ}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleOccasion(occ)}
                    className={cn(
                      'inline-flex items-center gap-2 border px-4 py-2.5 text-xs font-medium uppercase tracking-[0.12em] transition-colors',
                      active
                        ? 'border-ink bg-ink text-canvas'
                        : 'border-border-strong bg-paper text-ink-secondary hover:border-ink hover:text-ink',
                    )}
                  >
                    {active && <Check className="h-3.5 w-3.5" />}
                    {OCCASION_LABELS[occ]}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="grid gap-6 border-t border-border pt-8 sm:grid-cols-2">
            <div>
              <Label htmlFor="onboard-presentation" className="mb-2">
                Style Presentation (Optional)
              </Label>
              <Input
                id="onboard-presentation"
                placeholder="e.g., Menswear, Womenswear, Unisex"
                value={presentation}
                onChange={(e) => setPresentation(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="onboard-city" className="mb-2">
                City for Weather Context (Optional)
              </Label>
              <Input
                id="onboard-city"
                placeholder="e.g., London, Mumbai, Tokyo"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            </div>
          </section>

          <section className="border border-border-strong bg-surface p-6">
            <div className="flex items-start gap-3">
              <Shield className="mt-0.5 h-5 w-5 shrink-0 text-taupe" />
              <div className="space-y-3">
                <h2 className="font-editorial text-2xl font-medium text-ink">
                  Image Processing &amp; Privacy Notice
                </h2>
                <p className="text-xs leading-relaxed text-ink-secondary">
                  Wardrobe photos are stored privately for your account only (no-card D1
                  chunked storage). Optional AI analysis never runs without your consent.
                  Face or body photographs for Virtual Try-On require a separate explicit
                  consent step and are never used to train models.
                </p>
                <label className="flex cursor-pointer items-start gap-3 pt-1 text-xs text-ink">
                  <input
                    type="checkbox"
                    checked={consentChecked}
                    onChange={(e) => setConsentChecked(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-ink"
                  />
                  <span>
                    I understand how uploaded garment images are processed privately and
                    can be deleted at any time.
                  </span>
                </label>
              </div>
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-7">
            <Button
              variant="ghost"
              disabled={saving}
              onClick={() => handleContinue(true)}
            >
              Skip for now
            </Button>
            <Button size="lg" disabled={saving} onClick={() => handleContinue(false)}>
              {saving ? 'Saving...' : 'Continue to Studio'}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
