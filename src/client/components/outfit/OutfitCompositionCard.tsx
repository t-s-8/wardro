import * as React from 'react';
import { Download, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import {
  computeOutfitLayout,
  exportOutfitCardImage,
  trimImageToAlphaBox,
  type OutfitPieceInput,
  type TrimmedCutout,
} from '@/lib/outfitCompose';

const CARD_W = 480;
const CARD_H = 600;

export function OutfitCompositionCard({
  title,
  items,
  showActions = true,
}: {
  title: string;
  items: OutfitPieceInput[];
  showActions?: boolean;
}) {
  const { notify } = useToast();
  const [cutouts, setCutouts] = React.useState<TrimmedCutout[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [exporting, setExporting] = React.useState(false);

  const itemsKey = items.map((i) => `${i.id}:${i.category}`).join('|');

  React.useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setCutouts([]);

    async function loadAll() {
      const results = await Promise.all(
        items.map(async (item): Promise<TrimmedCutout | null> => {
          const url = `/api/v1/media/cutout/${encodeURIComponent(item.id)}`;
          return new Promise((resolve) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
              const trimmed = trimImageToAlphaBox(img);
              resolve({
                id: item.id,
                name: item.name,
                category: item.category,
                canvas: trimmed.canvas,
                dataUrl: trimmed.dataUrl,
                sourceWidth: trimmed.sourceWidth,
                sourceHeight: trimmed.sourceHeight,
              });
            };
            img.onerror = () => resolve(null);
            img.src = url;
          });
        }),
      );
      if (!cancelled) {
        setCutouts(results.filter((x): x is TrimmedCutout => x !== null));
        setLoading(false);
      }
    }

    if (items.length > 0) {
      void loadAll();
    } else {
      setLoading(false);
    }

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemsKey]);

  const placed = React.useMemo(
    () =>
      computeOutfitLayout(
        cutouts.map((c) => ({
          id: c.id,
          category: c.category,
          sourceWidth: c.sourceWidth,
          sourceHeight: c.sourceHeight,
        })),
        CARD_W,
        CARD_H,
        0.06,
      ),
    [cutouts],
  );

  // Tinted placeholders shown while cutouts load
  const placeholderSlots = React.useMemo(
    () =>
      computeOutfitLayout(
        items.map((item) => ({
          id: item.id,
          category: item.category,
          sourceWidth: 420,
          sourceHeight: 420,
        })),
        CARD_W,
        CARD_H,
        0.06,
      ),
    [items],
  );

  const byId = React.useMemo(() => new Map(cutouts.map((c) => [c.id, c])), [cutouts]);

  const triggerDownload = (blob: Blob, extension: 'webp' | 'png') => {
    const slug =
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'wardro-outfit';
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}.${extension}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExport = async (mode: 'download' | 'share') => {
    if (cutouts.length === 0) return;
    setExporting(true);
    try {
      const { blob, extension } = await exportOutfitCardImage(cutouts, title);
      if (mode === 'share' && typeof navigator.share === 'function') {
        const file = new File([blob], `wardro-outfit.${extension}`, {
          type: blob.type || `image/${extension}`,
        });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({ title, files: [file] });
          return;
        }
      }
      triggerDownload(blob, extension);
      notify({
        tone: 'success',
        title: `Outfit saved as ${extension.toUpperCase()}`,
        description: 'Exported at 1080×1350 with hairline frame.',
      });
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      notify({
        tone: 'error',
        title: 'Export failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* On-screen card rendered in pure HTML/CSS on #F7F5F1 (never white) */}
      <div
        className="relative mx-auto w-full max-w-[420px] overflow-hidden border border-border"
        style={{
          backgroundColor: '#F7F5F1',
          aspectRatio: '4 / 5',
        }}
        aria-label={`Composed outfit preview for ${title}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[3.2%] border border-[#dfd8cc]"
        />

        {loading &&
          placeholderSlots.map((slot) => (
            <div
              key={slot.id}
              aria-hidden="true"
              className="absolute animate-pulse bg-[#EAE4DA]/80"
              style={{
                left: `${(slot.x / CARD_W) * 100}%`,
                top: `${(slot.y / CARD_H) * 100}%`,
                width: `${(slot.width / CARD_W) * 100}%`,
                height: `${(slot.height / CARD_H) * 100}%`,
                zIndex: slot.zIndex,
              }}
            />
          ))}

        {!loading && cutouts.length === 0 && (
          <div className="flex h-full items-center justify-center px-6 text-center text-xs text-ink-muted">
            Garment cutouts are unavailable until photos are uploaded.
          </div>
        )}

        {!loading &&
          placed.map((slot) => {
            const piece = byId.get(slot.id);
            if (!piece) return null;
            return (
              <img
                key={slot.id}
                src={piece.dataUrl}
                alt={piece.name}
                style={{
                  position: 'absolute',
                  left: `${(slot.x / CARD_W) * 100}%`,
                  top: `${(slot.y / CARD_H) * 100}%`,
                  width: `${(slot.width / CARD_W) * 100}%`,
                  height: `${(slot.height / CARD_H) * 100}%`,
                  zIndex: slot.zIndex,
                  objectFit: 'contain',
                  filter: 'drop-shadow(0 6px 14px rgba(24, 20, 16, 0.14))',
                }}
              />
            );
          })}
      </div>

      {showActions && cutouts.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2.5">
          <Button
            size="sm"
            variant="secondary"
            disabled={exporting}
            onClick={() => handleExport('download')}
          >
            <Download className="h-3.5 w-3.5" />
            {exporting ? 'Exporting...' : 'Download 1080×1350'}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={exporting}
            onClick={() => handleExport('share')}
          >
            <Share2 className="h-3.5 w-3.5" />
            Share
          </Button>
        </div>
      )}
    </div>
  );
}
