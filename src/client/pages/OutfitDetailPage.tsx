import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Layers } from 'lucide-react';
import { PageHeader } from '@/components/shared/Common';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Display';

export function OutfitDetailPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <div>
      <Link
        to="/app/stylist"
        className="mb-5 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-ink-secondary hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to AI Stylist
      </Link>

      <PageHeader
        kicker="Outfit Breakdown"
        title="Outfit Detail"
        description="Inspect pairing rationale, exact wardrobe garment cards, and save or schedule the look."
      />

      <EmptyState
        icon={<Layers className="h-5 w-5" strokeWidth={1.5} />}
        kicker={id ? `Reference: ${id}` : 'Not Found'}
        title="This outfit record does not exist yet"
        description="Saved outfits will load from Cloudflare D1 once Milestone 2 and Milestone 5 are active. Every item shown inside an outfit is strictly validated against your account."
        action={
          <Link to="/app/stylist">
            <Button variant="secondary">Return to Stylist</Button>
          </Link>
        }
      />
    </div>
  );
}
