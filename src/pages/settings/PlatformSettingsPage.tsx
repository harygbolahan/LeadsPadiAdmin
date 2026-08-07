import React, { useState } from 'react';
import { Settings, Save, Check } from 'lucide-react';
import { useAdminStore } from '@/stores/useAdminStore';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';

export function PlatformSettingsPage() {
  const platformSettings = useAdminStore((s) => s.platformSettings);
  const updatePlatformSettings = useAdminStore((s) => s.updatePlatformSettings);
  const canManage = useAdminPermission('settings.manage');

  // Form values state map
  const [formValues, setFormValues] = useState<Record<string, any>>(() => {
    const initial: Record<string, any> = {};
    platformSettings.forEach((item) => {
      initial[item.key] = item.value;
    });
    return initial;
  });

  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleInputChange = (key: string, val: any) => {
    setFormValues((prev) => ({ ...prev, [key]: val }));
  };

  const handleBatchSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updatePlatformSettings(formValues);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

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
            Dynamic registry definitions rendered from backend schema map. Batch-saved via single PATCH.
          </p>
        </div>

        {canManage && (
          <Button onClick={handleBatchSaveSubmit} className="gap-2">
            {savedSuccess ? <Check className="h-4 w-4 text-emerald-400" /> : <Save className="h-4 w-4" />}
            {savedSuccess ? 'Batch Saved!' : 'Batch Save Changed Settings'}
          </Button>
        )}
      </div>

      {/* Dynamic Registry Form */}
      <form onSubmit={handleBatchSaveSubmit} className="space-y-4">
        {platformSettings.map((item) => {
          const currentVal = formValues[item.key] ?? item.value;

          return (
            <div key={item.key} className="rounded-2xl border bg-card p-6 shadow-xs space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-foreground">{item.key}</span>
                    <Badge variant="outline" className="font-mono text-[10px]">
                      type: {item.type}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{item.description}</p>
                </div>

                {/* Input control rendered dynamically by type */}
                <div className="w-full sm:w-72 pt-2 sm:pt-0">
                  {item.type === 'boolean' ? (
                    <div className="flex items-center gap-3 p-2 rounded-lg border bg-muted/20">
                      <input
                        type="checkbox"
                        id={`setting_${item.key}`}
                        checked={Boolean(currentVal)}
                        onChange={(e) => handleInputChange(item.key, e.target.checked)}
                        className="h-4 w-4 rounded border"
                      />
                      <label htmlFor={`setting_${item.key}`} className="text-xs font-semibold text-foreground">
                        {currentVal ? 'Enabled (True)' : 'Disabled (False)'}
                      </label>
                    </div>
                  ) : item.type === 'integer' ? (
                    <input
                      type="number"
                      value={currentVal}
                      onChange={(e) => handleInputChange(item.key, Number(e.target.value))}
                      className="w-full rounded-lg border bg-background px-3 py-2 text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  ) : item.type === 'json' ? (
                    <textarea
                      rows={3}
                      value={typeof currentVal === 'object' ? JSON.stringify(currentVal, null, 2) : currentVal}
                      onChange={(e) => handleInputChange(item.key, e.target.value)}
                      className="w-full rounded-lg border bg-background p-2 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  ) : (
                    <input
                      type="text"
                      value={currentVal}
                      onChange={(e) => handleInputChange(item.key, e.target.value)}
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
            <Button type="submit" size="lg" className="gap-2">
              {savedSuccess ? <Check className="h-4 w-4 text-emerald-400" /> : <Save className="h-4 w-4" />}
              {savedSuccess ? 'Settings Successfully Saved' : 'Batch Save Platform Registry'}
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}
