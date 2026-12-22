import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { z } from 'zod';
import {
  CATEGORY_LABELS,
  WishlistItemInputSchema,
  type WishlistItemInput,
} from '@shared/schemas';
import { PageHeader, ProviderNotice } from '@/components/shared/Common';
import { Button } from '@/components/ui/Button';
import { Badge, Card, EmptyState } from '@/components/ui/Display';
import { Input, Label, Select, Textarea } from '@/components/ui/FormControls';
import { useToast } from '@/components/ui/Toast';
import { useSession } from '@/hooks/useSession';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';

type WishlistFormValues = z.input<typeof WishlistItemInputSchema>;

export function WishlistPage() {
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useSession();
  const [showForm, setShowForm] = React.useState(false);

  const query = useQuery({
    queryKey: ['wishlist'],
    queryFn: api.listWishlist,
    enabled: isAuthenticated,
  });

  const createMutation = useMutation({
    mutationFn: api.createWishlist,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
      notify({ tone: 'success', title: 'Wishlist item saved' });
      form.reset();
      setShowForm(false);
    },
    onError: (err) => {
      notify({
        tone: 'error',
        title: 'Could not save wishlist item',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: 'saved' | 'dismissed' | 'purchased';
    }) => api.updateWishlistStatus(id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['wishlist'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteWishlist(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
      notify({ tone: 'success', title: 'Wishlist item deleted' });
    },
  });

  const form = useForm<WishlistFormValues, unknown, WishlistItemInput>({
    resolver: zodResolver(WishlistItemInputSchema),
    defaultValues: {
      title: '',
      category: 'outerwear',
      suggestedColours: [],
      reason: '',
      preferredShops: '',
      sourceUrl: '',
    },
  });

  const onSubmit = (values: WishlistItemInput) => {
    if (!isAuthenticated) {
      notify({
        tone: 'info',
        title: 'Sign in required',
        description: 'Sign in to save wishlist entries privately.',
      });
      return;
    }
    createMutation.mutate(values);
  };

  const items = query.data?.items ?? [];

  return (
    <div>
      <PageHeader
        kicker="Intentional Shopping"
        title="Wishlist"
        description="Track considered purchases tied directly to real wardrobe gaps, budgets, and preferred shops."
        actions={
          <Button onClick={() => setShowForm((prev) => !prev)}>
            <Plus className="h-4 w-4" />
            {showForm ? 'Close Form' : 'Add Wishlist Item'}
          </Button>
        }
      />

      <div className="mb-8">
        <ProviderNotice
          title="No Fabricated Prices or Links"
          description="No live shopping feed provider is configured. All merchant URLs and budgets remain user-entered."
        />
      </div>

      {showForm && (
        <Card className="mb-8 p-6">
          <h2 className="font-editorial text-2xl font-medium text-ink">
            New Wishlist Entry
          </h2>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="mt-5 grid gap-5 sm:grid-cols-2"
            noValidate
          >
            <div>
              <Label htmlFor="wish-title" className="mb-2">
                Item Title *
              </Label>
              <Input
                id="wish-title"
                placeholder="e.g., Navy Merino Crewneck"
                {...form.register('title')}
              />
              {form.formState.errors.title && (
                <p className="mt-1.5 text-xs text-danger">
                  {form.formState.errors.title.message}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="wish-category" className="mb-2">
                Category *
              </Label>
              <Select id="wish-category" {...form.register('category')}>
                {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <Label htmlFor="wish-budget" className="mb-2">
                Target Budget (Optional)
              </Label>
              <Input
                id="wish-budget"
                type="number"
                min={0}
                placeholder="120"
                {...form.register('budget')}
              />
            </div>

            <div>
              <Label htmlFor="wish-url" className="mb-2">
                Real Product URL (Optional)
              </Label>
              <Input
                id="wish-url"
                type="url"
                placeholder="https://..."
                {...form.register('sourceUrl')}
              />
              {form.formState.errors.sourceUrl && (
                <p className="mt-1.5 text-xs text-danger">
                  {form.formState.errors.sourceUrl.message}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="wish-reason" className="mb-2">
                Wardrobe Gap Reason *
              </Label>
              <Textarea
                id="wish-reason"
                placeholder="Explain which gap this fills and which owned pieces it pairs with..."
                {...form.register('reason')}
              />
              {form.formState.errors.reason && (
                <p className="mt-1.5 text-xs text-danger">
                  {form.formState.errors.reason.message}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-3 sm:col-span-2">
              <Button variant="secondary" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Saving...' : 'Save Entry'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {items.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-5 w-5" strokeWidth={1.5} />}
          kicker="0 Saved Items"
          title="Your wishlist is clear"
          description="Save high-versatility pieces identified through gap analysis, set a budget, and dismiss or mark items purchased."
          action={
            <Button variant="secondary" onClick={() => setShowForm(true)}>
              <Plus className="h-4 w-4" />
              Add First Entry
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => (
            <Card key={item.id} className="flex flex-col justify-between p-6">
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <Badge
                    tone={
                      item.status === 'purchased'
                        ? 'success'
                        : item.status === 'dismissed'
                          ? 'neutral'
                          : 'ink'
                    }
                  >
                    {item.status}
                  </Badge>
                  {item.budget !== null && (
                    <span className="text-xs font-medium text-ink">
                      Budget: {formatCurrency(item.budget)}
                    </span>
                  )}
                </div>
                <h3 className="font-editorial text-2xl font-medium text-ink">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                  {item.reason}
                </p>
                {item.sourceUrl && (
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 text-xs text-taupe underline underline-offset-4 hover:text-ink"
                  >
                    Product link
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                <div className="flex flex-wrap gap-2">
                  {(['saved', 'purchased', 'dismissed'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => statusMutation.mutate({ id: item.id, status: s })}
                      className={`border px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.1em] ${
                        item.status === s
                          ? 'border-ink bg-ink text-canvas'
                          : 'border-border text-ink-secondary hover:border-ink'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  aria-label={`Delete ${item.title}`}
                  onClick={() => deleteMutation.mutate(item.id)}
                  className="flex h-8 w-8 items-center justify-center border border-border text-ink-muted hover:border-danger hover:text-danger"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
