import * as React from 'react';
import { Check, Plus, X } from 'lucide-react';
import {
  COLOUR_PALETTE_GROUPS,
  isHexColour,
  normalizeHexColour,
  resolveColourSwatch,
  type ColourFamilyId,
} from '@shared/schemas';
import { Input } from '@/components/ui/FormControls';
import { Button } from '@/components/ui/Button';

interface SingleProps {
  multiple?: false;
  value: string;
  onChange: (next: string) => void;
  idPrefix: string;
}

interface MultiProps {
  multiple: true;
  value: string[];
  onChange: (next: string[]) => void;
  max?: number;
  idPrefix: string;
}

export type ColourPickerProps = SingleProps | MultiProps;

export function ColourSwatchDot({
  colour,
  size = 'sm',
}: {
  colour: string;
  size?: 'xs' | 'sm';
}) {
  const resolved = resolveColourSwatch(colour);
  const dim = size === 'xs' ? 'h-2.5 w-2.5' : 'h-3.5 w-3.5';
  return (
    <span
      aria-hidden="true"
      className={`${dim} inline-block shrink-0 rounded-full border border-ink/20`}
      style={{ backgroundColor: resolved.hex }}
    />
  );
}

/**
 * Grouped colour picker with 9 colour families + a collapsible Custom option
 * (native colour input + hex field). Hex values remain hidden unless Custom is open.
 */
export function ColourPicker(props: ColourPickerProps) {
  const { idPrefix } = props;
  const max = props.multiple ? (props.max ?? 5) : 1;

  const currentValues = React.useMemo(
    () => (props.multiple ? props.value : props.value ? [props.value] : []),
    [props.multiple, props.value],
  );

  const initialFamily = React.useMemo<ColourFamilyId>(() => {
    const first = currentValues[0];
    if (!first) return 'neutrals';
    return resolveColourSwatch(first).family ?? 'reds';
  }, [currentValues]);

  const initialCustomHex = React.useMemo(() => {
    const found = currentValues.find((v) => isHexColour(v));
    return found ? (normalizeHexColour(found) ?? '#A61C2B') : '#A61C2B';
  }, [currentValues]);

  const [activeFamily, setActiveFamily] = React.useState<ColourFamilyId>(initialFamily);
  const [customOpen, setCustomOpen] = React.useState<boolean>(() =>
    !props.multiple && currentValues[0] ? isHexColour(currentValues[0]) : false,
  );
  const [hexDraft, setHexDraft] = React.useState<string>(initialCustomHex);
  const [hexError, setHexError] = React.useState<string | null>(null);

  const group =
    COLOUR_PALETTE_GROUPS.find((g) => g.id === activeFamily) ?? COLOUR_PALETTE_GROUPS[0]!;

  const isSelected = (name: string) => {
    const target = resolveColourSwatch(name).name.toLowerCase();
    return currentValues.some(
      (v) => resolveColourSwatch(v).name.toLowerCase() === target,
    );
  };

  const handleSelectSwatch = (name: string) => {
    setHexError(null);
    if (props.multiple) {
      const targetLower = name.toLowerCase();
      const exists = props.value.some(
        (v) => resolveColourSwatch(v).name.toLowerCase() === targetLower,
      );
      if (exists) {
        props.onChange(
          props.value.filter(
            (v) => resolveColourSwatch(v).name.toLowerCase() !== targetLower,
          ),
        );
      } else if (props.value.length < max) {
        props.onChange([...props.value, name]);
      }
    } else {
      props.onChange(name);
      setCustomOpen(false);
    }
  };

  const applyCustomHex = (raw: string) => {
    const normalized = normalizeHexColour(raw);
    if (!normalized) {
      setHexError('Enter a valid 3- or 6-digit hex code.');
      return;
    }
    setHexError(null);
    setHexDraft(normalized);

    if (props.multiple) {
      if (
        !props.value.some((v) => v.toUpperCase() === normalized) &&
        props.value.length < max
      ) {
        props.onChange([...props.value, normalized]);
      }
    } else {
      props.onChange(normalized);
    }
  };

  const handleRemoveValue = (target: string) => {
    if (!props.multiple) return;
    props.onChange(props.value.filter((v) => v !== target));
  };

  const safeNativeColour = normalizeHexColour(hexDraft) ?? '#A61C2B';

  return (
    <div className="space-y-3 border border-border bg-paper p-3.5">
      {/* Selected summary (swatch + name only; no hex shown) */}
      {props.multiple ? (
        currentValues.length > 0 && (
          <div className="flex flex-wrap gap-1.5 border-b border-border pb-3">
            {currentValues.map((val) => {
              const resolved = resolveColourSwatch(val);
              return (
                <span
                  key={val}
                  className="inline-flex items-center gap-1.5 border border-border-strong bg-surface px-2.5 py-1 text-[11px] text-ink"
                >
                  <span
                    aria-hidden="true"
                    className="h-3 w-3 rounded-full border border-ink/20"
                    style={{ backgroundColor: resolved.hex }}
                  />
                  <span>{resolved.name}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${resolved.name}`}
                    onClick={() => handleRemoveValue(val)}
                    className="ml-0.5 text-ink-muted hover:text-ink"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              );
            })}
            <span className="self-center pl-1 text-[10px] text-ink-muted">
              {currentValues.length}/{max} selected
            </span>
          </div>
        )
      ) : (
        <div className="flex items-center justify-between border-b border-border pb-2.5">
          {(() => {
            const resolved = resolveColourSwatch(props.value);
            return (
              <div className="flex items-center gap-2 text-xs text-ink">
                <span
                  aria-hidden="true"
                  className="h-4 w-4 rounded-full border border-ink/20"
                  style={{ backgroundColor: resolved.hex }}
                />
                <span className="font-medium">{resolved.name}</span>
              </div>
            );
          })()}
          <button
            type="button"
            aria-expanded={customOpen}
            onClick={() => setCustomOpen((prev) => !prev)}
            className="text-[11px] font-medium uppercase tracking-[0.12em] text-taupe underline underline-offset-4 hover:text-ink"
          >
            {customOpen ? 'Close custom' : 'Custom'}
          </button>
        </div>
      )}

      {/* Family Tabs */}
      <div role="tablist" aria-label="Colour families" className="flex flex-wrap gap-1.5">
        {COLOUR_PALETTE_GROUPS.map((family) => {
          const active = family.id === activeFamily && !customOpen;
          return (
            <button
              key={family.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setActiveFamily(family.id);
                setCustomOpen(false);
              }}
              className={`border px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.1em] transition-colors ${
                active
                  ? 'border-ink bg-ink text-canvas'
                  : 'border-border bg-canvas text-ink-secondary hover:border-ink-muted hover:text-ink'
              }`}
            >
              {family.label}
            </button>
          );
        })}
        {props.multiple && (
          <button
            type="button"
            aria-expanded={customOpen}
            onClick={() => setCustomOpen((prev) => !prev)}
            className={`inline-flex items-center gap-1 border px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.1em] transition-colors ${
              customOpen
                ? 'border-ink bg-ink text-canvas'
                : 'border-border bg-canvas text-ink-secondary hover:border-ink-muted hover:text-ink'
            }`}
          >
            <Plus className="h-3 w-3" />
            Custom
          </button>
        )}
      </div>

      {/* Swatches grid (swatch + name only, hex hidden) */}
      {!customOpen && (
        <div className="flex flex-wrap gap-2">
          {group.swatches.map((swatch) => {
            const selected = isSelected(swatch.name);
            const atLimit = Boolean(
              props.multiple && !selected && currentValues.length >= max,
            );
            return (
              <button
                key={swatch.name}
                type="button"
                aria-label={`Select colour ${swatch.name}`}
                aria-pressed={selected}
                disabled={atLimit}
                onClick={() => handleSelectSwatch(swatch.name)}
                className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-[11px] transition-colors disabled:opacity-45 ${
                  selected
                    ? 'border-ink bg-surface font-medium text-ink'
                    : 'border-border bg-canvas text-ink-secondary hover:border-ink-muted hover:text-ink'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="h-3.5 w-3.5 rounded-full border border-ink/20"
                  style={{ backgroundColor: swatch.hex }}
                />
                <span>{swatch.name}</span>
                {selected && <Check className="h-3 w-3 text-ink" />}
              </button>
            );
          })}
        </div>
      )}

      {/* Custom colour panel (native colour input + hex field, shown only when open) */}
      {customOpen && (
        <div className="space-y-2.5 border-t border-border pt-3">
          <p className="text-[11px] text-ink-muted">
            Pick any exact shade or enter its hex code.
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <label htmlFor={`${idPrefix}-native`} className="sr-only">
              Choose custom colour
            </label>
            <input
              id={`${idPrefix}-native`}
              type="color"
              value={safeNativeColour}
              onChange={(e) => {
                const next = e.target.value.toUpperCase();
                setHexDraft(next);
                setHexError(null);
                if (!props.multiple) {
                  props.onChange(next);
                }
              }}
              className="h-10 w-12 cursor-pointer border border-border-strong bg-canvas p-0.5"
            />
            <div className="min-w-[120px] flex-1">
              <label htmlFor={`${idPrefix}-hex`} className="sr-only">
                Hex colour code
              </label>
              <Input
                id={`${idPrefix}-hex`}
                placeholder="#A61C2B"
                value={hexDraft}
                onChange={(e) => {
                  const next = e.target.value;
                  setHexDraft(next);
                  setHexError(null);
                  if (!props.multiple && isHexColour(next)) {
                    const norm = normalizeHexColour(next);
                    if (norm) props.onChange(norm);
                  }
                }}
              />
            </div>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={Boolean(props.multiple && currentValues.length >= max)}
              onClick={() => applyCustomHex(hexDraft)}
            >
              {props.multiple ? 'Add colour' : 'Apply'}
            </Button>
          </div>
          {hexError && <p className="text-xs text-danger">{hexError}</p>}
        </div>
      )}
    </div>
  );
}
