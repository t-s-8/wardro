import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Compass, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { PageHeader, ProviderNotice } from '@/components/shared/Common';
import { Button } from '@/components/ui/Button';
import { Card, EmptyState } from '@/components/ui/Display';
import { Input, Label } from '@/components/ui/FormControls';
import { useToast } from '@/components/ui/Toast';
import { useSession } from '@/hooks/useSession';
import { api } from '@/lib/api';

export function InspirationPage() {
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useSession();

  const [title, setTitle] = React.useState('');
  const [sourceUrl, setSourceUrl] = React.useState('');
  const [attribution, setAttribution] = React.useState('');

  const query = useQuery({
    queryKey: ['inspiration'],
    queryFn: api.listInspiration,
    enabled: isAuthenticated,
  });

  const createMutation = useMutation({
    mutationFn: api.createInspiration,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inspiration'] });
      setTitle('');
      setSourceUrl('');
      setAttribution('');
      notify({ tone: 'success', title: 'Attributed reference saved' });
    },
    onError: (err) => {
      notify({
        tone: 'error',
        title: 'Could not save reference',
        description: err instanceof Error ? err.message : 'Check URL and attribution.',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteInspiration(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inspiration'] });
      notify({ tone: 'success', title: 'Reference deleted' });
    },
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      notify({
        tone: 'info',
        title: 'Sign in required',
        description: 'Sign in to save attributed inspiration references privately.',
      });
      return;
    }
    if (!title.trim() || !sourceUrl.trim() || !attribution.trim()) {
      notify({
        tone: 'error',
        title: 'All fields required',
        description: 'Include a title, valid source URL, and creator attribution.',
      });
      return;
    }
    createMutation.mutate({
      title: title.trim(),
      sourceUrl: sourceUrl.trim(),
      attribution: attribution.trim(),
    });
  };

  const items = query.data?.items ?? [];

  return (
    <div>
      <PageHeader
        kicker="Visual References"
        title="Fashion Inspiration"
        description="Save curated, licensed, or user-submitted reference looks with full source attribution. Zero scraping."
      />

      <div className="mb-8">
        <ProviderNotice
          title="Lawful Sources Only"
          description="WARDRO never scrapes Pinterest or rehosts unpermitted images. Every saved reference retains its original link and credit."
        />
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <Card className="h-fit p-6 lg:col-span-4">
          <h2 className="font-editorial text-2xl font-medium text-ink">
            Submit a Reference Look
          </h2>
          <form onSubmit={handleSave} className="mt-5 space-y-4">
            <div>
              <Label htmlFor="insp-title" className="mb-2">
                Look Title
              </Label>
              <Input
                id="insp-title"
                placeholder="e.g., Neutral Autumn Layering"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="insp-url" className="mb-2">
                Source URL
              </Label>
              <Input
                id="insp-url"
                type="url"
                placeholder="https://example.com/editorial-look"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="insp-attr" className="mb-2">
                Attribution / Credit
              </Label>
              <Input
                id="insp-attr"
                placeholder="Publication or creator credit"
                value={attribution}
                onChange={(e) => setAttribution(e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full" disabled={createMutation.isPending}>
              <Plus className="h-4 w-4" />
              {createMutation.isPending ? 'Saving...' : 'Save Reference'}
            </Button>
          </form>
        </Card>

        <div className="lg:col-span-8">
          {items.length === 0 ? (
            <EmptyState
              icon={<Compass className="h-5 w-5" strokeWidth={1.5} />}
              kicker="0 Saved Looks"
              title="Your inspiration board is empty"
              description="Submit permitted references to keep your style direction grounded with original source attribution."
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {items.map((item) => (
                <Card key={item.id} className="flex flex-col justify-between p-5">
                  <div>
                    <p className="editorial-kicker">{item.sourceName}</p>
                    <h3 className="mt-1 font-editorial text-2xl font-medium text-ink">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs text-ink-secondary">
                      Credit: {item.attribution}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.1em] text-ink underline underline-offset-4 hover:text-taupe"
                    >
                      Source
                      <ExternalLink className="h-3 w-3" />
                    </a>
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
      </div>
    </div>
  );
}
