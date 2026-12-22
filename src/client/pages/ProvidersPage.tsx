import { RefreshCw, AlertCircle, Shield } from 'lucide-react';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { PageHeader, ProviderStatusBadge } from '@/components/shared/Common';
import { Button } from '@/components/ui/Button';
import { Badge, Card, Skeleton } from '@/components/ui/Display';
import { useProvidersStatus } from '@/hooks/useProvidersStatus';

export function ProvidersPage({ embedded = false }: { embedded?: boolean }) {
  const { data, isLoading, isError, error, refetch, isFetching } = useProvidersStatus();

  const content = (
    <div>
      <PageHeader
        kicker="Live Worker Diagnostics"
        title="Provider & Service Status"
        description="Honest, real-time view of which server-side integrations are active, falling back to local rules, pending a milestone, or awaiting configuration. API keys are never exposed to the browser."
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        }
      />

      {isLoading && (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="space-y-3 p-6">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-6 w-2/3" />
              <Skeleton className="h-12 w-full" />
            </Card>
          ))}
        </div>
      )}

      {isError && (
        <Card className="flex flex-col items-start gap-4 border-danger/40 bg-danger-bg p-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
            <div>
              <h2 className="font-editorial text-2xl font-medium text-ink">
                Unable to reach the WARDRO API
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                {error instanceof Error
                  ? error.message
                  : 'Ensure the Cloudflare Worker dev server is running alongside Vite.'}
              </p>
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={() => refetch()}>
            Try Again
          </Button>
        </Card>
      )}

      {data && (
        <div className="grid gap-4 md:grid-cols-2">
          {data.providers.map((provider) => (
            <Card key={provider.id} className="flex flex-col justify-between p-6">
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <ProviderStatusBadge mode={provider.mode} />
                  <div className="flex items-center gap-2">
                    <Badge tone="neutral">
                      {provider.required ? 'Core' : 'Optional'}
                    </Badge>
                    {provider.cardRequired === 'yes' && (
                      <Badge tone="warning">Card Required</Badge>
                    )}
                    {provider.cardRequired === 'no' && (
                      <Badge tone="success">No Card Free Tier</Badge>
                    )}
                  </div>
                </div>
                <h2 className="font-editorial text-2xl font-medium text-ink">
                  {provider.label}
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                  {provider.summary}
                </p>
              </div>

              {provider.privacyNote && (
                <p className="mt-4 flex items-start gap-2 border-t border-border pt-3 text-[11px] leading-relaxed text-ink-muted">
                  <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0 text-taupe" />
                  <span>{provider.privacyNote}</span>
                </p>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );

  if (embedded) return content;

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <PublicHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-12 sm:px-8 lg:px-12 lg:py-16">
        {content}
      </main>
      <PublicFooter />
    </div>
  );
}
