import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ArrowLeft, Save, AlertTriangle, Layers, Link2 } from 'lucide-react';
import {
  useCampaignTypes,
  useCreateCampaignType,
  useUpdateCampaignType,
  type CampaignTypePayload,
} from '@/hooks/api/useCampaigns';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Button } from '@/components/ui/button';
import { formatNaira, centsToMajor, majorToCents } from '@/lib/formatters';
import { ApiError } from '@/lib/apiClient';
import type { CampaignType } from '@/types/admin';

const DEFAULT_SCHEMA_JSON =
  '{\n  "type": "object",\n  "required": [],\n  "properties": {\n    "handle": { "type": "string" }\n  }\n}';

// ── helpers ────────────────────────────────────────────────────────────────

const INPUT =
  'w-full h-10 rounded-xl border border-border bg-background px-3.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-colors disabled:opacity-50 disabled:cursor-not-allowed placeholder:text-muted-foreground/60';

const MONO_INPUT =
  'w-full h-10 rounded-xl border border-border bg-background px-3.5 text-sm font-mono font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-colors';

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 pb-3 mb-1">
      <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground whitespace-nowrap">{children}</span>
      <div className="flex-1 h-px bg-border" />
    </div>
  );
}

function Field({ label, hint, required, children }: { label: string; hint?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold text-foreground">
        {label}{required && <span className="text-rose-500 ml-0.5">*</span>}
      </label>
      {children}
      {hint && <p className="text-[11px] text-muted-foreground leading-relaxed">{hint}</p>}
    </div>
  );
}

function ReadOnlyRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-muted/20 px-4 py-2.5">
      <span className="text-xs font-semibold text-muted-foreground">{label}</span>
      <span className="text-xs font-mono font-bold text-foreground text-right">{value}</span>
    </div>
  );
}

function Toggle({ checked, onChange, label, desc }: { checked: boolean; onChange: (v: boolean) => void; label: string; desc?: string }) {
  return (
    <div className="flex items-start gap-3.5">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${
          checked ? 'border-primary bg-primary' : 'border-border bg-muted'
        }`}
      >
        <span className={`h-4 w-4 rounded-full bg-white shadow transition-transform duration-200 ${checked ? 'translate-x-5' : 'translate-x-0.5'}`} />
      </button>
      <div>
        <p className="text-sm font-semibold text-foreground leading-none">{label}</p>
        {desc && <p className="text-xs text-muted-foreground mt-1">{desc}</p>}
      </div>
    </div>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────

export function CampaignTypeFormPage() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const isEditing = !!id;

  const { data: campaignTypes = [] } = useCampaignTypes();
  const createCampaignType = useCreateCampaignType();
  const updateCampaignType = useUpdateCampaignType();
  const canManage = useAdminPermission('settings.manage');

  const existing: CampaignType | undefined = campaignTypes.find((t) => t.id === id);

  // Form state
  const [slug, setSlug] = useState('');
  const [platform, setPlatform] = useState('X (Twitter)');
  const [action, setAction] = useState('Follow Account');
  const [displayName, setDisplayName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('');
  const [unitLabel, setUnitLabel] = useState('Unit');
  const [defaultPriceMajor, setDefaultPriceMajor] = useState(250);
  const [pricePer1000Major, setPricePer1000Major] = useState<number | ''>('');
  const [minPriceMajor, setMinPriceMajor] = useState(150);
  const [maxPriceMajor, setMaxPriceMajor] = useState(1000);
  const [payoutRateMajor, setPayoutRateMajor] = useState<number | ''>('');
  const [schemaJson, setSchemaJson] = useState(DEFAULT_SCHEMA_JSON);
  const [requiresAsset, setRequiresAsset] = useState(true);
  const [fulfillmentMode, setFulfillmentMode] = useState<'manual_review' | 'auto'>('manual_review');
  const [sortOrder, setSortOrder] = useState(1);
  const [errorMsg, setErrorMsg] = useState('');
  const [hydrated, setHydrated] = useState(false);

  // Hydrate form when editing record becomes available
  useEffect(() => {
    if (isEditing && existing && !hydrated) {
      setSlug(existing.slug);
      setPlatform(existing.platform);
      setAction(existing.action);
      setDisplayName(existing.display_name);
      setDescription(existing.description ?? '');
      setIcon(existing.icon ?? '');
      setUnitLabel(existing.unit_label);
      setDefaultPriceMajor(centsToMajor(existing.default_unit_price_cents));
      setPricePer1000Major(existing.price_per_1000_cents != null ? centsToMajor(existing.price_per_1000_cents) : '');
      setMinPriceMajor(centsToMajor(existing.min_unit_price_cents));
      setMaxPriceMajor(centsToMajor(existing.max_unit_price_cents));
      setPayoutRateMajor(existing.payout_rate_cents != null ? centsToMajor(existing.payout_rate_cents) : '');
      setSchemaJson(existing.required_fields_schema ? JSON.stringify(existing.required_fields_schema, null, 2) : DEFAULT_SCHEMA_JSON);
      setRequiresAsset(existing.requires_asset);
      setFulfillmentMode(existing.fulfillment_mode);
      setSortOrder(existing.sort_order);
      setHydrated(true);
    }
    if (!isEditing && !hydrated) {
      setSortOrder(campaignTypes.length + 1);
      setHydrated(true);
    }
  }, [existing, isEditing, hydrated, campaignTypes.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!isEditing && !/^[a-z0-9-]+$/.test(slug)) {
      setErrorMsg('Slug must contain only lower-case letters, digits, and hyphens (e.g. x-follows).');
      return;
    }
    if (maxPriceMajor < minPriceMajor) {
      setErrorMsg('Maximum unit price must be ≥ minimum unit price.');
      return;
    }
    let schema;
    try { schema = JSON.parse(schemaJson); }
    catch { setErrorMsg('Invalid JSON in required_fields_schema editor.'); return; }

    const propTypes: string[] = Object.values(schema?.properties ?? {}).map(
      (p) => (p as { type?: string })?.type ?? ''
    );
    if (propTypes.includes('array')) {
      setErrorMsg('"array" property type is not supported — the API will error. Use string / integer / number / boolean / url.');
      return;
    }

    const payload: CampaignTypePayload = {
      slug, platform, action, display_name: displayName,
      description: description || null, icon: icon || null,
      unit_label: unitLabel,
      default_unit_price_cents: majorToCents(defaultPriceMajor),
      price_per_1000_cents: pricePer1000Major === '' ? null : majorToCents(pricePer1000Major as number),
      min_unit_price_cents: majorToCents(minPriceMajor),
      max_unit_price_cents: majorToCents(maxPriceMajor),
      payout_rate_cents: payoutRateMajor === '' ? null : majorToCents(payoutRateMajor as number),
      required_fields_schema: schema, requires_asset: requiresAsset,
      fulfillment_mode: fulfillmentMode, sort_order: Number(sortOrder),
    };

    try {
      if (isEditing && existing) {
        const { slug: _s, platform: _p, action: _a, ...updatable } = payload;
        void _s; void _p; void _a;
        await updateCampaignType.mutateAsync({ id: existing.id, payload: updatable });
      } else {
        await createCampaignType.mutateAsync(payload);
      }
      navigate('/admin/campaign-types');
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  const isBusy = createCampaignType.isPending || updateCampaignType.isPending;

  if (!canManage) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3 text-center">
        <p className="text-sm font-semibold text-foreground">You don't have permission to manage campaign types.</p>
        <Link to="/admin/campaign-types"><Button variant="outline" size="sm">Go Back</Button></Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-12">
      {/* ── Breadcrumb ── */}
      <Link
        to="/admin/campaign-types"
        className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors group"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-muted group-hover:bg-primary/10 group-hover:text-primary transition-colors">
          <ArrowLeft className="h-3.5 w-3.5" />
        </span>
        Back to Campaign Types
      </Link>

      {/* ── Page heading ── */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
          <Layers className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {isEditing ? `Edit: ${existing?.display_name ?? '…'}` : 'Create Campaign Type'}
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {isEditing
              ? 'Update pricing, labels, schema and fulfillment settings.'
              : 'Configure a new campaign type for advertisers to use on the platform.'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Error banner */}
        {errorMsg && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/25 bg-rose-500/8 p-4 text-sm text-rose-600 dark:text-rose-400 font-medium">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* ── Identity ── */}
        <div className="rounded-2xl bg-card border border-border shadow-card p-6 space-y-5">
          <SectionLabel>Identity {isEditing && '— slug / platform / action are immutable'}</SectionLabel>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Field label="Slug" required hint={isEditing ? 'Cannot be changed after creation.' : 'Lowercase letters, digits, hyphens only — e.g. x-follows'}>
              <input type="text" disabled={isEditing} value={slug}
                onChange={(e) => setSlug(e.target.value)} placeholder="e.g. x-follows" required className={INPUT} />
            </Field>
            <Field label="Display Name" required>
              <input type="text" value={displayName}
                onChange={(e) => setDisplayName(e.target.value)} placeholder="e.g. X (Twitter) Follows" required className={INPUT} />
            </Field>
            <Field label="Platform" required hint={isEditing ? 'Cannot be changed after creation.' : ''}>
              <input type="text" disabled={isEditing} value={platform}
                onChange={(e) => setPlatform(e.target.value)} placeholder="e.g. X (Twitter)" required className={INPUT} />
            </Field>
            <Field label="Action" required hint={isEditing ? 'Cannot be changed after creation.' : ''}>
              <input type="text" disabled={isEditing} value={action}
                onChange={(e) => setAction(e.target.value)} placeholder="e.g. Follow Account" required className={INPUT} />
            </Field>
          </div>

          <Field label="Description" hint="Optional short description shown to advertisers.">
            <input type="text" value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description for advertisers…" className={INPUT} />
          </Field>
        </div>

        {/* ── Labels & Display ── */}
        <div className="rounded-2xl bg-card border border-border shadow-card p-6 space-y-5">
          <SectionLabel>Labels & Display</SectionLabel>
          <div className="grid grid-cols-3 gap-4">
            <Field label="Unit Label" required>
              <input type="text" value={unitLabel} onChange={(e) => setUnitLabel(e.target.value)}
                placeholder="e.g. Follower" required className={INPUT} />
            </Field>
            <Field label="Icon Name">
              <input type="text" value={icon} onChange={(e) => setIcon(e.target.value)}
                placeholder="e.g. Twitter" className={INPUT} />
            </Field>
            <Field label="Sort Order">
              <input type="number" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))}
                className={MONO_INPUT} />
            </Field>
          </div>
        </div>

        {/* ── Pricing ── */}
        <div className="rounded-2xl bg-card border border-border shadow-card p-6 space-y-5">
          <SectionLabel>Pricing <span className="normal-case font-normal text-muted-foreground">(Naira — stored as kobo)</span></SectionLabel>

          <Field
            label="Price per 1,000 Units (₦)"
            hint="The headline catalog rate shown to advertisers. Auto-fills the Default Unit Price field below."
          >
            <input
              type="number" step="1"
              value={pricePer1000Major}
              onChange={(e) => {
                const val = e.target.value === '' ? '' : Number(e.target.value);
                setPricePer1000Major(val);
                if (val !== '') setDefaultPriceMajor(Number(val) / 1000);
              }}
              placeholder="e.g. 1000" className={MONO_INPUT}
            />
          </Field>

          <div className="grid grid-cols-3 gap-4">
            <Field label="Default Unit Price (₦)" hint="Used for budget calculations.">
              <input type="number" step="1" value={defaultPriceMajor}
                onChange={(e) => setDefaultPriceMajor(Number(e.target.value))} className={MONO_INPUT} />
            </Field>
            <Field label="Min Unit Price (₦)" hint="Advertiser floor price.">
              <input type="number" step="1" value={minPriceMajor}
                onChange={(e) => setMinPriceMajor(Number(e.target.value))} className={MONO_INPUT} />
            </Field>
            <Field label="Max Unit Price (₦)" hint="Advertiser ceiling price.">
              <input type="number" step="1" value={maxPriceMajor}
                onChange={(e) => setMaxPriceMajor(Number(e.target.value))} className={MONO_INPUT} />
            </Field>
          </div>

          {/* Live preview */}
          {(defaultPriceMajor || minPriceMajor || maxPriceMajor) && (
            <div className="flex items-center gap-6 rounded-xl border border-border bg-muted/30 px-4 py-3 text-xs">
              <div className="space-y-0.5">
                <p className="text-muted-foreground font-medium">Default</p>
                <p className="font-mono font-bold text-foreground">{formatNaira(majorToCents(defaultPriceMajor))}</p>
              </div>
              <div className="h-8 w-px bg-border" />
              <div className="space-y-0.5">
                <p className="text-muted-foreground font-medium">Range</p>
                <p className="font-mono font-bold text-foreground">{formatNaira(majorToCents(minPriceMajor))} – {formatNaira(majorToCents(maxPriceMajor))}</p>
              </div>
              {pricePer1000Major !== '' && (
                <>
                  <div className="h-8 w-px bg-border" />
                  <div className="space-y-0.5">
                    <p className="text-muted-foreground font-medium">Per 1,000</p>
                    <p className="font-mono font-bold text-foreground">{formatNaira(majorToCents(pricePer1000Major as number))}</p>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* ── Required Fields Schema ── */}
        <div className="rounded-2xl bg-card border border-border shadow-card p-6 space-y-4">
          <SectionLabel>Required Fields JSON Schema</SectionLabel>
          <textarea
            rows={9}
            value={schemaJson}
            onChange={(e) => setSchemaJson(e.target.value)}
            className="w-full rounded-xl border border-border bg-muted/20 p-4 font-mono text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary resize-none leading-relaxed"
          />
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/6 px-4 py-3 text-xs text-amber-700 dark:text-amber-400 flex items-start gap-2">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <span>
              Supported property types:{' '}
              <code className="font-mono bg-amber-500/10 px-1 rounded">string · integer · number · boolean · url</code>.
              Using <code className="font-mono bg-amber-500/10 px-1 rounded">array</code> will cause a server error.
            </span>
          </div>
        </div>

        {/* ── Behaviour ── */}
        <div className="rounded-2xl bg-card border border-border shadow-card p-6 space-y-6">
          <SectionLabel>Behaviour</SectionLabel>

          <Toggle
            checked={requiresAsset}
            onChange={setRequiresAsset}
            label="Requires Asset Upload"
            desc="Advertisers must upload a creative image or file when submitting this campaign type."
          />

          <div className="space-y-3">
            <p className="text-sm font-semibold text-foreground">Fulfillment Mode</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  value: 'manual_review',
                  label: 'Manual Review',
                  desc: 'Campaign goes into the moderation queue for an admin to approve before going live.',
                },
                {
                  value: 'auto',
                  label: 'Auto-Fulfill',
                  desc: 'Budget is reserved and campaign is pushed to the integration engine immediately on submission.',
                },
              ].map(({ value, label, desc }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setFulfillmentMode(value as 'manual_review' | 'auto')}
                  className={`text-left p-4 rounded-xl border-2 transition-all ${
                    fulfillmentMode === value
                      ? 'border-primary bg-primary/5'
                      : 'border-border bg-muted/10 hover:bg-muted/30'
                  }`}
                >
                  <div className="flex items-center gap-2.5 mb-1.5">
                    <div className={`h-4 w-4 rounded-full border-2 flex items-center justify-center transition-colors shrink-0 ${
                      fulfillmentMode === value ? 'border-primary bg-primary' : 'border-border bg-background'
                    }`}>
                      {fulfillmentMode === value && <div className="h-1.5 w-1.5 rounded-full bg-white" />}
                    </div>
                    <span className="text-sm font-bold text-foreground">{label}</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed pl-6">{desc}</p>
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              ⚠️ Overridden by the global "Require Campaign Review" kill switch in Platform Settings when enabled.
            </p>
          </div>
        </div>

        {/* ── Integration (TaskFarm) ── */}
        <div className="rounded-2xl bg-card border border-border shadow-card p-6 space-y-5">
          <SectionLabel>
            <span className="inline-flex items-center gap-1.5">
              <Link2 className="h-3.5 w-3.5" /> Integration
            </span>
          </SectionLabel>

          {isEditing && existing && (existing.integration_task_type || existing.integration_category_uuid) ? (
            <div className="space-y-2 pt-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Auto-mapped to TaskFarm — read-only
              </p>
              <ReadOnlyRow label="TaskFarm Task Type" value={existing.integration_task_type ?? 'Not yet mapped'} />
              <ReadOnlyRow label="TaskFarm Category UUID" value={existing.integration_category_uuid ?? 'Not yet synced'} />
            </div>
          ) : (
            <p className="text-[11px] text-muted-foreground">
              {isEditing
                ? "Not yet mapped — TaskFarm auto-provisions a matching task type the first time a campaign of this type is pushed, or an admin can create one manually on TaskFarm using this type's slug (uppercased) as the code."
                : 'The TaskFarm task type and category are mapped automatically the first time a campaign of this type syncs — nothing to configure here.'}
            </p>
          )}

          <Field
            label="Fulfillment Payout Rate (₦)"
            hint="What we pay the fulfillment partner per unit — leave blank to accept their default rate."
          >
            <input
              type="number" step="1"
              value={payoutRateMajor}
              onChange={(e) => setPayoutRateMajor(e.target.value === '' ? '' : Number(e.target.value))}
              placeholder="Leave blank for partner default"
              className={MONO_INPUT}
            />
          </Field>
        </div>

        {/* ── Submit bar ── */}
        <div className="flex items-center justify-between gap-4 rounded-2xl bg-card border border-border shadow-card px-6 py-4">
          <Link to="/admin/campaign-types">
            <Button type="button" variant="outline">Cancel</Button>
          </Link>
          <Button type="submit" disabled={isBusy} className="gap-2 font-semibold px-6">
            <Save className="h-4 w-4" />
            {isEditing
              ? isBusy ? 'Saving…' : 'Save Changes'
              : isBusy ? 'Creating…' : 'Create Campaign Type'}
          </Button>
        </div>
      </form>
    </div>
  );
}
