import { useState } from 'react';
import { Link2, Check, KeyRound, Eye, EyeOff, AlertCircle, Info, Plug } from 'lucide-react';
import {
  useIntegrationConnection,
  useTestIntegrationConnection,
  useUpdateIntegrationConnection,
} from '@/hooks/api/useIntegration';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/apiClient';
import { formatDateTime } from '@/lib/formatters';

const SECRET_FIELDS = [
  { key: 'api_key', label: 'TaskFarm API Key', placeholder: 'Issued via TaskFarmAdmin → Issue Key' },
  { key: 'webhook_secret', label: 'Webhook Secret', placeholder: 'Issued via TaskFarmAdmin → Rotate Secret' },
];

export function IntegrationConnectionPage() {
  const { data: connection, isLoading, error } = useIntegrationConnection();
  const updateConnection = useUpdateIntegrationConnection();
  const testConnection = useTestIntegrationConnection();
  const canManage = useAdminPermission('settings.manage');

  const [baseUrlDraft, setBaseUrlDraft] = useState<string | null>(null);
  const [secretDrafts, setSecretDrafts] = useState<Record<string, string>>({});
  const [showSecret, setShowSecret] = useState<Record<string, boolean>>({});
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  // Set when the server's pre-save connection test (422) rejected the save, so
  // "Save anyway" can be offered; unrelated failures don't get that option.
  const [testRejected, setTestRejected] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  const baseUrlValue = baseUrlDraft ?? connection?.base_url ?? '';

  const setDraftField = (field: string, value: string) => {
    setSecretDrafts((prev) => ({ ...prev, [field]: value }));
  };

  const toggleShowSecret = (field: string) => {
    setShowSecret((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const hasBaseUrlChange = baseUrlDraft !== null && baseUrlDraft.trim() !== (connection?.base_url ?? '');
  const hasSecretDraftValue = Object.values(secretDrafts).some((v) => v.trim() !== '');
  const hasChanges = hasBaseUrlChange || hasSecretDraftValue;

  const handleSave = async (skipConnectionTest = false) => {
    if (!hasChanges) return;
    setErrorMsg('');
    setTestRejected(false);
    setTestResult(null);

    const secrets = Object.fromEntries(Object.entries(secretDrafts).filter(([, v]) => v.trim() !== ''));

    try {
      await updateConnection.mutateAsync({
        ...(hasBaseUrlChange ? { base_url: baseUrlDraft!.trim() } : {}),
        ...(Object.keys(secrets).length > 0 ? { secrets } : {}),
        ...(skipConnectionTest ? { skip_connection_test: true } : {}),
      });
      setBaseUrlDraft(null);
      setSecretDrafts({});
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Failed to save integration connection.');
      setTestRejected(err instanceof ApiError && err.status === 422 && Boolean(err.errors?.base_url));
    }
  };

  // Tests the values currently typed in; fields left untouched fall back to
  // the stored ones server-side.
  const handleTest = async () => {
    setTestResult(null);
    const apiKey = secretDrafts.api_key?.trim();

    const result = await testConnection.mutateAsync({
      ...(baseUrlDraft !== null && baseUrlDraft.trim() !== '' ? { base_url: baseUrlDraft.trim() } : {}),
      ...(apiKey ? { api_key: apiKey } : {}),
    });
    setTestResult(
      result.ok
        ? { ok: true, message: 'TaskFarm is reachable and the API key has every ability LeadsPadi needs.' }
        : { ok: false, message: result.error ?? 'The connection test failed.' },
    );
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <Link2 className="h-6 w-6" />
            </div>
            TaskFarm Integration
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Connect this LeadsPadi instance to a partner's TaskFarm instance for campaign fulfillment.
          </p>
        </div>

        {connection && (
          <Badge variant={connection.is_connected ? 'success' : 'outline'} className="text-xs px-3 py-1">
            {connection.is_connected ? 'Connected' : 'Not Connected'}
          </Badge>
        )}
      </div>

      {isLoading ? (
        <div className="rounded-2xl border border-border bg-card p-8 space-y-4 text-center">
          <div className="animate-pulse flex flex-col items-center justify-center space-y-3">
            <div className="h-10 w-10 bg-muted rounded-full" />
            <div className="h-4 w-48 bg-muted rounded" />
            <div className="h-3 w-64 bg-muted/60 rounded" />
          </div>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-6 text-center space-y-2">
          <AlertCircle className="h-6 w-6 text-rose-500 mx-auto" />
          <h3 className="text-sm font-semibold text-foreground">Failed to load integration connection settings</h3>
          <p className="text-xs text-muted-foreground">{error instanceof ApiError ? error.message : 'An error occurred.'}</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Explanatory blurb */}
          <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 flex items-start gap-3">
            <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <p className="text-xs text-muted-foreground">
              These three values come from the partner's <span className="font-semibold text-foreground">TaskFarm instance</span> —
              open TaskFarmAdmin's Integrations page and run <span className="font-semibold text-foreground">Add Source</span> to get
              a base URL, <span className="font-semibold text-foreground">Issue Key</span> to get an API key, and{' '}
              <span className="font-semibold text-foreground">Rotate Secret</span> to get a webhook secret. Paste them below —
              no more hand-editing <code className="px-1 py-0.5 rounded bg-muted font-mono">.env</code> on the server.
            </p>
          </div>

          {/* Main Connection Settings Card */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-foreground">Connection Settings</h2>
                <p className="text-xs text-muted-foreground">
                  {connection?.updated_at ? `Last updated ${formatDateTime(connection.updated_at)}` : 'Not yet configured'}
                </p>
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span className="flex-1">{errorMsg}</span>
                {testRejected && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={updateConnection.isPending}
                    onClick={() => handleSave(true)}
                    className="shrink-0 rounded-lg text-[11px]"
                  >
                    Save anyway
                  </Button>
                )}
              </div>
            )}

            {testResult && (
              <div
                className={`rounded-xl border p-3.5 text-xs flex items-center gap-2 ${
                  testResult.ok
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                }`}
              >
                {testResult.ok ? <Check className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
                <span>{testResult.message}</span>
              </div>
            )}

            {/* Base URL */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-foreground">TaskFarm Base URL</label>
              <input
                type="text"
                disabled={!canManage}
                value={baseUrlValue}
                onChange={(e) => setBaseUrlDraft(e.target.value)}
                placeholder="https://server.taskfarm.example.com/api/v1/integration"
                className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50 transition-all"
              />
              <p className="text-[11px] text-muted-foreground">
                The TaskFarm <span className="font-semibold text-foreground">API</span> address (not its website), ending in{' '}
                <code className="px-1 py-0.5 rounded bg-muted font-mono">/api/v1/integration</code>. It's tested when you save.
              </p>
            </div>

            {/* Credentials Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
                  <KeyRound className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-foreground">Credentials</h3>
                  <p className="text-[11px] text-muted-foreground">
                    Secrets are encrypted at rest. Leave blank to keep current values.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {SECRET_FIELDS.map((field) => {
                  const isConfigured = connection?.secrets_configured.includes(field.key) ?? false;
                  const isShowing = showSecret[field.key] ?? false;

                  return (
                    <div key={field.key} className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-semibold text-foreground">{field.label}</label>
                        {isConfigured && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                            <Check className="h-3 w-3" /> Configured
                          </span>
                        )}
                      </div>

                      <div className="relative">
                        <input
                          type={isShowing ? 'text' : 'password'}
                          disabled={!canManage}
                          value={secretDrafts[field.key] ?? ''}
                          onChange={(e) => setDraftField(field.key, e.target.value)}
                          placeholder={isConfigured ? '••••••••••••••••' : field.placeholder}
                          className="w-full rounded-xl border border-input bg-background pl-3 pr-9 py-2.5 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50 transition-all"
                        />
                        <button
                          type="button"
                          onClick={() => toggleShowSecret(field.key)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-1"
                        >
                          {isShowing ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {canManage && (
                <div className="flex items-center justify-end gap-3 pt-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={testConnection.isPending || updateConnection.isPending}
                    onClick={handleTest}
                    className="gap-2 rounded-xl px-4 text-xs font-semibold"
                  >
                    <Plug className="h-4 w-4" />
                    {testConnection.isPending ? 'Testing...' : 'Test Connection'}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={!hasChanges || updateConnection.isPending}
                    onClick={() => handleSave()}
                    className="gap-2 rounded-xl px-5 text-xs font-semibold"
                  >
                    {savedSuccess ? <Check className="h-4 w-4 text-emerald-400" /> : null}
                    {savedSuccess ? 'Connection Saved' : updateConnection.isPending ? 'Saving...' : 'Save Connection'}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
