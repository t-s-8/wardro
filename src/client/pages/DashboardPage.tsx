import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Shirt,
  Sparkles,
  ScanFace,
  CalendarDays,
  Plus,
  Server,
} from 'lucide-react';
import { PageHeader, ProviderNotice } from '@/components/shared/Common';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Display';
import { useProvidersStatus } from '@/hooks/useProvidersStatus';

const QUICK_LINKS = [
  {
    to: '/app/wardrobe/new',
    icon: Plus,
    title: 'Add a Garment',
    description: 'Upload a photo, preview local adjustments, and save attributes.',
  },
  {
    to: '/app/stylist',
    icon: Sparkles,
    title: 'Open AI Stylist',
    description: 'Configure occasion, style, exclusions, and grounded outfit rules.',
  },
  {
    to: '/app/try-on',
    icon: ScanFace,
    title: 'Virtual Try-On',
    description: 'Review privacy safeguards, consent flow, and provider requirements.',
  },
  {
    to: '/app/planner',
    icon: CalendarDays,
    title: 'Weekly Planner',
    description: 'Organise upcoming looks across the week and track wear history.',
  },
];

export function DashboardPage() {
  const { data, isLoading, isError } = useProvidersStatus();
  const activeCount = data?.providers.filter((p) => p.configured).length ?? 0;
  const totalCount = data?.providers.length ?? 0;

  return (
    <div>
      <PageHeader
        kicker="Studio Overview"
        title="Your Atelier"
        description="A calm workspace for your real clothing archive, grounded outfit planning, and transparent AI status."
        actions={
          <Link to="/app/wardrobe/new">
            <Button>
              <Plus className="h-4 w-4" />
              Add Clothing Item
            </Button>
          </Link>
        }
      />

      <div className="mb-8">
        <ProviderNotice
          title="Milestone 1 Foundation Active"
          description="No placeholder garments or fake user data are shown here. Real D1 account storage, R2 photo uploads, and wardrobe persistence are scheduled in Milestones 2–3."
        />
      </div>

      {/* Honest Summary Strip */}
      <div className="mb-10 grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-paper p-6">
          <p className="editorial-kicker">Wardrobe Items</p>
          <p className="mt-3 font-editorial text-4xl font-medium lining-nums tabular-nums text-ink">
            0
          </p>
          <p className="mt-1 text-xs text-ink-muted">Awaiting your first upload</p>
        </div>
        <div className="bg-paper p-6">
          <p className="editorial-kicker">Saved Outfits</p>
          <p className="mt-3 font-editorial text-4xl font-medium lining-nums tabular-nums text-ink">
            0
          </p>
          <p className="mt-1 text-xs text-ink-muted">Built only from owned pieces</p>
        </div>
        <div className="bg-paper p-6">
          <p className="editorial-kicker">Planned Days</p>
          <p className="mt-3 font-editorial text-4xl font-medium lining-nums tabular-nums text-ink">
            0 / 7
          </p>
          <p className="mt-1 text-xs text-ink-muted">This week’s rotation</p>
        </div>
        <div className="bg-paper p-6">
          <p className="editorial-kicker">Connected Providers</p>
          <p className="mt-3 font-editorial text-4xl font-medium lining-nums tabular-nums text-ink">
            {isLoading ? '—' : isError ? 'N/A' : `${activeCount} / ${totalCount}`}
          </p>
          <Link
            to="/providers"
            className="mt-1 inline-flex items-center gap-1 text-xs text-taupe hover:text-ink"
          >
            <Server className="h-3 w-3" />
            View status
          </Link>
        </div>
      </div>

      {/* Quick Actions Grid */}
      <section className="mb-10">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-editorial text-2xl font-medium text-ink sm:text-3xl">
            Workspace Shortcuts
          </h2>
          <Link
            to="/app/wardrobe"
            className="editorial-link uppercase tracking-[0.12em] text-ink-secondary hover:text-ink"
          >
            View Wardrobe
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {QUICK_LINKS.map(({ to, icon: Icon, title, description }) => (
            <Link key={to} to={to} className="group block">
              <Card className="flex h-full items-start gap-4 p-6 transition-colors group-hover:border-ink">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-border bg-surface text-taupe transition-colors group-hover:bg-ink group-hover:text-canvas">
                  <Icon className="h-4 w-4" strokeWidth={1.6} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-editorial text-2xl font-medium text-ink">
                      {title}
                    </h3>
                    <ArrowRight className="h-4 w-4 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                    {description}
                  </p>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Honest Empty Wardrobe Panel */}
      <Card className="flex flex-col items-start justify-between gap-6 bg-surface/60 p-7 sm:flex-row sm:items-center">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-border bg-paper text-taupe">
            <Shirt className="h-5 w-5" strokeWidth={1.5} />
          </div>
          <div>
            <p className="editorial-kicker">Getting Started</p>
            <h3 className="mt-1 font-editorial text-2xl font-medium text-ink">
              Begin with five versatile essentials.
            </h3>
            <p className="mt-1 max-w-lg text-xs leading-relaxed text-ink-secondary">
              Once persistence connects in Milestones 2–3, photographing two tops, two
              bottoms, and one pair of shoes will immediately unlock deterministic outfit
              pairing and gap insights.
            </p>
          </div>
        </div>
        <Link to="/app/wardrobe/new" className="shrink-0">
          <Button variant="secondary">Preview Item Form</Button>
        </Link>
      </Card>
    </div>
  );
}
