import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Download, ShieldCheck, Trash2, Server } from 'lucide-react';
import { PageHeader, ProviderNotice } from '@/components/shared/Common';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Display';
import { Input, Label } from '@/components/ui/FormControls';
import { useToast } from '@/components/ui/Toast';
import { useSession } from '@/hooks/useSession';
import { api } from '@/lib/api';

export function SettingsPage() {
  const { notify } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, profile, storageUsage, isAuthenticated, invalidateSession } =
    useSession();

  const [displayName, setDisplayName] = React.useState('');
  const [city, setCity] = React.useState('');
  const [wearTracking, setWearTracking] = React.useState(true);
  const [aiAnalysisOptIn, setAiAnalysisOptIn] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  React.useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || user?.name || '');
      setCity(profile.locationCity ?? '');
      setWearTracking(profile.wearTrackingEnabled);
      setAiAnalysisOptIn(profile.aiAnalysisOptIn);
    }
  }, [profile, user]);

  const handleSave = async () => {
    if (!isAuthenticated) {
      notify({ tone: 'info', title: 'Sign in required to save settings' });
      return;
    }
    setSaving(true);
    try {
      await api.updateProfile({
        displayName: displayName.trim() || undefined,
        locationCity: city.trim() || null,
        wearTrackingEnabled: wearTracking,
        aiAnalysisOptIn,
      });
      await invalidateSession();
      notify({ tone: 'success', title: 'Preferences saved' });
    } catch {
      notify({ tone: 'error', title: 'Could not save preferences' });
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    if (!isAuthenticated) {
      notify({ tone: 'info', title: 'Sign in required to export data' });
      return;
    }
    try {
      const data = await api.exportData();
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `wardro-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      notify({ tone: 'success', title: 'Personal data exported' });
    } catch {
      notify({ tone: 'error', title: 'Export failed' });
    }
  };

  const handleDeleteAccount = async () => {
    try {
      await api.deleteAccount();
      await queryClient.clear();
      notify({
        tone: 'success',
        title: 'Account deleted',
        description: 'All associated records and stored private images were removed.',
      });
      navigate('/');
    } catch {
      notify({ tone: 'error', title: 'Account deletion failed' });
    }
  };

  return (
    <div>
      <PageHeader
        kicker="Account & Controls"
        title="Profile & Privacy"
        description="Manage your style profile, privacy preferences, data export, and full cascading account deletion."
        actions={
          <Link to="/providers">
            <Button variant="secondary" size="sm">
              <Server className="h-3.5 w-3.5" />
              Provider Status
            </Button>
          </Link>
        }
      />

      {!isAuthenticated && (
        <div className="mb-8">
          <ProviderNotice
            title="Guest Mode"
            description="Sign in to update profile settings, export your data, or manage account deletion."
          />
        </div>
      )}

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
            <Button onClick={handleSave} disabled={saving || !isAuthenticated}>
              {saving ? 'Saving...' : 'Save Preferences'}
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
            Private Storage Usage
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
            Images are compressed to WebP (~250 KB max) in your browser and stored
            privately in Cloudflare D1 (no-card free tier, 20 MB per account / 500 MB
            total database ceiling).
          </p>
          {(() => {
            const usedBytes = storageUsage?.usedBytes ?? 0;
            const quotaBytes = storageUsage?.quotaBytes ?? 20 * 1024 * 1024;
            const pct = Math.min(100, Math.round((usedBytes / quotaBytes) * 100));
            const usedMb = (usedBytes / (1024 * 1024)).toFixed(2);
            const quotaMb = Math.round(quotaBytes / (1024 * 1024));
            const warn = pct >= 80;
            return (
              <div className="mt-5 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-ink">
                    {usedMb} MB of {quotaMb} MB used ({pct}%)
                  </span>
                  <span className="text-ink-muted">
                    {storageUsage?.objectCount ?? 0} stored images
                  </span>
                </div>
                <div className="h-2 w-full bg-surface-strong">
                  <div
                    className={warn ? 'h-full bg-warning' : 'h-full bg-taupe'}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                {warn && (
                  <p
                    role="alert"
                    className="border border-warning/40 bg-warning-bg px-3.5 py-2 text-xs text-warning"
                  >
                    You have used {pct}% of your 20 MB storage quota. Delete unused
                    garment photos or try-on results to free space.
                  </p>
                )}
              </div>
            );
          })()}
        </Card>

        <Card className="p-6 sm:p-8">
          <h2 className="font-editorial text-2xl font-medium text-ink">
            Export &amp; Deletion
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
            Export your structured wardrobe data as JSON or permanently delete your
            account and all private stored images via cascading database deletion.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button
              variant="secondary"
              disabled={!isAuthenticated}
              onClick={handleExport}
            >
              <Download className="h-4 w-4" />
              Export Personal Data
            </Button>
            {!confirmDelete ? (
              <Button
                variant="danger"
                disabled={!isAuthenticated}
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="h-4 w-4" />
                Delete Account
              </Button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="danger" onClick={handleDeleteAccount}>
                  Confirm Permanent Deletion
                </Button>
                <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
                  Cancel
                </Button>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
