import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ArrowLeft, Save, AlertTriangle, Layers, Link2 } from 'lucide-react';
import {
  useCampaignTypes,
  useCreateCampaignType,
  useUpdateCampaignType,
  usePlatforms,
  type CampaignTypePayload,
} from '@/hooks/api/useCampaigns';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Button } from '@/components/ui/button';
import { formatNaira, majorToCents, centsToMajor } from '@/lib/formatters';
import { ApiError } from '@/lib/apiClient';
import type { CampaignType } from '@/types/admin';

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

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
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
  const { data: platforms = [] } = usePlatforms();
  const createCampaignType = useCreateCampaignType();
  const updateCampaignType = useUpdateCampaignType();
  const canManage = useAdminPermission('settings.manage');

  const existing: CampaignType | undefined = campaignTypes.find((t) => t.id === id);

  // Form state — slug, unit label, icon, and sort order are all
  // auto-derived (see handleSubmit) rather than shown as inputs: the only
  // fields an admin needs to think about are display name, platform, and
  // action.
  const [platformId, setPlatformId] = useState('');
  const [action, setAction] = useState('Follow');
  const [displayName, setDisplayName] = useState('');
  const [description, setDescription] = useState('');
  const [priceMajor, setPriceMajor] = useState(250);
  const [payoutRateMajor, setPayoutRateMajor] = useState<number | ''>('');
  const [requiresAsset, setRequiresAsset] = useState(true);
  const [fulfillmentMode, setFulfillmentMode] = useState<'manual_review' | 'auto'>('manual_review');
  const [errorMsg, setErrorMsg] = useState('');
  const [hydrated, setHydrated] = useState(false);

  // Hydrate form when editing record becomes available
  useEffect(() => {
    if (isEditing && existing && !hydrated) {
      setPlatformId(existing.platform_id);
      setAction(existing.action);
      setDisplayName(existing.display_name);
      setDescription(existing.description ?? '');
      setPriceMajor(centsToMajor(existing.default_unit_price_cents));
      setPayoutRateMajor(existing.payout_rate_cents != null ? centsToMajor(existing.payout_rate_cents) : '');
      setRequiresAsset(existing.requires_asset);
      setFulfillmentMode(existing.fulfillment_mode);
      setHydrated(true);
    }
    if (!isEditing && !hydrated) {
      if (platforms.length > 0) setPlatformId(platforms[0].id);
      setHydrated(true);
    }
  }, [existing, isEditing, hydrated, platforms]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!platformId) {
      setErrorMsg('Choose a platform.');
      return;
    }

    const shared = {
      platform_id: platformId, display_name: displayName,
      description: description || null,
      default_unit_price_cents: majorToCents(priceMajor),
      payout_rate_cents: payoutRateMajor === '' ? null : majorToCents(payoutRateMajor as number),
      requires_asset: requiresAsset,
      fulfillment_mode: fulfillmentMode,
    };

    try {
      if (isEditing && existing) {
        // slug, action, unit_label, icon, and sort_order are set once at
        // creation and never re-derived on edit.
        await updateCampaignType.mutateAsync({ id: existing.id, payload: shared });
      } else {
        const payload: CampaignTypePayload = {
          ...shared,
          slug: slugify(displayName),
          action,
          unit_label: action,
          icon: null,
          sort_order: campaignTypes.length + 1,
        };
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
              ? 'Update pricing, labels, and fulfillment settings.'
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
          <SectionLabel>Identity {isEditing && '— action is immutable'}</SectionLabel>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Field label="Display Name" required>
              <input type="text" value={displayName}
                onChange={(e) => setDisplayName(e.target.value)} placeholder="e.g. X (Twitter) Follows" required className={INPUT} />
            </Field>
            <Field label="Platform" required hint={platforms.length === 0 ? 'Add a platform first.' : ''}>
              <select value={platformId} onChange={(e) => setPlatformId(e.target.value)} required className={INPUT}>
                <option value="" disabled>Select a platform…</option>
                {platforms.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </Field>
            <Field
              label="Action"
              required
              hint={isEditing ? 'Cannot be changed after creation.' : 'A short word — e.g. Follow, Like, Visit. Also shown to advertisers as the unit label.'}
            >
              <input type="text" disabled={isEditing} value={action}
                onChange={(e) => setAction(e.target.value)} placeholder="e.g. Follow" required className={INPUT} />
            </Field>
          </div>

          <Field label="Description" hint="Optional short description shown to advertisers.">
            <input type="text" value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description for advertisers…" className={INPUT} />
          </Field>
        </div>

        {/* ── Pricing ── */}
        <div className="rounded-2xl bg-card border border-border shadow-card p-6 space-y-5">
          <SectionLabel>Pricing <span className="normal-case font-normal text-muted-foreground">(Naira — stored as kobo)</span></SectionLabel>

          <Field
            label="Price per Unit (₦)"
            required
            hint="What the advertiser pays per unit. Used directly for budget calculations."
          >
            <input type="number" step="1" value={priceMajor}
              onChange={(e) => setPriceMajor(Number(e.target.value))} className={MONO_INPUT} />
          </Field>

          {priceMajor > 0 && (
            <div className="flex items-center gap-6 rounded-xl border border-border bg-muted/30 px-4 py-3 text-xs">
              <div className="space-y-0.5">
                <p className="text-muted-foreground font-medium">Price</p>
                <p className="font-mono font-bold text-foreground">{formatNaira(majorToCents(priceMajor))}</p>
              </div>
            </div>
          )}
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
                Synced to TaskFarm — read-only
              </p>
              <ReadOnlyRow label="TaskFarm Task Type" value={existing.integration_task_type ?? 'Not yet synced'} />
              <ReadOnlyRow label="TaskFarm Category UUID" value={existing.integration_category_uuid ?? 'Not yet synced'} />
            </div>
          ) : (
            <p className="text-[11px] text-muted-foreground">
              {isEditing
                ? 'Not yet synced — check the Sync Failed screen if this persists after saving.'
                : 'Saving pushes this type to TaskFarm instantly — nothing to configure on their side.'}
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
