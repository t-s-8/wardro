import * as React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, AlertCircle, Plus } from 'lucide-react';
import {
  OCCASION_LABELS,
  STYLE_LABELS,
  type Occasion,
  type StyleDirection,
} from '@shared/schemas';
import { PageHeader, ProviderNotice } from '@/components/shared/Common';
import { Button } from '@/components/ui/Button';
import { Card, EmptyState } from '@/components/ui/Display';
import { Input, Label, Select } from '@/components/ui/FormControls';
import { useToast } from '@/components/ui/Toast';
import { useProvidersStatus } from '@/hooks/useProvidersStatus';

export function StylistPage() {
  const { notify } = useToast();
  const { data } = useProvidersStatus();
  const textProviderActive =
    data?.providers.find((p) => p.id === 'textGeneration')?.configured ?? false;

  const [mode, setMode] = React.useState<'wardrobe_only' | 'trend_inspired'>(
    'wardrobe_only',
  );
  const [occasion, setOccasion] = React.useState<Occasion>('everyday');
  const [style, setStyle] = React.useState<StyleDirection>('minimal');
  const [count, setCount] = React.useState(3);
  const [excludeColour, setExcludeColour] = React.useState('');

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    notify({
      tone: 'info',
      title: 'Add garments to generate outfits',
      description:
        'WARDRO never invents garments you do not own. Once wardrobe persistence connects in Milestones 2–3, deterministic pairing will work even without an AI API key.',
    });
  };

  return (
    <div>
      <PageHeader
        kicker="Outfit Generator"
        title="AI Stylist"
        description="Build balanced combinations from garments you genuinely own. Every recommendation explains colour harmony, silhouette, formality, and season."
      />

      <div className="mb-8">
        <ProviderNotice
          title={
            textProviderActive
              ? 'AI Ranking & Explanations Configured'
              : 'Rule-Based Fallback Mode'
          }
          description={
            textProviderActive
              ? 'Your server-side provider will rank and explain validated outfits strictly using owned item IDs.'
              : 'No optional AI API key is configured. Deterministic compatibility matching works without any paid key once your wardrobe contains items.'
          }
        />
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-4">
          <form onSubmit={handleGenerate} className="space-y-5">
            <div>
              <Label className="mb-2">Generation Mode</Label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMode('wardrobe_only')}
                  className={`border px-3 py-2.5 text-[11px] font-medium uppercase tracking-[0.1em] transition-colors ${
                    mode === 'wardrobe_only'
                      ? 'border-ink bg-ink text-canvas'
                      : 'border-border-strong bg-paper text-ink-secondary hover:border-ink'
                  }`}
                >
                  Wardrobe Only
                </button>
                <button
                  type="button"
                  onClick={() => setMode('trend_inspired')}
                  className={`border px-3 py-2.5 text-[11px] font-medium uppercase tracking-[0.1em] transition-colors ${
                    mode === 'trend_inspired'
                      ? 'border-ink bg-ink text-canvas'
                      : 'border-border-strong bg-paper text-ink-secondary hover:border-ink'
                  }`}
                >
                  Trend Inspired
                </button>
              </div>
              {mode === 'trend_inspired' && (
                <p className="mt-2 flex items-start gap-1.5 text-[11px] text-ink-muted">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-taupe" />
                  Any piece you do not own will be clearly labelled as a separate shopping
                  suggestion.
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="stylist-occasion" className="mb-2">
                Occasion
              </Label>
              <Select
                id="stylist-occasion"
                value={occasion}
                onChange={(e) => setOccasion(e.target.value as Occasion)}
              >
                {Object.entries(OCCASION_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <Label htmlFor="stylist-style" className="mb-2">
                Style Direction
              </Label>
              <Select
                id="stylist-style"
                value={style}
                onChange={(e) => setStyle(e.target.value as StyleDirection)}
              >
                {Object.entries(STYLE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <Label htmlFor="stylist-count" className="mb-2">
                Number of Suggestions
              </Label>
              <Select
                id="stylist-count"
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'outfit' : 'outfits'}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <Label htmlFor="stylist-exclude" className="mb-2">
                Exclude Colours (Optional)
              </Label>
              <Input
                id="stylist-exclude"
                placeholder="e.g., Neon green, Burgundy"
                value={excludeColour}
                onChange={(e) => setExcludeColour(e.target.value)}
              />
            </div>

            <Button type="submit" className="w-full" size="lg">
              <Sparkles className="h-4 w-4" />
              Generate Outfits
            </Button>
          </form>
        </Card>

        <div className="lg:col-span-8">
          <EmptyState
            icon={<Sparkles className="h-5 w-5" strokeWidth={1.5} />}
            kicker="Grounded Recommendations"
            title="No outfits generated yet"
            description="Because your wardrobe currently has 0 saved items, WARDRO will not fabricate outfit cards. Add real items first to unlock deterministic and AI-assisted pairings."
            action={
              <Link to="/app/wardrobe/new">
                <Button>
                  <Plus className="h-4 w-4" />
                  Add First Garment
                </Button>
              </Link>
            }
          />
        </div>
      </div>
    </div>
  );
}
