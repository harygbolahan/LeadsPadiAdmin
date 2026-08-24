import { useState } from 'react';
import { Settings, Save, Check, AlertTriangle, RotateCcw, ShieldCheck, SlidersHorizontal, Gauge, Share2 } from 'lucide-react';
import { usePlatformSettings, useUpdatePlatformSettings, type SettingDefinition } from '@/hooks/api/useSettings';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { formatNaira } from '@/lib/formatters';
import { ApiError } from '@/lib/apiClient';

type Unit = 'days' | 'cents' | 'retries';

interface SettingMeta {
  title: string;
  description: string;
  unit?: Unit;
}

/**
 * Only these registry keys are surfaced on this page — the backend registry
 * (SystemSettingRegistry) has more, but the rest are either managed on a
 * dedicated page (tax_* on Fees & Tax), not yet wired to any code path
 * (idempotency_key_ttl_minutes), or deliberately kept out of this UI.
 *
 * Grouped into fixed sections (rather than tabs) so every control an admin
 * needs is visible on one screen without extra clicks.
 */
const SETTING_SECTIONS: { id: string; title: string; blurb: string; icon: typeof Settings; keys: string[] }[] = [
  {
    id: 'features',
    title: 'Campaign Behavior',
    blurb: 'What happens to a campaign as it moves through review and while it is live.',
    icon: SlidersHorizontal,
    keys: ['require_campaign_review', 'pause_resume_enabled'],
  },
  {
    id: 'security',
    title: 'Security & Authentication',
    blurb: 'How strictly the platform verifies who someone is before granting access.',
    icon: ShieldCheck,
    keys: ['require_email_verification', 'require_two_factor_admin', 'require_two_factor_advertiser'],
  },
  {
    id: 'operations',
    title: 'Operational Limits',
    blurb: 'Numeric thresholds and time windows for budgets, refunds, invitations, and support.',
    icon: Gauge,
    keys: [
      'invitation_expiry_days',
      'minimum_campaign_budget_cents',
      'maximum_campaign_budget_cents',
      'refund_window_days',
      'support_reopen_window_days',
      'low_balance_threshold_cents',
      'max_integration_sync_retry_rounds',
    ],
  },
  {
    id: 'referrals',
    title: 'Referral Program',
    blurb: 'Reward users for bringing in new advertisers. Both bonuses are computed off a wallet funding deposit, so a percentage always has a real amount to apply to.',
    icon: Share2,
    keys: [
      'referral_program_enabled',
      'referral_first_funding_bonus_enabled',
      'referral_first_funding_bonus_type',
      'referral_first_funding_bonus_value',
      'referral_recurring_commission_enabled',
      'referral_recurring_commission_type',
      'referral_recurring_commission_value',
    ],
  },
];

const SETTING_METADATA: Record<string, SettingMeta> = {
  require_campaign_review: {
    title: 'Require Campaign Review Before Launch',
    description:
      "Master review switch. When on, every submitted campaign goes to pending review — no matter what its campaign type's own auto-fulfillment setting says.",
  },
  pause_resume_enabled: {
    title: 'Allow Pause/Resume on Live Campaigns',
    description: 'Lets advertisers pause a running campaign and resume it later instead of only being able to cancel.',
  },
  require_email_verification: {
    title: 'Email Verification Enforcement',
    description: 'Disabled = never required. Login = required to sign in at all. ("Sensitive Actions" no longer restricts anything — campaign launch and wallet funding are always allowed regardless of verification.)',
  },
  require_two_factor_admin: {
    title: 'Require Two-Factor for Admins',
    description: 'Admin staff are prompted to set up two-factor authentication the next time they log in.',
  },
  require_two_factor_advertiser: {
    title: 'Require Two-Factor for Advertisers',
    description: 'Advertiser accounts are prompted to set up two-factor authentication the next time they log in.',
  },
  invitation_expiry_days: {
    title: 'Invitation Link Expiry',
    description: 'How long a pending invitation link stays valid before it expires.',
    unit: 'days',
  },
  minimum_campaign_budget_cents: {
    title: 'Minimum Campaign Budget',
    description: 'The smallest budget a campaign is allowed to launch with, enforced at submission.',
    unit: 'cents',
  },
  maximum_campaign_budget_cents: {
    title: 'Maximum Campaign Budget',
    description: 'The largest budget a campaign is allowed to launch with, enforced at submission. Leave unset for no ceiling.',
    unit: 'cents',
  },
  refund_window_days: {
    title: 'Withdrawal Refund Window',
    description: 'How many days back a processed withdrawal can still be refunded.',
    unit: 'days',
  },
  support_reopen_window_days: {
    title: 'Support Ticket Reopen Window',
    description: "How long after a support ticket is marked resolved a user can still reopen it before it's permanently locked.",
    unit: 'days',
  },
  low_balance_threshold_cents: {
    title: 'Low Balance Warning Threshold',
    description: 'When an advertiser wallet balance drops below this, they get a low-balance warning.',
    unit: 'cents',
  },
  max_integration_sync_retry_rounds: {
    title: 'Max Integration Sync Retries',
    description: 'How many times a failed campaign sync to the Integration Service is retried before it stays failed.',
    unit: 'retries',
  },
  referral_program_enabled: {
    title: 'Enable Referral Program',
    description: 'Master switch. When off, no referral commission accrues even if the bonus types below are individually enabled.',
  },
  referral_first_funding_bonus_enabled: {
    title: 'First-Funding Bonus',
    description: "Pays the referrer once, when their referred user's first wallet deposit is confirmed.",
  },
  referral_first_funding_bonus_type: {
    title: 'First-Funding Bonus Type',
    description: 'Flat = a fixed cents amount. Percentage = a share of the first deposit.',
  },
  referral_first_funding_bonus_value: {
    title: 'First-Funding Bonus Value',
    description: 'Flat type: value is cents. Percentage type: value is basis points (1000 = 10.00%) of the deposit.',
  },
  referral_recurring_commission_enabled: {
    title: 'Recurring Funding Commission',
    description: "Pays the referrer on every confirmed deposit their referred user makes after the first.",
  },
  referral_recurring_commission_type: {
    title: 'Recurring Commission Type',
    description: 'Flat = a fixed cents amount per deposit. Percentage = a share of each deposit.',
  },
  referral_recurring_commission_value: {
    title: 'Recurring Commission Value',
    description: 'Flat type: value is cents. Percentage type: value is basis points (1000 = 10.00%) of each deposit.',
  },
};

function describeDefault(def: SettingDefinition, unit?: Unit): string {
  if (def.default === null) return 'No limit (unset)';
  if (def.type === 'bool') return def.default ? 'Enabled' : 'Disabled';
  if (def.type === 'enum') return String(def.default);
  if (unit === 'cents') return `${formatNaira(Number(def.default))}`;
  if (unit === 'days') return `${def.default} day${Number(def.default) === 1 ? '' : 's'}`;
  if (unit === 'retries') return `${def.default} retr${Number(def.default) === 1 ? 'y' : 'ies'}`;
  return String(def.default);
}

export function PlatformSettingsPage() {
  const { data: settings, isLoading } = usePlatformSettings();
  const updateSettings = useUpdatePlatformSettings();
  const canManage = useAdminPermission('settings.manage');

  const [formValues, setFormValues] = useState<Record<string, unknown>>({});
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isConfirmSaveOpen, setIsConfirmSaveOpen] = useState(false);

  // Sync form values from fetched settings
  const [settingsSynced, setSettingsSynced] = useState(false);
  if (settings && !settingsSynced) {
    setSettingsSynced(true);
    setFormValues(settings.data);
  }

  const handleInputChange = (key: string, val: unknown) => {
    setFormValues((prev) => ({ ...prev, [key]: val }));
  };

  const handleResetForm = () => {
    if (settings) {
      setFormValues(settings.data);
    }
  };

  const handleExecuteSave = async () => {
    setErrorMsg('');
    try {
      await updateSettings.mutateAsync(formValues);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2500);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  if (isLoading || !settings) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <div className="animate-pulse flex flex-col space-y-4">
          <div className="h-8 w-64 bg-muted rounded-xl" />
          <div className="h-4 w-96 bg-muted/60 rounded" />
          <div className="h-48 w-full bg-muted/20 rounded-2xl mt-6" />
        </div>
      </div>
    );
  }

  const definitions = settings.definitions || {};

  // Check if form has unsaved modifications
  const hasUnsavedChanges = Object.keys(formValues).some(
    (key) => JSON.stringify(formValues[key]) !== JSON.stringify(settings.data[key])
  );

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <Settings className="h-6 w-6" />
            </div>
            Platform Settings
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Global rules for campaign review, account security, and operational limits. Changes take effect immediately.
          </p>
        </div>

        {canManage && (
          <div className="flex items-center gap-2.5">
            {hasUnsavedChanges && (
              <Button type="button" variant="outline" size="sm" onClick={handleResetForm} className="gap-1.5 rounded-xl text-xs">
                <RotateCcw className="h-3.5 w-3.5" />
                Discard
              </Button>
            )}
            <Button
              type="button"
              onClick={() => setIsConfirmSaveOpen(true)}
              disabled={updateSettings.isPending || !hasUnsavedChanges}
              className="gap-2 rounded-xl px-5 shadow-xs text-xs font-semibold"
            >
              {savedSuccess ? <Check className="h-4 w-4 text-emerald-400" /> : <Save className="h-4 w-4" />}
              {savedSuccess ? 'Saved!' : updateSettings.isPending ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        )}
      </div>

      {!canManage && (
        <div className="rounded-xl border border-border bg-muted/20 p-3.5 text-xs text-muted-foreground">
          You have view-only access. You can see current settings but cannot change them.
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {hasUnsavedChanges && (
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-700 dark:text-amber-300 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              You have unsaved changes. Click <strong>Save Changes</strong> to apply them.
            </span>
          </div>
          <button onClick={() => setIsConfirmSaveOpen(true)} className="text-xs font-bold underline hover:no-underline">
            Save Now
          </button>
        </div>
      )}

      {/* Sections */}
      {SETTING_SECTIONS.map((section) => {
        const rows = section.keys.filter((key) => definitions[key]);
        if (rows.length === 0) return null;
        const SectionIcon = section.icon;

        return (
          <div key={section.id} className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
            <div className="flex items-start gap-3 p-5 border-b border-border bg-muted/20">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <SectionIcon className="h-4.5 w-4.5" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-foreground">{section.title}</h2>
                <p className="text-xs text-muted-foreground mt-0.5">{section.blurb}</p>
              </div>
            </div>

            <div className="divide-y divide-border">
              {rows.map((key) => {
                const def = definitions[key];
                const meta = SETTING_METADATA[key];
                const currentVal = formValues[key];
                const isNull = def.nullable && currentVal === null;
                const title = meta?.title ?? key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
                const description = meta?.description ?? '';
                const isModified = JSON.stringify(formValues[key]) !== JSON.stringify(settings.data[key]);

                return (
                  <div key={key} className={`flex flex-col sm:flex-row sm:items-center gap-4 p-5 ${isModified ? 'bg-primary/5' : ''}`}>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
                        {isModified && (
                          <Badge variant="warning" className="text-[10px]">
                            Unsaved
                          </Badge>
                        )}
                      </div>
                      {description && <p className="text-xs text-muted-foreground leading-relaxed max-w-lg">{description}</p>}
                      <p className="text-[11px] text-muted-foreground/70 pt-0.5">Default: {describeDefault(def, meta?.unit)}</p>
                    </div>

                    {/* Input control by type */}
                    <div className="w-full sm:w-56 shrink-0 space-y-1.5">
                      {def.type === 'bool' ? (
                        <button
                          type="button"
                          onClick={() => canManage && handleInputChange(key, !Boolean(currentVal))}
                          disabled={!canManage}
                          className={`w-full flex items-center justify-between p-2.5 rounded-xl border transition-all text-xs font-semibold disabled:opacity-60 ${
                            Boolean(currentVal)
                              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                              : 'border-border bg-muted/20 text-muted-foreground hover:bg-muted/40'
                          }`}
                        >
                          <span>{Boolean(currentVal) ? 'Enabled' : 'Disabled'}</span>
                          <div className={`w-9 h-5 rounded-full p-0.5 transition-colors ${Boolean(currentVal) ? 'bg-emerald-500' : 'bg-muted-foreground/30'}`}>
                            <div
                              className={`w-4 h-4 rounded-full bg-white transition-transform ${Boolean(currentVal) ? 'translate-x-4' : 'translate-x-0'}`}
                            />
                          </div>
                        </button>
                      ) : def.type === 'enum' ? (
                        <select
                          value={String(currentVal ?? '')}
                          disabled={!canManage}
                          onChange={(e) => handleInputChange(key, e.target.value)}
                          className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-60 transition-all"
                        >
                          {def.options?.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt.replace(/_/g, ' ')}
                            </option>
                          ))}
                        </select>
                      ) : def.type === 'int' || def.type === 'numeric' ? (
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              disabled={!canManage || isNull}
                              value={isNull ? '' : Number(currentVal ?? 0)}
                              onChange={(e) => handleInputChange(key, e.target.value === '' ? 0 : Number(e.target.value))}
                              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50 transition-all"
                            />
                            {meta?.unit && !isNull && (
                              <span className="text-[11px] text-muted-foreground shrink-0">
                                {meta.unit === 'days' ? 'days' : meta.unit === 'retries' ? 'retries' : 'cents'}
                              </span>
                            )}
                          </div>
                          {meta?.unit === 'cents' && !isNull && (
                            <p className="text-[11px] text-muted-foreground font-mono">≈ {formatNaira(Number(currentVal ?? 0))}</p>
                          )}
                          {def.nullable && (
                            <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground cursor-pointer pt-0.5">
                              <input
                                type="checkbox"
                                checked={isNull}
                                disabled={!canManage}
                                onChange={(e) => handleInputChange(key, e.target.checked ? null : def.default ?? 0)}
                                className="rounded border"
                              />
                              No limit (unset)
                            </label>
                          )}
                        </div>
                      ) : (
                        <input
                          type="text"
                          disabled={!canManage}
                          value={String(currentVal ?? '')}
                          onChange={(e) => handleInputChange(key, e.target.value)}
                          className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50 transition-all"
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* Bottom Save Bar */}
      {canManage && (
        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-muted-foreground">{hasUnsavedChanges ? 'Unsaved changes pending' : 'All settings up to date'}</span>

          <Button
            type="button"
            size="lg"
            onClick={() => setIsConfirmSaveOpen(true)}
            disabled={updateSettings.isPending || !hasUnsavedChanges}
            className="gap-2 rounded-xl px-6 font-semibold"
          >
            {savedSuccess ? <Check className="h-4 w-4 text-emerald-400" /> : <Save className="h-4 w-4" />}
            {savedSuccess ? 'Saved' : 'Save Changes'}
          </Button>
        </div>
      )}

      {/* Confirmation Modal */}
      <ConfirmModal
        isOpen={isConfirmSaveOpen}
        onClose={() => setIsConfirmSaveOpen(false)}
        onConfirm={handleExecuteSave}
        title="Save Platform Settings"
        description="These changes apply platform-wide and take effect immediately. Continue?"
        variant="warning"
        confirmText="Confirm & Save"
      />
    </div>
  );
}
