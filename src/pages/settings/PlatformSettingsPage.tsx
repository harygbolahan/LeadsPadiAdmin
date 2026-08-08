import React, { useState } from 'react';
import { Settings, Save, Check } from 'lucide-react';
import { usePlatformSettings, useUpdatePlatformSettings } from '@/hooks/api/useSettings';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/apiClient';

export function PlatformSettingsPage() {
  const { data: settings } = usePlatformSettings();
  const updateSettings = useUpdatePlatformSettings();
  const canManage = useAdminPermission('settings.manage');

  const [formValues, setFormValues] = useState<Record<string, unknown>>({});
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Seed the editable form from the fetched registry once, on the render that first
  // sees it — React's recommended "adjust state during render" pattern, avoids an effect.
  const [settingsSynced, setSettingsSynced] = useState(false);
  if (settings && !settingsSynced) {
    setSettingsSynced(true);
    setFormValues(settings.data);
  }

  const handleInputChange = (key: string, val: unknown) => {
    setFormValues((prev) => ({ ...prev, [key]: val }));
  };

  const handleBatchSaveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      await updateSettings.mutateAsync(formValues);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2500);
    } catch (err) {
      // UNKNOWN_SETTING_KEY / INVALID_SETTING_VALUE_TYPE only report the first offending key per request.
      setErrorMsg(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  if (!settings) {
    return <div className="text-center py-16 text-sm text-muted-foreground">Loading settings registry...</div>;
  }

  const entries = Object.entries(settings.definitions);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Settings className="h-6 w-6 text-primary" />
            Dynamic Platform Registry Settings
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Rendered directly from the backend's registry definitions. Batch-saved via a single PATCH — the whole
            batch is validated before anything is written.
          </p>
        </div>

        {canManage && (
          <Button onClick={handleBatchSaveSubmit} disabled={updateSettings.isPending} className="gap-2">
            {savedSuccess ? <Check className="h-4 w-4 text-emerald-400" /> : <Save className="h-4 w-4" />}
            {savedSuccess ? 'Batch Saved!' : updateSettings.isPending ? 'Saving...' : 'Batch Save Changed Settings'}
          </Button>
        )}
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-600">{errorMsg}</div>
      )}

      {/* Dynamic Registry Form */}
      <form onSubmit={handleBatchSaveSubmit} className="space-y-4">
        {entries.map(([key, def]) => {
          const currentVal = formValues[key];
          const isNull = def.nullable && currentVal === null;

          return (
            <div key={key} className="rounded-2xl border bg-card p-6 shadow-xs space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-foreground">{key}</span>
                    <Badge variant="outline" className="font-mono text-[10px]">
                      type: {def.type}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">Registry default: {String(def.default)}</p>
                </div>

                {/* Input control rendered dynamically by type */}
                <div className="w-full sm:w-72 pt-2 sm:pt-0 space-y-1.5">
                  {def.type === 'bool' ? (
                    <div className="flex items-center gap-3 p-2 rounded-lg border bg-muted/20">
                      <input
                        type="checkbox"
                        id={`setting_${key}`}
                        checked={Boolean(currentVal)}
                        onChange={(e) => handleInputChange(key, e.target.checked)}
                        className="h-4 w-4 rounded border"
                      />
                      <label htmlFor={`setting_${key}`} className="text-xs font-semibold text-foreground">
                        {currentVal ? 'Enabled (True)' : 'Disabled (False)'}
                      </label>
                    </div>
                  ) : def.type === 'enum' ? (
                    <select
                      value={String(currentVal ?? '')}
                      onChange={(e) => handleInputChange(key, e.target.value)}
                      className="w-full rounded-lg border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      {def.options?.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : def.type === 'int' || def.type === 'numeric' ? (
                    <>
                      <input
                        type="number"
                        disabled={isNull}
                        value={isNull ? '' : Number(currentVal ?? 0)}
                        onChange={(e) => handleInputChange(key, e.target.value === '' ? 0 : Number(e.target.value))}
                        className="w-full rounded-lg border bg-background px-3 py-2 text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
                      />
                      {def.nullable && (
                        <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                          <input
                            type="checkbox"
                            checked={isNull}
                            onChange={(e) => handleInputChange(key, e.target.checked ? null : (def.default ?? 0))}
                            className="rounded border"
                          />
                          Set to null (unset)
                        </label>
                      )}
                    </>
                  ) : (
                    <input
                      type="text"
                      value={String(currentVal ?? '')}
                      onChange={(e) => handleInputChange(key, e.target.value)}
                      className="w-full rounded-lg border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {canManage && (
          <div className="flex justify-end pt-2">
            <Button type="submit" size="lg" disabled={updateSettings.isPending} className="gap-2">
              {savedSuccess ? <Check className="h-4 w-4 text-emerald-400" /> : <Save className="h-4 w-4" />}
              {savedSuccess ? 'Settings Successfully Saved' : 'Batch Save Platform Registry'}
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}
