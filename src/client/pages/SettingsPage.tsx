import * as React from 'react';
import { Link } from 'react-router-dom';
import { Download, ShieldCheck, Trash2, Server } from 'lucide-react';
import { PageHeader, ProviderNotice } from '@/components/shared/Common';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Display';
import { Input, Label } from '@/components/ui/FormControls';
import { useToast } from '@/components/ui/Toast';

export function SettingsPage() {
  const { notify } = useToast();
  const [displayName, setDisplayName] = React.useState('');
  const [city, setCity] = React.useState('');
  const [wearTracking, setWearTracking] = React.useState(true);
  const [aiAnalysisOptIn, setAiAnalysisOptIn] = React.useState(false);

  return (
    <div>
      <PageHeader
        kicker="Account & Controls"
        title="Profile & Privacy"
        description="Manage your style profile, privacy preferences, data export, and independent deletion controls."
        actions={
          <Link to="/providers">
            <Button variant="secondary" size="sm">
              <Server className="h-3.5 w-3.5" />
              Provider Status
            </Button>
          </Link>
        }
      />

      <div className="mb-8">
        <ProviderNotice
          title="Account Persistence Pending (Milestone 2)"
          description="Changes here are interactive preview controls until Cloudflare D1 and Better Auth are connected."
        />
      </div>

      <div className="space-y-6">
        <Card className="p-6 sm:p-8">
          <h2 className="font-editorial text-2xl font-medium text-ink">
            Profile Preferences
          </h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <Label htmlFor="set-name" className="mb-2">
                Display Name
              </Label>
              <Input
                id="set-name"
                placeholder="Your name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="set-city" className="mb-2">
                City for Weather Context (Optional)
              </Label>
              <Input
                id="set-city"
                placeholder="Optional"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            </div>
          </div>
          <div className="mt-6 flex justify-end">
            <Button
              onClick={() =>
                notify({
                  tone: 'info',
                  title: 'Awaiting account backend',
                  description:
                    'Profile updates persist once D1 + Better Auth connect in Milestone 2.',
                })
              }
            >
              Save Preferences
            </Button>
          </div>
        </Card>

        <Card className="p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-taupe" />
            <div className="w-full space-y-4">
              <div>
                <h2 className="font-editorial text-2xl font-medium text-ink">
                  Privacy &amp; Data Controls
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                  Control how WARDRO processes your garments and history. Try-on photos
                  are always governed by a separate, explicit consent step.
                </p>
              </div>

              <label className="flex cursor-pointer items-start justify-between gap-4 border-t border-border pt-4">
                <div>
                  <p className="text-sm font-medium text-ink">Wear History Tracking</p>
                  <p className="text-xs text-ink-muted">
                    Allow planner logs to reduce repetitive outfit suggestions.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={wearTracking}
                  onChange={(e) => setWearTracking(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-ink"
                />
              </label>

              <label className="flex cursor-pointer items-start justify-between gap-4 border-t border-border pt-4">
                <div>
                  <p className="text-sm font-medium text-ink">
                    Opt-In AI Garment Attribute Estimation
                  </p>
                  <p className="text-xs text-ink-muted">
                    When a vision provider is configured, allow sending garment photos for
                    editable suggestions (never personal try-on photos).
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={aiAnalysisOptIn}
                  onChange={(e) => setAiAnalysisOptIn(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-ink"
                />
              </label>
            </div>
          </div>
        </Card>

        <Card className="p-6 sm:p-8">
          <h2 className="font-editorial text-2xl font-medium text-ink">
            Export &amp; Deletion
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
            Export your structured wardrobe data or permanently delete your account and
            private stored images once Milestone 2 storage is active.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button
              variant="secondary"
              onClick={() =>
                notify({
                  tone: 'info',
                  title: 'No stored account data yet',
                  description:
                    'JSON data export activates alongside D1 account tables in Milestone 2.',
                })
              }
            >
              <Download className="h-4 w-4" />
              Export Personal Data
            </Button>
            <Button
              variant="danger"
              onClick={() =>
                notify({
                  tone: 'info',
                  title: 'No active account to delete',
                  description:
                    'Self-service account and R2 image deletion will execute via DELETE /api/v1/me in Milestone 2–3.',
                })
              }
            >
              <Trash2 className="h-4 w-4" />
              Delete Account
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
