import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ImagePlus, RotateCw, Trash2, Info } from 'lucide-react';
import { z } from 'zod';
import {
  CATEGORY_LABELS,
  COLOR_SWATCHES,
  OCCASION_LABELS,
  SEASON_LABELS,
  STATUS_LABELS,
  STYLE_LABELS,
  WARDROBE_CATEGORIES,
  WardrobeItemInputSchema,
  type WardrobeCategory,
  type WardrobeItemInput,
} from '@shared/schemas';
import { PageHeader, ProviderNotice } from '@/components/shared/Common';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Display';
import { Input, Label, Select, Textarea } from '@/components/ui/FormControls';
import { useToast } from '@/components/ui/Toast';
import { useSession } from '@/hooks/useSession';
import { api } from '@/lib/api';
import { processImageWithCanvas } from '@/lib/imageProcessor';

type WardrobeItemFormValues = z.input<typeof WardrobeItemInputSchema>;

export function WardrobeItemFormPage() {
  const { notify } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useSession();

  const [sourceFile, setSourceFile] = React.useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [fileError, setFileError] = React.useState<string | null>(null);
  const [rotation, setRotation] = React.useState(0);
  const [brightness, setBrightness] = React.useState(100);
  const [contrast, setContrast] = React.useState(100);
  const [saving, setSaving] = React.useState(false);

  const form = useForm<WardrobeItemFormValues, unknown, WardrobeItemInput>({
    resolver: zodResolver(WardrobeItemInputSchema),
    defaultValues: {
      name: '',
      category: 'tops',
      subcategory: 'Shirt',
      primaryColour: 'Ivory',
      secondaryColours: [],
      pattern: 'solid',
      fit: 'regular',
      style: 'minimal',
      material: '',
      seasons: ['all_season'],
      occasions: ['everyday'],
      formality: 'smart_casual',
      warmth: 'medium',
      brand: '',
      purchaseDate: '',
      status: 'active',
      notes: '',
      tags: [],
    },
  });

  const selectedCategory = form.watch('category') as WardrobeCategory;
  const subcategories = WARDROBE_CATEGORIES[selectedCategory] ?? ['Other'];

  React.useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setFileError(null);
    if (!file) return;

    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setFileError('Please select a JPEG, PNG, or WebP image file.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setFileError('Image must be 10 MB or smaller.');
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSourceFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setRotation(0);
    setBrightness(100);
    setContrast(100);
  };

  const onSubmit = async (values: WardrobeItemInput) => {
    if (!isAuthenticated) {
      notify({
        tone: 'info',
        title: 'Validation passed — sign in to save',
        description:
          'Create a free account to store garments privately in Cloudflare D1.',
      });
      return;
    }

    setSaving(true);
    try {
      let originalObjectKey: string | null = null;
      let enhancedObjectKey: string | null = null;

      if (sourceFile) {
        // Always compress & store untouched original separately
        const originalProcessed = await processImageWithCanvas(sourceFile, {
          rotationDeg: 0,
          brightness: 100,
          contrast: 100,
        });
        const uploadedOriginal = await api.uploadMedia(
          originalProcessed.blob,
          originalProcessed.filename,
          'garment_original',
        );
        originalObjectKey = uploadedOriginal.objectKey;

        // If user applied rotation/brightness/contrast, save adjusted copy separately
        if (rotation !== 0 || brightness !== 100 || contrast !== 100) {
          const adjusted = await processImageWithCanvas(sourceFile, {
            rotationDeg: rotation,
            brightness,
            contrast,
          });
          const uploadedEnhanced = await api.uploadMedia(
            adjusted.blob,
            adjusted.filename,
            'garment_enhanced',
          );
          enhancedObjectKey = uploadedEnhanced.objectKey;
        }
      }

      const created = await api.createWardrobeItem({
        ...values,
        originalObjectKey,
        enhancedObjectKey,
        enhancementAccepted: Boolean(enhancedObjectKey),
      });

      // Warm the background-removed cutout non-blockingly so outfits load faster later
      if (created.item?.id && (originalObjectKey || enhancedObjectKey)) {
        void fetch(`/api/v1/media/cutout/${encodeURIComponent(created.item.id)}`, {
          credentials: 'include',
        }).catch(() => undefined);
      }

      await queryClient.invalidateQueries({ queryKey: ['wardrobe'] });
      notify({
        tone: 'success',
        title: 'Garment saved',
        description: `"${values.name}" was added to your private wardrobe.`,
      });
      navigate('/app/wardrobe');
    } catch (err) {
      notify({
        tone: 'error',
        title: 'Could not save garment',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <Link
        to="/app/wardrobe"
        className="mb-5 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-ink-secondary hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Wardrobe
      </Link>

      <PageHeader
        kicker="Add Garment"
        title="New Wardrobe Item"
        description="Your untouched original photo is always stored separately from any rotation, lighting, or studio enhancement."
      />

      {!isAuthenticated && (
        <div className="mb-7">
          <ProviderNotice
            title="Guest Mode"
            description="Form validation works right now. Sign in to upload photos and save this garment privately in Cloudflare D1."
          />
        </div>
      )}

      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="grid gap-8 lg:grid-cols-12"
        noValidate
      >
        <div className="lg:col-span-5">
          <Card className="p-5">
            <p className="editorial-kicker mb-3">Garment Photograph</p>

            <div className="relative flex aspect-[4/5] items-center justify-center overflow-hidden border border-dashed border-border-strong bg-surface">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Selected garment preview"
                  className="max-h-full max-w-full object-contain transition-transform duration-200"
                  style={{
                    transform: `rotate(${rotation}deg)`,
                    filter: `brightness(${brightness}%) contrast(${contrast}%)`,
                  }}
                />
              ) : (
                <label className="flex cursor-pointer flex-col items-center px-6 text-center">
                  <ImagePlus className="mb-3 h-7 w-7 text-taupe" strokeWidth={1.4} />
                  <span className="text-xs font-medium uppercase tracking-[0.14em] text-ink">
                    Select Garment Photo
                  </span>
                  <span className="mt-1.5 text-xs text-ink-muted">
                    JPEG, PNG, or WebP · Auto-compressed to WebP (~250 KB max)
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
              )}
            </div>

            {fileError && <p className="mt-2.5 text-xs text-danger">{fileError}</p>}

            {previewUrl && (
              <div className="mt-4 space-y-4 border-t border-border pt-4">
                <div className="flex items-center justify-between gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setRotation((r) => (r + 90) % 360)}
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                    Rotate 90°
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (previewUrl) URL.revokeObjectURL(previewUrl);
                      setPreviewUrl(null);
                      setSourceFile(null);
                      setRotation(0);
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </Button>
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-[11px] text-ink-secondary">
                    <span>Brightness (saved separately)</span>
                    <span>{brightness}%</span>
                  </div>
                  <input
                    type="range"
                    min={80}
                    max={120}
                    value={brightness}
                    onChange={(e) => setBrightness(Number(e.target.value))}
                    className="w-full accent-ink"
                  />
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-[11px] text-ink-secondary">
                    <span>Contrast (saved separately)</span>
                    <span>{contrast}%</span>
                  </div>
                  <input
                    type="range"
                    min={80}
                    max={120}
                    value={contrast}
                    onChange={(e) => setContrast(Number(e.target.value))}
                    className="w-full accent-ink"
                  />
                </div>
              </div>
            )}

            <div className="mt-4 space-y-2 border-t border-border pt-4 text-xs leading-relaxed text-ink-secondary">
              <p className="editorial-kicker text-ink">Shooting Guide</p>
              <p>
                Photograph <strong>one item</strong> flat-lay on a{' '}
                <strong>plain contrasting surface</strong>, filling the frame. A hanger,
                mannequin, or busy background will survive the cutout.
              </p>
            </div>

            <div className="mt-4 flex items-start gap-2.5 border-t border-border pt-4 text-xs leading-relaxed text-ink-muted">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-taupe" />
              <p>
                Your untouched original photo is always kept one tap away and stored
                separately from any adjusted copy.
              </p>
            </div>
          </Card>
        </div>

        <Card className="space-y-6 p-6 sm:p-8 lg:col-span-7">
          <div>
            <Label htmlFor="item-name" className="mb-2">
              Item Name *
            </Label>
            <Input
              id="item-name"
              placeholder="e.g., Ecru Linen Relaxed Shirt"
              {...form.register('name')}
            />
            {form.formState.errors.name && (
              <p className="mt-1.5 text-xs text-danger">
                {form.formState.errors.name.message}
              </p>
            )}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <Label htmlFor="item-category" className="mb-2">
                Category *
              </Label>
              <Select id="item-category" {...form.register('category')}>
                {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="item-subcategory" className="mb-2">
                Subcategory *
              </Label>
              <Select id="item-subcategory" {...form.register('subcategory')}>
                {subcategories.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="item-colour" className="mb-2">
              Primary Colour *
            </Label>
            <div className="mb-2.5 flex flex-wrap gap-2">
              {COLOR_SWATCHES.map((swatch) => {
                const selected = form.watch('primaryColour') === swatch.name;
                return (
                  <button
                    key={swatch.name}
                    type="button"
                    aria-label={`Select colour ${swatch.name}`}
                    onClick={() => form.setValue('primaryColour', swatch.name)}
                    className={`flex items-center gap-1.5 border px-2.5 py-1 text-[11px] transition-colors ${
                      selected
                        ? 'border-ink bg-surface font-medium text-ink'
                        : 'border-border bg-paper text-ink-secondary hover:border-ink-muted'
                    }`}
                  >
                    <span
                      className="h-3 w-3 rounded-full border border-ink/15"
                      style={{ backgroundColor: swatch.hex }}
                    />
                    {swatch.name}
                  </button>
                );
              })}
            </div>
            <Input id="item-colour" {...form.register('primaryColour')} />
          </div>

          <div className="grid gap-5 sm:grid-cols-3">
            <div>
              <Label htmlFor="item-style" className="mb-2">
                Style
              </Label>
              <Select id="item-style" {...form.register('style')}>
                {Object.entries(STYLE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="item-status" className="mb-2">
                Status
              </Label>
              <Select id="item-status" {...form.register('status')}>
                {Object.entries(STATUS_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="item-fit" className="mb-2">
                Fit
              </Label>
              <Select id="item-fit" {...form.register('fit')}>
                <option value="slim">Slim</option>
                <option value="tailored">Tailored</option>
                <option value="regular">Regular</option>
                <option value="relaxed">Relaxed</option>
                <option value="oversized">Oversized</option>
                <option value="unknown">Unknown</option>
              </Select>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <Label htmlFor="item-brand" className="mb-2">
                Brand (Optional)
              </Label>
              <Input
                id="item-brand"
                placeholder="e.g., Uniqlo, COS"
                {...form.register('brand')}
              />
            </div>
            <div>
              <Label htmlFor="item-material" className="mb-2">
                Material (If Known)
              </Label>
              <Input
                id="item-material"
                placeholder="e.g., 100% Linen"
                {...form.register('material')}
              />
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <Label className="mb-2">Primary Season</Label>
              <Select
                value={form.watch('seasons')?.[0] ?? 'all_season'}
                onChange={(e) =>
                  form.setValue('seasons', [
                    e.target.value as WardrobeItemInput['seasons'][number],
                  ])
                }
              >
                {Object.entries(SEASON_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label className="mb-2">Primary Occasion</Label>
              <Select
                value={form.watch('occasions')?.[0] ?? 'everyday'}
                onChange={(e) =>
                  form.setValue('occasions', [
                    e.target.value as WardrobeItemInput['occasions'][number],
                  ])
                }
              >
                {Object.entries(OCCASION_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="item-notes" className="mb-2">
              Notes
            </Label>
            <Textarea
              id="item-notes"
              placeholder="Care notes, tailoring adjustments, or favourite ways to wear it..."
              {...form.register('notes')}
            />
          </div>

          <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-6">
            <Link to="/app/wardrobe">
              <Button variant="secondary">Cancel</Button>
            </Link>
            <Button type="submit" disabled={saving}>
              {saving
                ? 'Saving...'
                : isAuthenticated
                  ? 'Save to Wardrobe'
                  : 'Validate Item Details'}
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
