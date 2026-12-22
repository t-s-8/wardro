import * as React from 'react';
import { Link } from 'react-router-dom';
import {
  ScanFace,
  ShieldAlert,
  ImagePlus,
  Trash2,
  Lock,
  CheckCircle2,
} from 'lucide-react';
import { PageHeader, ProviderNotice } from '@/components/shared/Common';
import { Button } from '@/components/ui/Button';
import { Badge, Card } from '@/components/ui/Display';
import { useProvidersStatus } from '@/hooks/useProvidersStatus';

export function TryOnPage() {
  const { data } = useProvidersStatus();
  const tryOnProvider = data?.providers.find((p) => p.id === 'tryOn');
  const isConfigured = tryOnProvider?.configured ?? false;

  const [personPreview, setPersonPreview] = React.useState<string | null>(null);
  const [fileError, setFileError] = React.useState<string | null>(null);
  const [consentGranted, setConsentGranted] = React.useState(false);
  const [submissionNote, setSubmissionNote] = React.useState<string | null>(null);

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
    setPersonPreview(URL.createObjectURL(file));
  };

  const clearPersonalPhoto = () => {
    if (personPreview) URL.revokeObjectURL(personPreview);
    setPersonPreview(null);
    setConsentGranted(false);
    setSubmissionNote(null);
  };

  const handleSubmit = () => {
    if (!personPreview) {
      setSubmissionNote('Please upload a well-lit front-facing photograph first.');
      return;
    }
    if (!consentGranted) {
      setSubmissionNote(
        'Explicit consent is required before submitting any personal photograph.',
      );
      return;
    }
    if (!isConfigured) {
      setSubmissionNote(
        'Status: provider_not_configured — No virtual try-on provider is currently connected. WARDRO will never substitute a fake generated image. Your photo stayed strictly inside your browser and was not uploaded.',
      );
      return;
    }
    setSubmissionNote(
      'Backend try-on job pipeline arrives in Milestone 6 after provider selection.',
    );
  };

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
          description="High-quality virtual try-on requires dedicated GPU inference. Until you select and configure a real TryOnProvider in Milestone 6, this screen runs full validation and privacy consent checks without transmitting your photo or showing fabricated previews."
        />
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Step 1: Photo Upload & Consent */}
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
                  Kept private in-browser during preview · JPEG, PNG, WebP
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
                • Used solely for the requested try-on job, then cleared per retention
                rules.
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

        {/* Step 2: Garment Selection & Output Area */}
        <div className="flex flex-col gap-6 lg:col-span-6">
          <Card className="p-6">
            <h2 className="font-editorial text-2xl font-medium text-ink">
              2. Select Wardrobe Garments
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
              Choose one or more garments or a saved outfit from your own closet.
            </p>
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

              <div className="mt-6 flex min-h-[150px] flex-col items-center justify-center border border-border bg-surface/50 p-6 text-center">
                <ScanFace className="mb-3 h-6 w-6 text-taupe" strokeWidth={1.4} />
                <p className="text-xs font-medium uppercase tracking-[0.12em] text-ink">
                  No Try-On Result Generated
                </p>
                <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-ink-muted">
                  Real previews appear only after an approved provider returns a valid
                  result.
                </p>
              </div>

              {submissionNote && (
                <div
                  role="status"
                  className="mt-4 flex items-start gap-2.5 border border-warning/40 bg-warning-bg p-3.5 text-xs leading-relaxed text-ink"
                >
                  {consentGranted && personPreview && isConfigured ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                  ) : (
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                  )}
                  <span>{submissionNote}</span>
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Button onClick={handleSubmit} className="flex-1" size="lg">
                Validate &amp; Check Provider
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
