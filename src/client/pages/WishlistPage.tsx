import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, ShoppingBag } from 'lucide-react';
import { z } from 'zod';
import {
  CATEGORY_LABELS,
  WishlistItemInputSchema,
  type WishlistItemInput,
} from '@shared/schemas';

type WishlistFormValues = z.input<typeof WishlistItemInputSchema>;
import { PageHeader, ProviderNotice } from '@/components/shared/Common';
import { Button } from '@/components/ui/Button';
import { Card, EmptyState } from '@/components/ui/Display';
import { Input, Label, Select, Textarea } from '@/components/ui/FormControls';
import { useToast } from '@/components/ui/Toast';

export function WishlistPage() {
  const { notify } = useToast();
  const [showForm, setShowForm] = React.useState(false);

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
    notify({
      tone: 'info',
      title: 'Wishlist entry validated',
      description: `"${values.title}" passed validation. Persistence to Cloudflare D1 arrives in Milestone 7.`,
    });
    form.reset();
    setShowForm(false);
  };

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
          description="No live shopping feed provider is configured. All merchant URLs and budgets remain user-entered until a real shopping API is selected."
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
              <Button type="submit">Validate Entry</Button>
            </div>
          </form>
        </Card>
      )}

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
    </div>
  );
}
