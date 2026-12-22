import { Link } from 'react-router-dom';
import { BarChart3, Plus } from 'lucide-react';
import { PageHeader, ProviderNotice } from '@/components/shared/Common';
import { Button } from '@/components/ui/Button';
import { Card, EmptyState } from '@/components/ui/Display';

const ANALYSIS_DIMENSIONS = [
  {
    title: 'Missing Versatile Essentials',
    detail:
      'High-impact neutral pieces that connect cleanly with existing tops and bottoms.',
  },
  {
    title: 'Overrepresented Colours & Categories',
    detail:
      'Detects heavy skew or near-duplicates before you purchase another similar item.',
  },
  {
    title: 'Underrepresented Occasions & Seasons',
    detail: 'Flags gaps across work, formal, festive, travel, summer, or winter wear.',
  },
  {
    title: 'Realistic Combination Estimates',
    detail:
      'Calculates plausible new outfits from your real inventory without inflating counts.',
  },
];

export function InsightsPage() {
  return (
    <div>
      <PageHeader
        kicker="Gap Analysis"
        title="Wardrobe Insights"
        description="Understand what you already have in abundance, which occasions lack coverage, and where a single intentional piece unlocks versatility."
      />

      <div className="mb-8">
        <ProviderNotice
          title="Deterministic Analysis Engine"
          description="Gap insights calculate strictly from your real wardrobe inventory and never fabricate live product prices, merchant reviews, or invented closet counts."
        />
      </div>

      <div className="mb-8 grid gap-4 sm:grid-cols-2">
        {ANALYSIS_DIMENSIONS.map((item) => (
          <Card key={item.title} className="p-6">
            <h2 className="font-editorial text-2xl font-medium text-ink">{item.title}</h2>
            <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
              {item.detail}
            </p>
          </Card>
        ))}
      </div>

      <EmptyState
        icon={<BarChart3 className="h-5 w-5" strokeWidth={1.5} />}
        kicker="Insufficient Data"
        title="Add garments to unlock gap analysis"
        description="Insights will populate automatically once your closet stores real clothing records in Milestones 3 and 7."
        action={
          <Link to="/app/wardrobe/new">
            <Button>
              <Plus className="h-4 w-4" />
              Add Clothing Item
            </Button>
          </Link>
        }
      />
    </div>
  );
}
