import * as React from 'react';
import { Compass, Plus } from 'lucide-react';
import { PageHeader, ProviderNotice } from '@/components/shared/Common';
import { Button } from '@/components/ui/Button';
import { Card, EmptyState } from '@/components/ui/Display';
import { Input, Label } from '@/components/ui/FormControls';
import { useToast } from '@/components/ui/Toast';

export function InspirationPage() {
  const { notify } = useToast();
  const [sourceUrl, setSourceUrl] = React.useState('');
  const [attribution, setAttribution] = React.useState('');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceUrl.trim()) {
      notify({
        tone: 'error',
        title: 'Source link required',
        description: 'Add a permitted original source URL and attribution before saving.',
      });
      return;
    }
    notify({
      tone: 'info',
      title: 'Reference validated — storage pending',
      description:
        'User-submitted references with attribution persist in D1 starting in Milestone 7.',
    });
  };

  return (
    <div>
      <PageHeader
        kicker="Visual References"
        title="Fashion Inspiration"
        description="Save curated, licensed, or user-submitted reference looks with full source attribution. Zero scraping — Pinterest or external feeds require official approval."
      />

      <div className="mb-8">
        <ProviderNotice
          title="Lawful Sources Only"
          description="WARDRO never scrapes Pinterest or rehosts unpermitted images. Map submitted looks into colour palette, garment categories, and silhouette against your owned closet."
        />
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-4">
          <h2 className="font-editorial text-2xl font-medium text-ink">
            Submit a Reference Look
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
            Include the original source URL and photographer/publication attribution.
          </p>
          <form onSubmit={handleSave} className="mt-5 space-y-4">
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
            <Button type="submit" className="w-full">
              <Plus className="h-4 w-4" />
              Save Reference
            </Button>
          </form>
        </Card>

        <div className="lg:col-span-8">
          <EmptyState
            icon={<Compass className="h-5 w-5" strokeWidth={1.5} />}
            kicker="0 Saved Looks"
            title="Your inspiration board is empty"
            description="Submit permitted references to analyse their palette, layering, and silhouette alongside items you already own."
          />
        </div>
      </div>
    </div>
  );
}
