import * as React from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Heart,
  Plus,
  Search,
  Shirt,
  SlidersHorizontal,
  Trash2,
  Sparkles,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  STATUS_LABELS,
  formatColourLabel,
  type ItemStatus,
  type WardrobeCategory,
} from '@shared/schemas';
import { PageHeader, InlineNotice } from '@/components/shared/Common';
import { ColourSwatchDot } from '@/components/ui/ColourPicker';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/FormControls';
import { Badge, Card, EmptyState, Skeleton } from '@/components/ui/Display';
import { useToast } from '@/components/ui/Toast';
import { useSession } from '@/hooks/useSession';
import { api, type WardrobeItemDto } from '@/lib/api';

export function WardrobePage() {
  const { isAuthenticated } = useSession();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = React.useState('');
  const [category, setCategory] = React.useState<WardrobeCategory | 'all'>('all');
  const [status, setStatus] = React.useState<ItemStatus | 'all'>('all');
  const [sort, setSort] = React.useState<'newest' | 'name' | 'category'>('newest');
  const [showOriginalIds, setShowOriginalIds] = React.useState<Record<string, boolean>>(
    {},
  );

  const query = useQuery({
    queryKey: ['wardrobe', { search, category, status, sort }],
    queryFn: () => api.listWardrobe({ q: search.trim(), category, status, sort }),
    enabled: isAuthenticated,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteWardrobeItem(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wardrobe'] });
      notify({ tone: 'success', title: 'Garment deleted' });
    },
    onError: () => {
      notify({ tone: 'error', title: 'Could not delete garment' });
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, nextStatus }: { id: string; nextStatus: ItemStatus }) =>
      api.updateWardrobeItem(id, { status: nextStatus }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wardrobe'] });
    },
  });

  const analyseMutation = useMutation({
    mutationFn: (id: string) => api.analyseWardrobeItem(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wardrobe'] });
      notify({
        tone: 'success',
        title: 'AI suggestions received',
        description: 'Review estimated fields carefully before confirming.',
      });
    },
    onError: (err) => {
      notify({
        tone: 'info',
        title: 'Photo tagging unavailable',
        description:
          err instanceof Error
            ? err.message
            : 'Automatic photo tagging is not available yet. You can add details manually.',
      });
    },
  });

  const items = query.data?.items ?? [];

  return (
    <div>
      <PageHeader
        kicker="Digital Closet"
        title="Wardrobe"
        description="Search, filter, and organise every garment you own. Your original photo is always kept one tap away."
        actions={
          <Link to="/app/wardrobe/new">
            <Button>
              <Plus className="h-4 w-4" />
              Add Item
            </Button>
          </Link>
        }
      />

      {!isAuthenticated && (
        <div className="mb-7">
          <InlineNotice
            title="Sign In Required to Save"
            description="Create a free account to upload photos and store your wardrobe privately."
          />
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="mb-8 grid gap-3 border border-border bg-paper p-4 sm:grid-cols-2 lg:grid-cols-12">
        <div className="relative lg:col-span-5">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <Input
            type="search"
            aria-label="Search wardrobe items"
            placeholder="Search by name, brand, colour, or tag..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="lg:col-span-3">
          <Select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => setCategory(e.target.value as WardrobeCategory | 'all')}
          >
            <option value="all">All Categories</option>
            {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </Select>
        </div>
        <div className="lg:col-span-2">
          <Select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => setStatus(e.target.value as ItemStatus | 'all')}
          >
            <option value="all">All Statuses</option>
            {Object.entries(STATUS_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </Select>
        </div>
        <div className="lg:col-span-2">
          <Select
            aria-label="Sort items"
            value={sort}
            onChange={(e) => setSort(e.target.value as 'newest' | 'name' | 'category')}
          >
            <option value="newest">Newest</option>
            <option value="name">Name (A–Z)</option>
            <option value="category">Category</option>
          </Select>
        </div>
      </div>

      {isAuthenticated && query.isLoading && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i} className="space-y-3 p-4">
              <Skeleton className="aspect-[4/5] w-full" />
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
            </Card>
          ))}
        </div>
      )}

      {(!isAuthenticated || (!query.isLoading && items.length === 0)) && (
        <EmptyState
          icon={<Shirt className="h-5 w-5" strokeWidth={1.5} />}
          kicker={isAuthenticated ? '0 Garments Stored' : 'Private Closet'}
          title={
            !isAuthenticated
              ? 'Sign in to view your wardrobe'
              : 'Your digital closet is empty'
          }
          description={
            !isAuthenticated
              ? 'Once signed in, every garment photo you upload is stored privately for your account only.'
              : search || category !== 'all' || status !== 'all'
                ? 'No garments match the current search or filter criteria.'
                : 'Start by photographing a garment you own. Use the item editor to adjust lighting non-destructively before saving.'
          }
          action={
            <>
              {isAuthenticated ? (
                <Link to="/app/wardrobe/new">
                  <Button>
                    <Plus className="h-4 w-4" />
                    Add First Garment
                  </Button>
                </Link>
              ) : (
                <Link to="/auth?mode=signup">
                  <Button>Create Account</Button>
                </Link>
              )}
              {(search || category !== 'all' || status !== 'all') && (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearch('');
                    setCategory('all');
                    setStatus('all');
                  }}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Clear Filters
                </Button>
              )}
            </>
          }
        />
      )}

      {items.length > 0 && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item: WardrobeItemDto) => {
            const hasPhoto = Boolean(item.originalImageUrl || item.enhancedImageUrl);
            const viewingOriginal = Boolean(showOriginalIds[item.id]);
            const imgUrl = hasPhoto
              ? viewingOriginal
                ? (item.originalImageUrl ?? item.enhancedImageUrl)
                : `/api/v1/media/cutout/${encodeURIComponent(item.id)}`
              : null;
            const isFav = item.status === 'favourite';
            return (
              <Card key={item.id} className="flex flex-col overflow-hidden">
                <div
                  className="relative aspect-[4/5]"
                  style={{ backgroundColor: '#F7F5F1' }}
                >
                  {imgUrl ? (
                    <img
                      src={imgUrl}
                      alt={item.name}
                      loading="lazy"
                      className={`h-full w-full ${viewingOriginal ? 'object-cover' : 'object-contain p-3'}`}
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-ink-muted">
                      <Shirt className="h-10 w-10" strokeWidth={1.2} />
                    </div>
                  )}
                  <div className="absolute top-3 left-3 flex gap-1.5">
                    <Badge tone={isFav ? 'ink' : 'neutral'}>
                      {STATUS_LABELS[item.status as ItemStatus] ?? item.status}
                    </Badge>
                  </div>
                  {hasPhoto && (
                    <button
                      type="button"
                      onClick={() =>
                        setShowOriginalIds((prev) => ({
                          ...prev,
                          [item.id]: !prev[item.id],
                        }))
                      }
                      className="absolute right-3 bottom-3 border border-border-strong bg-paper/95 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.12em] text-ink transition-colors hover:border-ink"
                    >
                      {viewingOriginal ? 'View Cutout' : 'View Original'}
                    </button>
                  )}
                </div>
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <p className="editorial-kicker">
                      {CATEGORY_LABELS[item.category]} · {item.subcategory}
                    </p>
                    <h2 className="mt-1 font-editorial text-2xl font-medium text-ink">
                      {item.name}
                    </h2>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-secondary">
                      <ColourSwatchDot colour={item.primaryColour} size="xs" />
                      <span>
                        {formatColourLabel(item.primaryColour)}
                        {item.brand ? ` · ${item.brand}` : ''}
                        {item.material ? ` · ${item.material}` : ''}
                      </span>
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label={isFav ? 'Remove favourite' : 'Mark favourite'}
                        onClick={() =>
                          statusMutation.mutate({
                            id: item.id,
                            nextStatus: isFav ? 'active' : 'favourite',
                          })
                        }
                        className="flex h-8 w-8 items-center justify-center border border-border text-ink-secondary hover:border-ink hover:text-ink"
                      >
                        <Heart
                          className={`h-3.5 w-3.5 ${isFav ? 'fill-ink text-ink' : ''}`}
                        />
                      </button>
                      {item.originalObjectKey && (
                        <button
                          type="button"
                          aria-label="Suggest details from photo"
                          title="Suggest details from photo"
                          onClick={() => analyseMutation.mutate(item.id)}
                          className="flex h-8 w-8 items-center justify-center border border-border text-ink-secondary hover:border-ink hover:text-ink"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label={`Delete ${item.name}`}
                      onClick={() => deleteMutation.mutate(item.id)}
                      className="flex h-8 w-8 items-center justify-center border border-border text-ink-muted hover:border-danger hover:text-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
