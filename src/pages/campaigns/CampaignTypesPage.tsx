import React, { useState } from 'react';
import { Layers, Plus, Edit2, Power } from 'lucide-react';
import {
  useCampaignTypes,
  useCreateCampaignType,
  useUpdateCampaignType,
  useDisableCampaignType,
  type CampaignTypePayload,
} from '@/hooks/api/useCampaigns';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/Modal';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { formatNaira, centsToMajor, majorToCents } from '@/lib/formatters';
import { ApiError } from '@/lib/apiClient';
import type { CampaignType } from '@/types/admin';

const DEFAULT_SCHEMA_JSON = '{\n  "type": "object",\n  "required": [],\n  "properties": {\n    "handle": { "type": "string" }\n  }\n}';

export function CampaignTypesPage() {
  const { data: campaignTypes = [], isLoading } = useCampaignTypes();
  const createCampaignType = useCreateCampaignType();
  const updateCampaignType = useUpdateCampaignType();
  const disableCampaignType = useDisableCampaignType();
  const canManage = useAdminPermission('settings.manage');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingType, setEditingType] = useState<CampaignType | null>(null);

  // Form Fields
  const [slug, setSlug] = useState('');
  const [platform, setPlatform] = useState('');
  const [action, setAction] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('Sparkles');
  const [unitLabel, setUnitLabel] = useState('Unit');
  const [defaultPriceMajor, setDefaultPriceMajor] = useState(250);
  const [pricePer1000Major, setPricePer1000Major] = useState<number | ''>('');
  const [minPriceMajor, setMinPriceMajor] = useState(150);
  const [maxPriceMajor, setMaxPriceMajor] = useState(1000);
  const [schemaJson, setSchemaJson] = useState(DEFAULT_SCHEMA_JSON);
  const [requiresAsset, setRequiresAsset] = useState(true);
  const [fulfillmentMode, setFulfillmentMode] = useState<'manual_review' | 'auto'>('manual_review');
  const [sortOrder, setSortOrder] = useState(1);
  const [errorMsg, setErrorMsg] = useState('');

  const openCreateModal = () => {
    setEditingType(null);
    setSlug('');
    setPlatform('X (Twitter)');
    setAction('Follow Account');
    setDisplayName('');
    setDescription('');
    setIcon('Twitter');
    setUnitLabel('Follower');
    setDefaultPriceMajor(250);
    setPricePer1000Major('');
    setMinPriceMajor(150);
    setMaxPriceMajor(1000);
    setSchemaJson(DEFAULT_SCHEMA_JSON);
    setRequiresAsset(true);
    setFulfillmentMode('manual_review');
    setSortOrder(campaignTypes.length + 1);
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const openEditModal = (t: CampaignType) => {
    setEditingType(t);
    setSlug(t.slug);
    setPlatform(t.platform);
    setAction(t.action);
    setDisplayName(t.display_name);
    setDescription(t.description ?? '');
    setIcon(t.icon ?? '');
    setUnitLabel(t.unit_label);
    setDefaultPriceMajor(centsToMajor(t.default_unit_price_cents));
    setPricePer1000Major(t.price_per_1000_cents != null ? centsToMajor(t.price_per_1000_cents) : '');
    setMinPriceMajor(centsToMajor(t.min_unit_price_cents));
    setMaxPriceMajor(centsToMajor(t.max_unit_price_cents));
    setSchemaJson(t.required_fields_schema ? JSON.stringify(t.required_fields_schema, null, 2) : DEFAULT_SCHEMA_JSON);
    setRequiresAsset(t.requires_asset);
    setFulfillmentMode(t.fulfillment_mode);
    setSortOrder(t.sort_order);
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    // Client-side validations
    if (!editingType && !/^[a-z0-9-]+$/.test(slug)) {
      setErrorMsg('Slug must contain only lower-case alpha-dash characters (e.g. x-follows).');
      return;
    }
    if (maxPriceMajor < minPriceMajor) {
      setErrorMsg('Maximum unit price must be greater than or equal to minimum unit price.');
      return;
    }
    let schema;
    try {
      schema = JSON.parse(schemaJson);
    } catch {
      setErrorMsg('Invalid JSON structure in required_fields_schema editor.');
      return;
    }
    // The admin API's schema validator only accepts string/integer/number/boolean/url
    // property types — "array" (used by some real seeded types like poll_vote) 500s
    // unconditionally server-side rather than returning a clean 422. Block it here.
    const propertyTypes: string[] = Object.values(schema?.properties ?? {}).map((p) => (p as { type?: string })?.type ?? '');
    if (propertyTypes.includes('array')) {
      setErrorMsg('"array" is not a supported field type for admin-managed schemas — the API 500s on it. Use string/integer/number/boolean/url instead.');
      return;
    }

    const payload: CampaignTypePayload = {
      slug,
      platform,
      action,
      display_name: displayName,
      description: description || null,
      icon: icon || null,
      unit_label: unitLabel,
      default_unit_price_cents: majorToCents(defaultPriceMajor),
      price_per_1000_cents: pricePer1000Major === '' ? null : majorToCents(pricePer1000Major),
      min_unit_price_cents: majorToCents(minPriceMajor),
      max_unit_price_cents: majorToCents(maxPriceMajor),
      required_fields_schema: schema,
      requires_asset: requiresAsset,
      fulfillment_mode: fulfillmentMode,
      sort_order: Number(sortOrder),
    };

    try {
      if (editingType) {
        // slug/platform/action are not updatable via PATCH
        const { slug: _slug, platform: _platform, action: _action, ...updatable } = payload;
        void _slug; void _platform; void _action;
        await updateCampaignType.mutateAsync({ id: editingType.id, payload: updatable });
      } else {
        await createCampaignType.mutateAsync(payload);
      }
      setIsModalOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Layers className="h-6 w-6 text-primary" />
            Campaign Types Registry
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Configure action types, platform pricing limits, unit labels, and JSON schemas.
          </p>
        </div>
        {canManage && (
          <Button onClick={openCreateModal} className="gap-2">
            <Plus className="h-4 w-4" />
            Create Campaign Type
          </Button>
        )}
      </div>

      {/* Table */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Display Name & Slug</TableHead>
            <TableHead>Platform / Action</TableHead>
            <TableHead>Unit Label</TableHead>
            <TableHead>Pricing Limits (Default / Min / Max)</TableHead>
            <TableHead>Assets Required</TableHead>
            <TableHead>Fulfillment</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={8} className="text-center py-8 text-muted-foreground text-xs">
                Loading campaign types...
              </TableCell>
            </TableRow>
          ) : (
            campaignTypes.map((t) => (
              <TableRow key={t.id} className={!t.is_enabled ? 'opacity-60 bg-muted/20' : ''}>
                <TableCell className="font-semibold text-foreground">
                  {t.display_name}
                  <code className="text-[11px] font-mono text-muted-foreground block">{t.slug}</code>
                </TableCell>
                <TableCell className="text-xs">
                  <span className="font-medium text-foreground">{t.platform}</span>
                  <span className="text-muted-foreground block text-[11px]">{t.action}</span>
                </TableCell>
                <TableCell className="text-xs font-medium">{t.unit_label}</TableCell>
                <TableCell className="text-xs font-mono">
                  <div className="text-foreground">
                    Rate: <strong>{formatNaira(t.price_per_1000_cents ?? t.default_unit_price_cents * 1000)}</strong> / 1000
                  </div>
                  <div>Default: <strong className="text-foreground">{formatNaira(t.default_unit_price_cents)}</strong></div>
                  <div className="text-[11px] text-muted-foreground">
                    Min: {formatNaira(t.min_unit_price_cents)} • Max: {formatNaira(t.max_unit_price_cents)}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant={t.requires_asset ? 'primary' : 'outline'}>
                    {t.requires_asset ? 'Yes' : 'No'}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge variant={t.fulfillment_mode === 'auto' ? 'success' : 'outline'}>
                    {t.fulfillment_mode === 'auto' ? 'Auto-Fulfill' : 'Manual Review'}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge variant={t.is_enabled ? 'success' : 'destructive'}>
                    {t.is_enabled ? 'Enabled' : 'Disabled (permanent — no re-enable endpoint)'}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  {canManage && (
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => openEditModal(t)} className="h-8">
                        <Edit2 className="h-3.5 w-3.5" />
                      </Button>
                      {t.is_enabled && (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={disableCampaignType.isPending}
                          onClick={() => disableCampaignType.mutate(t.id)}
                          className="h-8 text-amber-600 hover:bg-amber-500/10"
                          title="Disable — there is no API endpoint to re-enable a campaign type"
                        >
                          <Power className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {/* Create/Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingType ? `Edit Campaign Type: ${editingType.display_name}` : 'Create New Campaign Type'}
        description="Define pricing limits (cents), required fields schema, and platform action details."
        maxWidth="lg"
      >
        <form onSubmit={handleFormSubmit} className="space-y-4 pt-2">
          {errorMsg && (
            <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-600">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Slug {editingType ? '(Immutable)' : '(Alpha-dash)'}
              </label>
              <input
                type="text"
                disabled={!!editingType}
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="e.g. x-follows"
                required
                className="w-full rounded-lg border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Display Name</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. X (Twitter) Follows"
                required
                className="w-full rounded-lg border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Platform {editingType ? '(Immutable)' : ''}
              </label>
              <input
                type="text"
                disabled={!!editingType}
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                placeholder="e.g. X (Twitter)"
                required
                className="w-full rounded-lg border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Action {editingType ? '(Immutable)' : ''}
              </label>
              <input
                type="text"
                disabled={!!editingType}
                value={action}
                onChange={(e) => setAction(e.target.value)}
                placeholder="e.g. Follow Account"
                required
                className="w-full rounded-lg border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Unit Label</label>
              <input
                type="text"
                value={unitLabel}
                onChange={(e) => setUnitLabel(e.target.value)}
                placeholder="e.g. Follower"
                required
                className="w-full rounded-lg border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Sort Order</label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className="w-full rounded-lg border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          {/* Pricing in Naira */}
          <div className="rounded-xl border bg-muted/30 p-3 space-y-3">
            <span className="text-xs font-bold text-foreground block">
              Pricing Configuration (Naira Major Units → Stored in Integer Cents)
            </span>
            <div>
              <label className="block text-[11px] text-muted-foreground mb-1">Price per 1000 (₦) — headline catalog rate</label>
              <input
                type="number"
                step="1"
                value={pricePer1000Major}
                onChange={(e) => {
                  const val = e.target.value === '' ? '' : Number(e.target.value);
                  setPricePer1000Major(val);
                  if (val !== '') setDefaultPriceMajor(val / 1000);
                }}
                placeholder="e.g. 1000"
                className="w-full rounded-lg border bg-background px-2 py-1.5 text-xs font-mono font-semibold"
              />
              <p className="text-[11px] text-muted-foreground mt-1">
                Display-only catalog rate — auto-fills Default Unit Price below (still editable independently; budget math always uses Default/Min/Max).
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-muted-foreground mb-1">Default Unit Price (₦)</label>
                <input
                  type="number"
                  step="1"
                  value={defaultPriceMajor}
                  onChange={(e) => setDefaultPriceMajor(Number(e.target.value))}
                  className="w-full rounded-lg border bg-background px-2 py-1.5 text-xs font-mono font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] text-muted-foreground mb-1">Min Unit Price (₦)</label>
                <input
                  type="number"
                  step="1"
                  value={minPriceMajor}
                  onChange={(e) => setMinPriceMajor(Number(e.target.value))}
                  className="w-full rounded-lg border bg-background px-2 py-1.5 text-xs font-mono font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] text-muted-foreground mb-1">Max Unit Price (₦)</label>
                <input
                  type="number"
                  step="1"
                  value={maxPriceMajor}
                  onChange={(e) => setMaxPriceMajor(Number(e.target.value))}
                  className="w-full rounded-lg border bg-background px-2 py-1.5 text-xs font-mono font-semibold"
                />
              </div>
            </div>
          </div>

          {/* JSON Schema Editor */}
          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Required Fields JSON Schema
            </label>
            <textarea
              rows={6}
              value={schemaJson}
              onChange={(e) => setSchemaJson(e.target.value)}
              className="w-full rounded-lg border bg-background p-3 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <p className="text-[11px] text-muted-foreground mt-1">
              Supported property types: string, integer, number, boolean, url. "array" is not supported and will fail.
            </p>
          </div>

          {/* Asset toggle */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="requiresAsset"
              checked={requiresAsset}
              onChange={(e) => setRequiresAsset(e.target.checked)}
              className="rounded border"
            />
            <label htmlFor="requiresAsset" className="text-xs font-semibold text-foreground">
              Requires Asset Upload on Submission
            </label>
          </div>

          {/* Fulfillment mode */}
          <div className="rounded-xl border bg-muted/30 p-3 space-y-2">
            <span className="text-xs font-bold text-foreground block">Fulfillment Mode</span>
            <div className="flex gap-4">
              <label className="flex items-center gap-1.5 text-xs">
                <input
                  type="radio"
                  name="fulfillmentMode"
                  checked={fulfillmentMode === 'manual_review'}
                  onChange={() => setFulfillmentMode('manual_review')}
                />
                Manual Review
              </label>
              <label className="flex items-center gap-1.5 text-xs">
                <input
                  type="radio"
                  name="fulfillmentMode"
                  checked={fulfillmentMode === 'auto'}
                  onChange={() => setFulfillmentMode('auto')}
                />
                Auto-Fulfill
              </label>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Auto-Fulfill instantly reserves budget and pushes to the integration on submit — subject to the global "Require Campaign Review" kill switch in Platform Settings (when that's on, every type goes to manual review regardless of this setting).
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={createCampaignType.isPending || updateCampaignType.isPending}>
              {editingType ? 'Save Campaign Type' : 'Create Campaign Type'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
