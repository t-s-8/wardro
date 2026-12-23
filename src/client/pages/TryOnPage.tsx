import * as React from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScanFace, ShieldAlert, ImagePlus, Trash2, Lock, Check } from 'lucide-react';
import { PageHeader, ProviderNotice } from '@/components/shared/Common';
import { Button } from '@/components/ui/Button';
import { Badge, Card } from '@/components/ui/Display';
import { useProvidersStatus } from '@/hooks/useProvidersStatus';
import { useSession } from '@/hooks/useSession';
import { useToast } from '@/components/ui/Toast';
import { api, ApiRequestError } from '@/lib/api';
import { processImageWithCanvas } from '@/lib/imageProcessor';

export function TryOnPage() {
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useSession();
  const { data } = useProvidersStatus();
  const tryOnProvider = data?.providers.find((p) => p.id === 'tryOn');
  const isConfigured = tryOnProvider?.configured ?? false;

  const [sourceFile, setSourceFile] = React.useState<File | null>(null);
  const [personPreview, setPersonPreview] = React.useState<string | null>(null);
  const [fileError, setFileError] = React.useState<string | null>(null);
  const [consentGranted, setConsentGranted] = React.useState(false);
  const [selectedItemIds, setSelectedItemIds] = React.useState<string[]>([]);
  const [submissionNote, setSubmissionNote] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const wardrobeQuery = useQuery({
    queryKey: ['wardrobe', 'all'],
    queryFn: () => api.listWardrobe(),
    enabled: isAuthenticated,
  });
  const jobsQuery = useQuery({
    queryKey: ['try-on-jobs'],
    queryFn: api.listTryOnJobs,
    enabled: isAuthenticated,
  });

  const deleteJobMutation = useMutation({
    mutationFn: (jobId: string) => api.deleteTryOnJob(jobId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['try-on-jobs'] });
      notify({ tone: 'success', title: 'Try-on record and photo deleted' });
    },
  });

  React.useEffect(() => {
    return () => {
      if (personPreview) URL.revokeObjectURL(personPreview);
    };
  }, [personPreview]);

  const handlePersonPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setFileError(null);
    setSubmissionNote(null);
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setFileError('Please choose a JPEG, PNG, or WebP photograph.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setFileError('Photograph must be 10 MB or smaller.');
      return;
    }

    if (personPreview) URL.revokeObjectURL(personPreview);
    setSourceFile(file);
    setPersonPreview(URL.createObjectURL(file));
  };

  const clearPersonalPhoto = () => {
    if (personPreview) URL.revokeObjectURL(personPreview);
    setPersonPreview(null);
    setSourceFile(null);
    setConsentGranted(false);
    setSubmissionNote(null);
  };

  const toggleItem = (id: string) => {
    setSelectedItemIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleSubmit = async () => {
    if (!personPreview || !sourceFile) {
      setSubmissionNote('Please upload a well-lit front-facing photograph first.');
      return;
    }
    if (!consentGranted) {
      setSubmissionNote(
        'Explicit consent is required before submitting any personal photograph.',
      );
      return;
    }
    if (!isAuthenticated || !isConfigured) {
      setSubmissionNote(
        'Status: provider_not_configured — No real virtual try-on provider is currently connected. WARDRO never substitutes a fake generated image. Your photo stayed strictly inside your browser and was not uploaded.',
      );
      return;
    }
    if (selectedItemIds.length === 0) {
      setSubmissionNote('Select at least one garment from your wardrobe.');
      return;
    }

    setSubmitting(true);
    try {
      const processed = await processImageWithCanvas(sourceFile, { maxDimension: 1200 });
      const uploaded = await api.uploadMedia(
        processed.blob,
        processed.filename,
        'try_on_person',
      );
      await api.createTryOnJob({
        personImageObjectKey: uploaded.objectKey,
        selectedItemIds,
        consentGranted: true,
      });
      await queryClient.invalidateQueries({ queryKey: ['try-on-jobs'] });
      setSubmissionNote('Try-on job submitted and queued with the configured provider.');
    } catch (err) {
      await queryClient.invalidateQueries({ queryKey: ['try-on-jobs'] });
      setSubmissionNote(
        err instanceof ApiRequestError ? err.message : 'Unable to submit try-on request.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const items = wardrobeQuery.data?.items ?? [];
  const jobs = jobsQuery.data?.jobs ?? [];

  return (
    <div>
      <PageHeader
        kicker="Consent-First Preview"
        title="Virtual Try-On"
        description="Preview wardrobe garments on your own photograph when a verified try-on provider is configured. Visual approximation only — never a guarantee of exact fit, sizing, or drape."
        actions={
          <Badge tone={isConfigured ? 'success' : 'warning'}>
            {isConfigured ? 'Provider Configured' : 'Provider Not Configured'}
          </Badge>
        }
      />

      <div className="mb-8">
        <ProviderNotice
          tone="warning"
          title="Honest Provider Requirement"
          description="High-quality virtual try-on requires dedicated GPU inference (typically paid). Until a real TryOnProvider is selected and configured, this flow validates consent and inputs without transmitting your photo or showing fake previews."
        />
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-editorial text-2xl font-medium text-ink">
              1. Your Reference Photograph
            </h2>
            {personPreview && (
              <Button variant="ghost" size="sm" onClick={clearPersonalPhoto}>
                <Trash2 className="h-3.5 w-3.5" />
                Delete Photo
              </Button>
            )}
          </div>
          <p className="mb-5 text-xs leading-relaxed text-ink-secondary">
            A clear, well-lit, front-facing full-body photo works best for outfit
            previews. Never required to use the ordinary digital wardrobe.
          </p>

          <div className="flex aspect-[3/4] max-h-[420px] w-full items-center justify-center overflow-hidden border border-dashed border-border-strong bg-surface">
            {personPreview ? (
              <img
                src={personPreview}
                alt="Your uploaded local try-on reference photograph"
                className="h-full w-full object-contain"
              />
            ) : (
              <label className="flex cursor-pointer flex-col items-center px-6 text-center">
                <ImagePlus className="mb-3 h-7 w-7 text-taupe" strokeWidth={1.4} />
                <span className="text-xs font-medium uppercase tracking-[0.14em] text-ink">
                  Choose Personal Photo
                </span>
                <span className="mt-1.5 text-xs text-ink-muted">
                  Kept private in-browser until provider is configured · JPEG, PNG, WebP
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePersonPhoto}
                  className="sr-only"
                />
              </label>
            )}
          </div>

          {fileError && <p className="mt-2.5 text-xs text-danger">{fileError}</p>}

          <div className="mt-5 border border-border bg-surface/70 p-4">
            <p className="mb-2 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-ink">
              <Lock className="h-3.5 w-3.5 text-taupe" />
              Privacy &amp; Safety Guarantees
            </p>
            <ul className="space-y-1.5 text-xs text-ink-secondary">
              <li>• Private by default; never public or used for model training.</li>
              <li>
                • Used solely for the requested try-on job, never secondary purposes.
              </li>
              <li>
                • Delete your photo and generated outputs independently of your wardrobe.
              </li>
            </ul>
            <label className="mt-4 flex cursor-pointer items-start gap-3 border-t border-border pt-3 text-xs text-ink">
              <input
                type="checkbox"
                checked={consentGranted}
                onChange={(e) => setConsentGranted(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-ink"
              />
              <span>
                I consent to processing this photograph solely for generating a visual
                try-on approximation, and I understand it does not predict exact fit or
                measurements.
              </span>
            </label>
          </div>
        </Card>

        <div className="flex flex-col gap-6 lg:col-span-6">
          <Card className="p-6">
            <h2 className="font-editorial text-2xl font-medium text-ink">
              2. Select Wardrobe Garments
            </h2>
            {items.length === 0 ? (
              <div className="mt-5 border border-dashed border-border bg-surface/60 px-5 py-10 text-center">
                <p className="text-xs text-ink-muted">
                  No saved garments yet. Add items to your wardrobe to select them here.
                </p>
                <Link to="/app/wardrobe/new" className="mt-4 inline-block">
                  <Button variant="secondary" size="sm">
                    Add Garment
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {items.map((item) => {
                  const selected = selectedItemIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleItem(item.id)}
                      className={`flex items-center justify-between border px-3 py-2.5 text-left text-xs transition-colors ${
                        selected
                          ? 'border-ink bg-ink text-canvas'
                          : 'border-border bg-paper text-ink hover:border-ink'
                      }`}
                    >
                      <span className="truncate font-medium">{item.name}</span>
                      {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </Card>

          <Card className="flex flex-1 flex-col justify-between p-6">
            <div>
              <h2 className="font-editorial text-2xl font-medium text-ink">
                3. Preview Status &amp; Lifecycle
              </h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {(
                  ['queued', 'processing', 'succeeded', 'failed', 'cancelled'] as const
                ).map((state) => (
                  <Badge key={state} tone="neutral">
                    {state}
                  </Badge>
                ))}
              </div>

              <div className="mt-6 flex min-h-[140px] flex-col items-center justify-center overflow-hidden border border-border bg-surface/50 p-6 text-center">
                {jobs.find((j) => j.status === 'succeeded' && j.resultImageUrl) ? (
                  <img
                    src={
                      jobs.find((j) => j.status === 'succeeded' && j.resultImageUrl)!
                        .resultImageUrl!
                    }
                    alt="Virtual try-on visual approximation result"
                    className="max-h-[320px] w-full object-contain"
                  />
                ) : (
                  <>
                    <ScanFace className="mb-3 h-6 w-6 text-taupe" strokeWidth={1.4} />
                    <p className="text-xs font-medium uppercase tracking-[0.12em] text-ink">
                      No Try-On Result Generated
                    </p>
                    <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-ink-muted">
                      Real previews appear only after an approved provider returns a valid
                      result.
                    </p>
                  </>
                )}
              </div>

              {submissionNote && (
                <div
                  role="status"
                  className="mt-4 flex items-start gap-2.5 border border-warning/40 bg-warning-bg p-3.5 text-xs leading-relaxed text-ink"
                >
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                  <span>{submissionNote}</span>
                </div>
              )}
            </div>

            <div className="mt-6">
              <Button
                onClick={handleSubmit}
                disabled={submitting}
                className="w-full"
                size="lg"
              >
                {submitting ? 'Checking...' : 'Validate & Check Provider'}
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {jobs.length > 0 && (
        <section className="mt-10 border-t border-border pt-8">
          <h2 className="mb-4 font-editorial text-2xl font-medium text-ink">
            Try-On Job History
          </h2>
          <div className="space-y-3">
            {jobs.map((job) => (
              <Card
                key={job.id}
                className="flex flex-wrap items-center justify-between gap-4 p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Badge tone={job.status === 'succeeded' ? 'success' : 'warning'}>
                      {job.status}
                    </Badge>
                    <span className="text-xs text-ink-muted">
                      {job.safeErrorCode ?? job.provider}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-ink-secondary">
                    {job.safeErrorMessage ?? 'Try-on record stored privately.'}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => deleteJobMutation.mutate(job.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </Button>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
