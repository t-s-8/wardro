import * as React from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Shirt, SlidersHorizontal } from 'lucide-react';
import {
  CATEGORY_LABELS,
  STATUS_LABELS,
  type ItemStatus,
  type WardrobeCategory,
} from '@shared/schemas';
import { PageHeader, ProviderNotice } from '@/components/shared/Common';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/FormControls';
import { EmptyState } from '@/components/ui/Display';

export function WardrobePage() {
  const [search, setSearch] = React.useState('');
  const [category, setCategory] = React.useState<WardrobeCategory | 'all'>('all');
  const [status, setStatus] = React.useState<ItemStatus | 'all'>('all');
  const [sort, setSort] = React.useState<'newest' | 'name' | 'category'>('newest');

  return (
    <div>
      <PageHeader
        kicker="Digital Closet"
        title="Wardrobe"
        description="Search, filter, and organise every garment you own. Original photos are preserved separately from enhancements."
        actions={
          <Link to="/app/wardrobe/new">
            <Button>
              <Plus className="h-4 w-4" />
              Add Item
            </Button>
          </Link>
        }
      />

      <div className="mb-7">
        <ProviderNotice
          title="No Fake Inventory"
          description="This wardrobe intentionally starts empty. Adding, persisting, and deleting garments in Cloudflare D1 + private R2 storage arrives in Milestones 2–3."
        />
      </div>

      {/* Filter Toolbar */}
      <div className="mb-8 grid gap-3 border border-border bg-paper p-4 sm:grid-cols-2 lg:grid-cols-12">
        <div className="relative lg:col-span-5">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <Input
            type="search"
            aria-label="Search wardrobe items"
            placeholder="Search by name, brand, colour, or tag..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="lg:col-span-3">
          <Select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => setCategory(e.target.value as WardrobeCategory | 'all')}
          >
            <option value="all">All Categories</option>
            {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </Select>
        </div>
        <div className="lg:col-span-2">
          <Select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => setStatus(e.target.value as ItemStatus | 'all')}
          >
            <option value="all">All Statuses</option>
            {Object.entries(STATUS_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </Select>
        </div>
        <div className="lg:col-span-2">
          <Select
            aria-label="Sort items"
            value={sort}
            onChange={(e) => setSort(e.target.value as 'newest' | 'name' | 'category')}
          >
            <option value="newest">Newest</option>
            <option value="name">Name (A–Z)</option>
            <option value="category">Category</option>
          </Select>
        </div>
      </div>

      {/* Empty State */}
      <EmptyState
        icon={<Shirt className="h-5 w-5" strokeWidth={1.5} />}
        kicker="0 Garments Stored"
        title="Your digital closet is empty"
        description={
          search || category !== 'all' || status !== 'all'
            ? 'No garments match the current search or filter criteria.'
            : 'Start by photographing a garment you own. Use the item editor to preview crop, rotation, and safe local adjustments before saving.'
        }
        action={
          <>
            <Link to="/app/wardrobe/new">
              <Button>
                <Plus className="h-4 w-4" />
                Open Item Editor
              </Button>
            </Link>
            {(search || category !== 'all' || status !== 'all') && (
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch('');
                  setCategory('all');
                  setStatus('all');
                }}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Clear Filters
              </Button>
            )}
          </>
        }
      />
    </div>
  );
}
