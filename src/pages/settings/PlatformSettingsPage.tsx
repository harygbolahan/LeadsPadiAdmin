import { useState } from 'react';
import { Settings, Save, Check, Search } from 'lucide-react';
import { usePlatformSettings, useUpdatePlatformSettings } from '@/hooks/api/useSettings';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { ApiError } from '@/lib/apiClient';

const SETTING_METADATA: Record<string, { title: string; description: string }> = {
  require_asset_review: {
    title: 'Require Asset Review Before Publishing',
    description: 'Mandate manual admin review and approval for uploaded campaign media and creative assets.',
  },
  withdrawals_enabled: {
    title: 'Enable Payouts & Withdrawals',
    description: 'Allow users and publishers to request wallet balance payouts and withdrawals.',
  },
  subscriptions_enabled: {
    title: 'Enable Subscription Plans',
    description: 'Activate subscription billing tiers and automated recurring access.',
  },
  correction_grace_period_days: {
    title: 'Correction Grace Period (Days)',
    description: 'Number of days users have to fix rejected submissions before automatic cancellation.',
  },
  data_retention_days: {
    title: 'Data Retention Period (Days)',
    description: 'Duration in days to retain historical logs, analytics, and archived campaign records.',
  },
  sanctum_token_expiration_minutes: {
    title: 'Admin Session Expiration (Minutes)',
    description: 'Duration of inactivity in minutes before administrator authentication tokens expire.',
  },
  idempotency_key_ttl_minutes: {
    title: 'Idempotency Key Lifetime (Minutes)',
    description: 'Lifespan of API transaction idempotency keys to prevent duplicate actions.',
  },
  require_email_verification: {
    title: 'Email Verification Enforcement',
    description: 'Security policy requiring users to verify their email address before accessing features.',
  },
};

export function PlatformSettingsPage() {
  const { data: settings } = usePlatformSettings();
  const updateSettings = useUpdatePlatformSettings();
  const canManage = useAdminPermission('settings.manage');

  const [formValues, setFormValues] = useState<Record<string, unknown>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isConfirmSaveOpen, setIsConfirmSaveOpen] = useState(false);

  // Seed the editable form from the fetched registry once
  const [settingsSynced, setSettingsSynced] = useState(false);
  if (settings && !settingsSynced) {
    setSettingsSynced(true);
    setFormValues(settings.data);
  }

  const handleInputChange = (key: string, val: unknown) => {
    setFormValues((prev) => ({ ...prev, [key]: val }));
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

  if (!settings) {
    return <div className="text-center py-16 text-sm text-muted-foreground">Loading platform settings...</div>;
  }

  const entries = Object.entries(settings.definitions).filter(([key]) => {
    if (!searchQuery.trim()) return true;
    const meta = SETTING_METADATA[key];
    const q = searchQuery.toLowerCase();
    return (
      key.toLowerCase().includes(q) ||
      (meta && (meta.title.toLowerCase().includes(q) || meta.description.toLowerCase().includes(q)))
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Settings className="h-6 w-6 text-primary" />
            Platform Settings & System Controls
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage global application settings, operational feature flags, and system security thresholds.
          </p>
        </div>

        {canManage && (
          <Button
            type="button"
            onClick={() => setIsConfirmSaveOpen(true)}
            disabled={updateSettings.isPending}
            className="gap-2 shrink-0"
          >
            {savedSuccess ? <Check className="h-4 w-4 text-emerald-400" /> : <Save className="h-4 w-4" />}
            {savedSuccess ? 'Settings Saved!' : updateSettings.isPending ? 'Saving...' : 'Save System Settings'}
          </Button>
        )}
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-xs font-semibold text-rose-600">
          {errorMsg}
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="max-w-md relative">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Filter settings by title or keyword..."
          className="w-full rounded-xl border bg-card pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      {/* Dynamic Registry Form */}
      <div className="space-y-4">
        {entries.length === 0 ? (
          <div className="text-center py-12 border rounded-2xl text-xs text-muted-foreground">
            No settings match your search term "{searchQuery}".
          </div>
        ) : (
          entries.map(([key, def]) => {
            const meta = SETTING_METADATA[key];
            const currentVal = formValues[key];
            const isNull = def.nullable && currentVal === null;
            const title = meta?.title ?? key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
            const description = meta?.description ?? `Registry default: ${String(def.default)}`;

            return (
              <div key={key} className="rounded-2xl border bg-card p-6 shadow-xs transition-colors hover:border-primary/30">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1 max-w-xl">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-foreground">{title}</h3>
                      <Badge variant="outline" className="font-mono text-[10px] text-muted-foreground">
                        {def.type}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">{description}</p>
                    <span className="text-[10px] text-muted-foreground/70 font-mono block">
                      Key: {key} • Default: {String(def.default ?? 'none')}
                    </span>
                  </div>

                  {/* Input control rendered dynamically by type */}
                  <div className="w-full sm:w-72 shrink-0 space-y-1.5">
                    {def.type === 'bool' ? (
                      <button
                        type="button"
                        onClick={() => canManage && handleInputChange(key, !Boolean(currentVal))}
                        disabled={!canManage}
                        className={`w-full flex items-center justify-between p-3 rounded-xl border transition-all text-xs font-semibold ${
                          Boolean(currentVal)
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                            : 'border-border bg-muted/20 text-muted-foreground'
                        }`}
                      >
                        <span>{Boolean(currentVal) ? 'Status: Active / Enabled' : 'Status: Disabled'}</span>
                        <div
                          className={`w-9 h-5 rounded-full p-0.5 transition-colors ${
                            Boolean(currentVal) ? 'bg-emerald-500' : 'bg-muted-foreground/30'
                          }`}
                        >
                          <div
                            className={`w-4 h-4 rounded-full bg-white transition-transform ${
                              Boolean(currentVal) ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </div>
                      </button>
                    ) : def.type === 'enum' ? (
                      <select
                        value={String(currentVal ?? '')}
                        disabled={!canManage}
                        onChange={(e) => handleInputChange(key, e.target.value)}
                        className="w-full rounded-xl border bg-background px-3 py-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary"
                      >
                        {def.options?.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : def.type === 'int' || def.type === 'numeric' ? (
                      <div className="space-y-1.5">
                        <input
                          type="number"
                          disabled={!canManage || isNull}
                          value={isNull ? '' : Number(currentVal ?? 0)}
                          onChange={(e) => handleInputChange(key, e.target.value === '' ? 0 : Number(e.target.value))}
                          className="w-full rounded-xl border bg-background px-3 py-2 text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
                        />
                        {def.nullable && (
                          <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isNull}
                              disabled={!canManage}
                              onChange={(e) => handleInputChange(key, e.target.checked ? null : (def.default ?? 0))}
                              className="rounded border"
                            />
                            Set to null (Unset value)
                          </label>
                        )}
                      </div>
                    ) : (
                      <input
                        type="text"
                        disabled={!canManage}
                        value={String(currentVal ?? '')}
                        onChange={(e) => handleInputChange(key, e.target.value)}
                        className="w-full rounded-xl border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {canManage && (
        <div className="flex justify-end pt-4 border-t">
          <Button
            type="button"
            size="lg"
            onClick={() => setIsConfirmSaveOpen(true)}
            disabled={updateSettings.isPending}
            className="gap-2"
          >
            {savedSuccess ? <Check className="h-4 w-4 text-emerald-400" /> : <Save className="h-4 w-4" />}
            {savedSuccess ? 'Settings Successfully Saved' : 'Save System Settings'}
          </Button>
        </div>
      )}

      {/* Confirmation Modal */}
      <ConfirmModal
        isOpen={isConfirmSaveOpen}
        onClose={() => setIsConfirmSaveOpen(false)}
        onConfirm={handleExecuteSave}
        title="Save System Settings"
        description="Are you sure you want to save these configuration changes across the platform? All updated operational settings and feature thresholds will take effect immediately."
        variant="warning"
        confirmText="Confirm & Save Settings"
      />
    </div>
  );
}
