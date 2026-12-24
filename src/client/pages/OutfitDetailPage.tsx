import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Heart, Layers, Shirt, Trash2 } from 'lucide-react';
import { formatColourLabel } from '@shared/schemas';
import { PageHeader } from '@/components/shared/Common';
import { ColourSwatchDot } from '@/components/ui/ColourPicker';
import { Button } from '@/components/ui/Button';
import { Badge, Card, EmptyState, Skeleton } from '@/components/ui/Display';
import { useSession } from '@/hooks/useSession';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api';
import { OutfitCompositionCard } from '@/components/outfit/OutfitCompositionCard';

export function OutfitDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const { isAuthenticated } = useSession();

  const query = useQuery({
    queryKey: ['outfit', id],
    queryFn: () => api.getOutfit(id!),
    enabled: Boolean(id && isAuthenticated),
  });

  const favMutation = useMutation({
    mutationFn: (next: boolean) => api.updateOutfit(id!, { isFavourite: next }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['outfit', id] });
      queryClient.invalidateQueries({ queryKey: ['outfits'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.deleteOutfit(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['outfits'] });
      notify({ tone: 'success', title: 'Outfit deleted' });
      navigate('/app/stylist');
    },
  });

  const outfit = query.data?.outfit;

  return (
    <div>
      <Link
        to="/app/stylist"
        className="mb-5 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-ink-secondary hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to AI Stylist
      </Link>

      {query.isLoading && (
        <div className="space-y-4">
          <Skeleton className="h-10 w-1/2" />
          <Skeleton className="h-64 w-full" />
        </div>
      )}

      {!query.isLoading && !outfit && (
        <EmptyState
          icon={<Layers className="h-5 w-5" strokeWidth={1.5} />}
          kicker="Not Found"
          title="Outfit not found"
          description="Sign in with the owning account or return to the AI Stylist to generate and save outfits."
          action={
            <Link to="/app/stylist">
              <Button variant="secondary">Return to Stylist</Button>
            </Link>
          }
        />
      )}

      {outfit && (
        <>
          <PageHeader
            kicker={`${outfit.occasion} · ${outfit.style}`}
            title={outfit.title}
            description={outfit.explanation}
            actions={
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => favMutation.mutate(!outfit.isFavourite)}
                >
                  <Heart
                    className={`h-3.5 w-3.5 ${
                      outfit.isFavourite ? 'fill-ink text-ink' : ''
                    }`}
                  />
                  {outfit.isFavourite ? 'Favourited' : 'Favourite'}
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => deleteMutation.mutate()}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </Button>
              </>
            }
          />

          <div className="mb-10">
            <OutfitCompositionCard title={outfit.title} items={outfit.items} />
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {outfit.items.map((item) => (
              <Card key={item.id} className="overflow-hidden">
                <div className="aspect-[4/5] bg-surface">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-ink-muted">
                      <Shirt className="h-8 w-8" strokeWidth={1.3} />
                    </div>
                  )}
                </div>
                <div className="p-5">
                  <Badge tone="neutral">{item.category}</Badge>
                  <h2 className="mt-2 font-editorial text-2xl font-medium text-ink">
                    {item.name}
                  </h2>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-secondary">
                    <ColourSwatchDot colour={item.primaryColour} size="xs" />
                    <span>{formatColourLabel(item.primaryColour)}</span>
                  </p>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
