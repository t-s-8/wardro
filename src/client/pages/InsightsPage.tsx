import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, Plus } from 'lucide-react';
import { formatColourLabel } from '@shared/schemas';
import { PageHeader } from '@/components/shared/Common';
import { ColourSwatchDot } from '@/components/ui/ColourPicker';
import { Button } from '@/components/ui/Button';
import { Badge, Card, EmptyState, Skeleton } from '@/components/ui/Display';
import { useSession } from '@/hooks/useSession';
import { api } from '@/lib/api';

export function InsightsPage() {
  const { isAuthenticated } = useSession();

  const query = useQuery({
    queryKey: ['insights', 'gaps'],
    queryFn: api.insightsGaps,
    enabled: isAuthenticated,
  });

  const report = query.data?.report;

  return (
    <div>
      <PageHeader
        kicker="Gap Analysis"
        title="Wardrobe Insights"
        description="Understand what you already have in abundance, which occasions lack coverage, and where a single intentional piece unlocks versatility."
      />

      {isAuthenticated && query.isLoading && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
        </div>
      )}

      {(!isAuthenticated || (report && report.totalActiveItems === 0)) && (
        <EmptyState
          icon={<BarChart3 className="h-5 w-5" strokeWidth={1.5} />}
          kicker={isAuthenticated ? '0 Active Items' : 'Sign In Required'}
          title="Add garments to unlock gap analysis"
          description="Once you log real clothing items, WARDRO highlights missing essentials, overrepresented colours, underrepresented occasions, and near-duplicates."
          action={
            <Link to={isAuthenticated ? '/app/wardrobe/new' : '/auth?mode=signup'}>
              <Button>
                <Plus className="h-4 w-4" />
                {isAuthenticated ? 'Add Clothing Item' : 'Create Account'}
              </Button>
            </Link>
          }
        />
      )}

      {report && report.totalActiveItems > 0 && (
        <div className="space-y-8">
          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="p-6">
              <p className="editorial-kicker">Active Pieces</p>
              <p className="mt-2 font-editorial text-4xl font-medium lining-nums tabular-nums text-ink">
                {report.totalActiveItems}
              </p>
            </Card>
            <Card className="p-6">
              <p className="editorial-kicker">Identified Insights</p>
              <p className="mt-2 font-editorial text-4xl font-medium lining-nums tabular-nums text-ink">
                {report.gaps.length}
              </p>
            </Card>
            <Card className="p-6">
              <p className="editorial-kicker">Primary Colours</p>
              <p className="mt-2 font-editorial text-4xl font-medium lining-nums tabular-nums text-ink">
                {Object.keys(report.colourCounts).length}
              </p>
            </Card>
          </div>

          <section className="grid gap-5 md:grid-cols-2">
            <Card className="p-6">
              <h2 className="mb-4 font-editorial text-2xl font-medium text-ink">
                Category Breakdown
              </h2>
              <div className="space-y-3">
                {Object.entries(report.categoryCounts).map(([cat, count]) => (
                  <div key={cat} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="capitalize text-ink">{cat}</span>
                      <span className="text-ink-muted">{count}</span>
                    </div>
                    <div className="h-1.5 w-full bg-surface-strong">
                      <div
                        className="h-full bg-taupe"
                        style={{
                          width: `${Math.min(100, (count / report.totalActiveItems) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-6">
              <h2 className="mb-4 font-editorial text-2xl font-medium text-ink">
                Colour Balance
              </h2>
              <div className="flex flex-wrap gap-2">
                {Object.entries(report.colourCounts).map(([col, count]) => (
                  <Badge key={col} tone="neutral">
                    <span className="inline-flex items-center gap-1.5">
                      <ColourSwatchDot colour={col} size="xs" />
                      <span>
                        {formatColourLabel(col)} · {count}
                      </span>
                    </span>
                  </Badge>
                ))}
              </div>
            </Card>
          </section>

          <section className="space-y-4">
            <h2 className="font-editorial text-2xl font-medium text-ink">
              Prioritised Gaps &amp; Observations
            </h2>
            {report.gaps.length === 0 ? (
              <Card className="p-6 text-sm text-ink-secondary">
                No major imbalances detected for your current closet size.
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {report.gaps.map((gap) => (
                  <Card key={gap.id} className="p-6">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <Badge
                        tone={
                          gap.priority === 'high'
                            ? 'warning'
                            : gap.priority === 'medium'
                              ? 'neutral'
                              : 'success'
                        }
                      >
                        {gap.priority} priority
                      </Badge>
                      {gap.estimatedNewCombinations > 0 && (
                        <span className="text-[11px] text-ink-muted">
                          ~{gap.estimatedNewCombinations} new combos
                        </span>
                      )}
                    </div>
                    <h3 className="font-editorial text-2xl font-medium text-ink">
                      {gap.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                      {gap.reason}
                    </p>
                  </Card>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
