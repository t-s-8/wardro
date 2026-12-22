import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, Check, Plus, Trash2 } from 'lucide-react';
import { OCCASION_LABELS } from '@shared/schemas';
import { PageHeader, ProviderNotice } from '@/components/shared/Common';
import { Badge, Card } from '@/components/ui/Display';
import { Button } from '@/components/ui/Button';
import { Input, Label, Select } from '@/components/ui/FormControls';
import { useToast } from '@/components/ui/Toast';
import { useSession } from '@/hooks/useSession';
import { api } from '@/lib/api';

function getTodayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function PlannerPage() {
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const { isAuthenticated, profile } = useSession();

  const [plannedDate, setPlannedDate] = React.useState(getTodayIso());
  const [occasion, setOccasion] = React.useState('everyday');
  const [outfitId, setOutfitId] = React.useState('');
  const [notes, setNotes] = React.useState('');

  const plannerQuery = useQuery({
    queryKey: ['planner'],
    queryFn: api.getPlanner,
    enabled: isAuthenticated,
  });
  const outfitsQuery = useQuery({
    queryKey: ['outfits'],
    queryFn: api.listOutfits,
    enabled: isAuthenticated,
  });

  const addMutation = useMutation({
    mutationFn: api.createPlannerEntry,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['planner'] });
      setNotes('');
      notify({ tone: 'success', title: 'Look scheduled' });
    },
    onError: (err) => {
      notify({
        tone: 'error',
        title: 'Could not schedule look',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    },
  });

  const wornMutation = useMutation({
    mutationFn: (id: string) => api.markPlannerWorn(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['planner'] });
      notify({ tone: 'success', title: 'Marked as worn' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deletePlannerEntry(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['planner'] }),
  });

  const trackingEnabled = profile?.wearTrackingEnabled ?? true;
  const entries = plannerQuery.data?.entries ?? [];
  const history = plannerQuery.data?.history ?? [];
  const outfits = outfitsQuery.data?.outfits ?? [];

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      notify({
        tone: 'info',
        title: 'Sign in required',
        description: 'Sign in to schedule outfits and record wear history.',
      });
      return;
    }
    addMutation.mutate({
      plannedDate,
      occasion,
      outfitId: outfitId || null,
      notes: notes.trim() || undefined,
    });
  };

  return (
    <div>
      <PageHeader
        kicker="Weekly Rotation"
        title="Outfit Planner"
        description="Assign saved outfits to upcoming dates, mark looks as worn, and prevent repetition using recent wear history."
        actions={
          <Badge tone={trackingEnabled ? 'success' : 'neutral'}>
            Wear Tracking: {trackingEnabled ? 'On' : 'Off'}
          </Badge>
        }
      />

      {!isAuthenticated && (
        <div className="mb-8">
          <ProviderNotice
            title="Sign In to Save Your Calendar"
            description="Schedule looks across upcoming dates and log wear history privately once signed in."
          />
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        <Card className="h-fit p-6 lg:col-span-4">
          <h2 className="font-editorial text-2xl font-medium text-ink">
            Schedule a Look
          </h2>
          <form onSubmit={handleAdd} className="mt-5 space-y-4">
            <div>
              <Label htmlFor="pln-date" className="mb-2">
                Date
              </Label>
              <Input
                id="pln-date"
                type="date"
                value={plannedDate}
                onChange={(e) => setPlannedDate(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="pln-occ" className="mb-2">
                Occasion
              </Label>
              <Select
                id="pln-occ"
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
              >
                {Object.entries(OCCASION_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="pln-outfit" className="mb-2">
                Saved Outfit (Optional)
              </Label>
              <Select
                id="pln-outfit"
                value={outfitId}
                onChange={(e) => setOutfitId(e.target.value)}
              >
                <option value="">No outfit linked yet</option>
                {outfits.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.title}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="pln-notes" className="mb-2">
                Notes (Optional)
              </Label>
              <Input
                id="pln-notes"
                placeholder="e.g., Office presentation"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full" disabled={addMutation.isPending}>
              <Plus className="h-4 w-4" />
              {addMutation.isPending ? 'Scheduling...' : 'Add to Calendar'}
            </Button>
          </form>
        </Card>

        <div className="space-y-8 lg:col-span-8">
          <section className="space-y-3">
            <h2 className="font-editorial text-2xl font-medium text-ink">
              Upcoming Entries ({entries.length})
            </h2>
            {entries.length === 0 ? (
              <Card className="flex flex-col items-center justify-center p-10 text-center">
                <CalendarDays className="mb-2 h-5 w-5 text-ink-muted" strokeWidth={1.4} />
                <p className="text-xs text-ink-muted">No planned outfits yet.</p>
              </Card>
            ) : (
              entries.map((entry) => (
                <Card
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-4 p-5"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-editorial text-xl font-medium text-ink">
                        {entry.plannedDate}
                      </span>
                      <Badge tone={entry.worn ? 'success' : 'neutral'}>
                        {entry.worn ? 'Worn' : entry.occasion}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-ink-secondary">
                      {entry.outfitTitle ?? 'Custom entry'}
                      {entry.notes ? ` · ${entry.notes}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {!entry.worn && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => wornMutation.mutate(entry.id)}
                      >
                        <Check className="h-3.5 w-3.5" />
                        Mark Worn
                      </Button>
                    )}
                    <button
                      type="button"
                      aria-label="Delete planner entry"
                      onClick={() => deleteMutation.mutate(entry.id)}
                      className="flex h-9 w-9 items-center justify-center border border-border text-ink-muted hover:border-danger hover:text-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </Card>
              ))
            )}
          </section>

          {history.length > 0 && (
            <section className="space-y-3 border-t border-border pt-6">
              <h2 className="font-editorial text-2xl font-medium text-ink">
                Recent Wear History ({history.length})
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {history.map((h) => (
                  <Card key={h.id} className="p-4 text-xs">
                    <p className="font-medium text-ink">{h.wornOn}</p>
                    <p className="mt-1 text-ink-muted">
                      {h.notes ?? 'Logged from planner'}
                    </p>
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
