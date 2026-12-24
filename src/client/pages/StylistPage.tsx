import * as React from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Sparkles, AlertCircle, Plus, Bookmark, Heart, Trash2 } from 'lucide-react';
import {
  CATEGORY_LABELS,
  OCCASION_LABELS,
  STYLE_LABELS,
  type Occasion,
  type StyleDirection,
} from '@shared/schemas';
import { PageHeader, ProviderNotice } from '@/components/shared/Common';
import { Button } from '@/components/ui/Button';
import { Badge, Card, EmptyState } from '@/components/ui/Display';
import { Input, Label, Select } from '@/components/ui/FormControls';
import { useToast } from '@/components/ui/Toast';
import { useProvidersStatus } from '@/hooks/useProvidersStatus';
import { useSession } from '@/hooks/useSession';
import { api, type GeneratedOutfitDto } from '@/lib/api';
import { OutfitCompositionCard } from '@/components/outfit/OutfitCompositionCard';

export function StylistPage() {
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useSession();
  const { data: providersData } = useProvidersStatus();
  const textProviderActive =
    providersData?.providers.find((p) => p.id === 'textGeneration')?.configured ?? false;

  const [mode, setMode] = React.useState<'wardrobe_only' | 'trend_inspired'>(
    'wardrobe_only',
  );
  const [occasion, setOccasion] = React.useState<Occasion>('everyday');
  const [style, setStyle] = React.useState<StyleDirection>('minimal');
  const [count, setCount] = React.useState(3);
  const [excludeColour, setExcludeColour] = React.useState('');
  const [generated, setGenerated] = React.useState<GeneratedOutfitDto[]>([]);
  const [engineUsed, setEngineUsed] = React.useState<string | null>(null);
  const [generating, setGenerating] = React.useState(false);

  const savedQuery = useQuery({
    queryKey: ['outfits'],
    queryFn: api.listOutfits,
    enabled: isAuthenticated,
  });

  const saveMutation = useMutation({
    mutationFn: (outfit: GeneratedOutfitDto) =>
      api.saveOutfit({
        title: outfit.title,
        occasion: outfit.occasion,
        style: outfit.style,
        explanation: outfit.explanation,
        source: outfit.source,
        itemIds: outfit.itemIds,
        missingSuggestions: outfit.missingSuggestions,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['outfits'] });
      notify({ tone: 'success', title: 'Outfit saved to your closet' });
    },
    onError: (err) => {
      notify({
        tone: 'error',
        title: 'Could not save outfit',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    },
  });

  const favMutation = useMutation({
    mutationFn: ({ id, isFavourite }: { id: string; isFavourite: boolean }) =>
      api.updateOutfit(id, { isFavourite }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['outfits'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteOutfit(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['outfits'] });
      notify({ tone: 'success', title: 'Outfit deleted' });
    },
  });

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      notify({
        tone: 'info',
        title: 'Sign in required',
        description: 'Sign in to generate outfits from your real wardrobe items.',
      });
      return;
    }

    setGenerating(true);
    try {
      const excludedColours = excludeColour
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      const res = await api.generateOutfits({
        mode,
        occasion,
        style,
        count,
        excludedColours,
        excludedCategories: [],
        excludedItemIds: [],
        useWeatherContext: false,
      });
      setGenerated(res.outfits);
      setEngineUsed(res.engine);
      if (res.outfits.length === 0) {
        notify({
          tone: 'info',
          title: 'Add more garments first',
          description:
            'Add at least one top and one bottom (or festive wear) to generate real outfit combinations.',
        });
      }
    } catch (err) {
      notify({
        tone: 'error',
        title: 'Unable to generate outfits',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setGenerating(false);
    }
  };

  const savedOutfits = savedQuery.data?.outfits ?? [];

  return (
    <div>
      <PageHeader
        kicker="Outfit Generator"
        title="AI Stylist"
        description="Build balanced combinations strictly from garments you genuinely own. Every pairing explains colour harmony, formality, and balance."
      />

      <div className="mb-8">
        <ProviderNotice
          title={
            textProviderActive
              ? 'AI Ranking & Explanations Active'
              : 'Deterministic Rule Engine Active (No API Key Needed)'
          }
          description={
            textProviderActive
              ? 'Server-side AI ranks combinations and every returned item ID is strictly validated against your wardrobe.'
              : 'Runs locally on colour harmony, formality balance, occasion match, and recent wear history — zero paid AI key required.'
          }
        />
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <Card className="h-fit p-6 lg:col-span-4">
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
                  Missing pieces are clearly labelled as shopping suggestions.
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
                Suggestions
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
                Exclude Colours (Comma-separated)
              </Label>
              <Input
                id="stylist-exclude"
                placeholder="e.g., Burgundy, Navy"
                value={excludeColour}
                onChange={(e) => setExcludeColour(e.target.value)}
              />
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={generating}>
              <Sparkles className="h-4 w-4" />
              {generating ? 'Generating...' : 'Generate Outfits'}
            </Button>
          </form>
        </Card>

        <div className="space-y-8 lg:col-span-8">
          {generated.length > 0 ? (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-editorial text-2xl font-medium text-ink">
                  Suggested Outfits ({generated.length})
                </h2>
                {engineUsed && (
                  <Badge tone="neutral">
                    {engineUsed === 'gemini_ranked' ? 'AI Ranked' : 'Rule Engine'}
                  </Badge>
                )}
              </div>
              {generated.map((outfit, idx) => (
                <Card key={`${outfit.title}-${idx}`} className="p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="editorial-kicker">
                        {OCCASION_LABELS[outfit.occasion]} · {STYLE_LABELS[outfit.style]}{' '}
                        · Score {outfit.score}/100
                      </p>
                      <h3 className="mt-1 font-editorial text-2xl font-medium text-ink">
                        {outfit.title}
                      </h3>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={saveMutation.isPending}
                      onClick={() => saveMutation.mutate(outfit)}
                    >
                      <Bookmark className="h-3.5 w-3.5" />
                      Save Outfit
                    </Button>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-ink-secondary">
                    {outfit.explanation}
                  </p>

                  <div className="mt-5">
                    <OutfitCompositionCard title={outfit.title} items={outfit.items} />
                  </div>

                  <div className="mt-5 grid gap-2 sm:grid-cols-2">
                    {outfit.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between border border-border bg-surface/60 px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-ink">{item.name}</span>
                        <span className="text-ink-muted">
                          {item.primaryColour} · {CATEGORY_LABELS[item.category]}
                        </span>
                      </div>
                    ))}
                  </div>

                  {outfit.missingSuggestions.length > 0 && (
                    <div className="mt-4 border-t border-border pt-3">
                      <p className="editorial-kicker mb-2">
                        Optional Shopping Suggestions (Not Owned)
                      </p>
                      {outfit.missingSuggestions.map((m, i) => (
                        <p key={i} className="text-xs text-ink-muted">
                          •{' '}
                          <strong className="text-ink-secondary">{m.suggestion}:</strong>{' '}
                          {m.reason}
                        </p>
                      ))}
                    </div>
                  )}
                </Card>
              ))}
            </section>
          ) : (
            <EmptyState
              icon={<Sparkles className="h-5 w-5" strokeWidth={1.5} />}
              kicker="Grounded Recommendations"
              title="Ready when your closet is"
              description={
                isAuthenticated
                  ? 'Choose an occasion and style direction to generate combinations from your saved garments.'
                  : 'Sign in and add real items to your wardrobe to generate grounded outfit combinations.'
              }
              action={
                <Link to={isAuthenticated ? '/app/wardrobe/new' : '/auth?mode=signup'}>
                  <Button>
                    <Plus className="h-4 w-4" />
                    {isAuthenticated ? 'Add Garment' : 'Create Account'}
                  </Button>
                </Link>
              }
            />
          )}

          {savedOutfits.length > 0 && (
            <section className="space-y-4 border-t border-border pt-8">
              <h2 className="font-editorial text-2xl font-medium text-ink">
                Saved Outfits ({savedOutfits.length})
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {savedOutfits.map((outfit) => (
                  <Card key={outfit.id} className="flex flex-col justify-between p-5">
                    <div>
                      <p className="editorial-kicker">
                        {outfit.occasion} · {outfit.items.length} pieces
                      </p>
                      <Link
                        to={`/app/outfits/${outfit.id}`}
                        className="mt-1 block font-editorial text-2xl font-medium text-ink hover:underline"
                      >
                        {outfit.title}
                      </Link>
                      <p className="mt-2 line-clamp-2 text-xs text-ink-secondary">
                        {outfit.explanation}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                      <button
                        type="button"
                        aria-label="Toggle favourite"
                        onClick={() =>
                          favMutation.mutate({
                            id: outfit.id,
                            isFavourite: !outfit.isFavourite,
                          })
                        }
                        className="flex h-8 w-8 items-center justify-center border border-border text-ink-secondary hover:border-ink"
                      >
                        <Heart
                          className={`h-3.5 w-3.5 ${
                            outfit.isFavourite ? 'fill-ink text-ink' : ''
                          }`}
                        />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${outfit.title}`}
                        onClick={() => deleteMutation.mutate(outfit.id)}
                        className="flex h-8 w-8 items-center justify-center border border-border text-ink-muted hover:border-danger hover:text-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
