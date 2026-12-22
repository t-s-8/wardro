import * as React from 'react';
import { CalendarDays, Check } from 'lucide-react';
import { PageHeader, ProviderNotice } from '@/components/shared/Common';
import { Card } from '@/components/ui/Display';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';

const DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export function PlannerPage() {
  const { notify } = useToast();
  const [trackingEnabled, setTrackingEnabled] = React.useState(true);

  return (
    <div>
      <PageHeader
        kicker="Weekly Rotation"
        title="Outfit Planner"
        description="Assign saved outfits to upcoming days, mark looks as worn, and prevent repetition using recent wear history."
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setTrackingEnabled((prev) => !prev);
              notify({
                tone: 'info',
                title: trackingEnabled ? 'Wear tracking paused' : 'Wear tracking enabled',
                description:
                  'You can opt out of wear history tracking at any time once accounts connect in Milestone 2.',
              });
            }}
          >
            {trackingEnabled ? (
              <>
                <Check className="h-3.5 w-3.5 text-success" />
                Wear Tracking: On
              </>
            ) : (
              'Wear Tracking: Off'
            )}
          </Button>
        }
      />

      <div className="mb-8">
        <ProviderNotice
          title="Weekly Calendar Ready"
          description="Save outfits from your wardrobe to assign them here. Persistence to Cloudflare D1 arrives in Milestones 2 and 7."
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {DAYS.map((day, idx) => (
          <Card key={day} className="flex min-h-[190px] flex-col justify-between p-5">
            <div>
              <div className="flex items-center justify-between border-b border-border pb-3">
                <span className="font-editorial text-xl font-medium text-ink">{day}</span>
                <span className="text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                  Day 0{idx + 1}
                </span>
              </div>
              <div className="mt-6 flex flex-col items-center justify-center text-center">
                <CalendarDays className="mb-2 h-4 w-4 text-ink-muted" strokeWidth={1.4} />
                <p className="text-xs text-ink-muted">No outfit assigned</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                notify({
                  tone: 'info',
                  title: `Plan for ${day}`,
                  description:
                    'Add and save outfits from your real wardrobe first (Milestones 3 & 5).',
                })
              }
              className="mt-4 w-full border border-border py-2 text-[10px] font-medium uppercase tracking-[0.14em] text-ink-secondary transition-colors hover:border-ink hover:text-ink"
            >
              Assign Look
            </button>
          </Card>
        ))}
      </div>
    </div>
  );
}
