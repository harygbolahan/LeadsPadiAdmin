import { useState } from 'react';
import { MessageCircle, Check, KeyRound, Eye, EyeOff, AlertCircle, Info } from 'lucide-react';
import {
  useSupportChatCredentials,
  useUpdateSupportChatCredentials,
} from '@/hooks/api/useSupportChatCredentials';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/apiClient';
import { formatDateTime } from '@/lib/formatters';

const PLAIN_FIELDS = [
  { key: 'pusher_app_id', label: 'App ID', placeholder: 'e.g. 1234567' },
  { key: 'pusher_app_key', label: 'App Key', placeholder: 'e.g. a1b2c3d4e5f6' },
  { key: 'pusher_app_cluster', label: 'Cluster', placeholder: 'e.g. eu, mt1, ap1' },
] as const;

const SECRET_FIELDS = [
  { key: 'pusher_app_secret', label: 'App Secret', group: 'pusher', configuredKey: 'pusher_app_secret_configured', placeholder: 'From your Pusher app’s dashboard' },
  { key: 'groq_api_key', label: 'Groq API Key', group: 'bot', configuredKey: 'groq_api_key_configured', placeholder: 'gsk_...' },
  { key: 'gemini_api_key', label: 'Gemini API Key', group: 'bot', configuredKey: 'gemini_api_key_configured', placeholder: 'AIza...' },
] as const;

export function SupportChatCredentialsPage() {
  const { data: credentials, isLoading, error } = useSupportChatCredentials();
  const updateCredentials = useUpdateSupportChatCredentials();
  const canManage = useAdminPermission('settings.manage');

  const [plainDrafts, setPlainDrafts] = useState<Record<string, string>>({});
  const [secretDrafts, setSecretDrafts] = useState<Record<string, string>>({});
  const [showSecret, setShowSecret] = useState<Record<string, boolean>>({});
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const plainValue = (key: (typeof PLAIN_FIELDS)[number]['key']) =>
    plainDrafts[key] ?? credentials?.[key] ?? '';

  const setPlainDraft = (field: string, value: string) => setPlainDrafts((prev) => ({ ...prev, [field]: value }));
  const setSecretDraft = (field: string, value: string) => setSecretDrafts((prev) => ({ ...prev, [field]: value }));
  const toggleShowSecret = (field: string) => setShowSecret((prev) => ({ ...prev, [field]: !prev[field] }));

  const hasPlainChanges = PLAIN_FIELDS.some(
    (f) => plainDrafts[f.key] !== undefined && plainDrafts[f.key].trim() !== (credentials?.[f.key] ?? ''),
  );
  const hasSecretDraftValue = Object.values(secretDrafts).some((v) => v.trim() !== '');
  const hasChanges = hasPlainChanges || hasSecretDraftValue;

  const pusherFullyConfigured =
    !!credentials?.pusher_app_id && !!credentials?.pusher_app_key && !!credentials?.pusher_app_cluster && credentials?.pusher_app_secret_configured;

  const handleSave = async () => {
    if (!hasChanges) return;
    setErrorMsg('');

    const secrets: Record<string, string> = {};
    for (const f of PLAIN_FIELDS) {
      if (plainDrafts[f.key] !== undefined && plainDrafts[f.key].trim() !== (credentials?.[f.key] ?? '')) {
        secrets[f.key] = plainDrafts[f.key].trim();
      }
    }
    for (const [key, value] of Object.entries(secretDrafts)) {
      if (value.trim() !== '') secrets[key] = value.trim();
    }

    try {
      await updateCredentials.mutateAsync({ secrets });
      setPlainDrafts({});
      setSecretDrafts({});
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Failed to save support chat credentials.');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <MessageCircle className="h-6 w-6" />
            </div>
            Support Chat Credentials
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Pusher (real-time delivery) and the AI first-responder bot's LLM keys, editable here instead of a server{' '}
            <code className="px-1 py-0.5 rounded bg-muted font-mono text-xs">.env</code> file.
          </p>
        </div>

        {credentials && (
          <Badge variant={pusherFullyConfigured ? 'success' : 'outline'} className="text-xs px-3 py-1">
            {pusherFullyConfigured ? 'Live Chat Active' : 'Polling Fallback Only'}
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
          <h3 className="text-sm font-semibold text-foreground">Failed to load support chat credentials</h3>
          <p className="text-xs text-muted-foreground">{error instanceof ApiError ? error.message : 'An error occurred.'}</p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 flex items-start gap-3">
            <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <p className="text-xs text-muted-foreground">
              Without Pusher credentials, support chat still works — it just falls back to polling every ~20-45s
              instead of pushing messages instantly. Without a Groq or Gemini key, every new ticket silently
              escalates straight to a human agent instead of getting a bot reply first.
            </p>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Pusher */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h2 className="text-lg font-bold text-foreground">Pusher (live delivery)</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {credentials?.updated_at ? `Last updated ${formatDateTime(credentials.updated_at)}` : 'Not yet configured'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {PLAIN_FIELDS.map((field) => (
                <div key={field.key} className="space-y-1.5">
                  <label className="block text-xs font-semibold text-foreground">{field.label}</label>
                  <input
                    type="text"
                    disabled={!canManage}
                    value={plainValue(field.key)}
                    onChange={(e) => setPlainDraft(field.key, e.target.value)}
                    placeholder={field.placeholder}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50 transition-all"
                  />
                </div>
              ))}

              {(() => {
                const field = SECRET_FIELDS.find((f) => f.group === 'pusher')!;
                const isConfigured = credentials?.[field.configuredKey] ?? false;
                const isShowing = showSecret[field.key] ?? false;
                return (
                  <div className="space-y-1.5">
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
                        onChange={(e) => setSecretDraft(field.key, e.target.value)}
                        placeholder={isConfigured ? '••••••••••••' : field.placeholder}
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
              })()}
            </div>
          </div>

          {/* Support Bot */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-5">
            <div className="flex items-center gap-2 border-b border-border pb-4">
              <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
                <KeyRound className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-foreground">Support Bot (Groq primary, Gemini fallback)</h3>
                <p className="text-[11px] text-muted-foreground">Encrypted at rest. Leave blank to keep the current value.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {SECRET_FIELDS.filter((f) => f.group === 'bot').map((field) => {
                const isConfigured = credentials?.[field.configuredKey] ?? false;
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
                        onChange={(e) => setSecretDraft(field.key, e.target.value)}
                        placeholder={isConfigured ? '••••••••••••' : field.placeholder}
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
                  disabled={!hasChanges || updateCredentials.isPending}
                  onClick={handleSave}
                  className="gap-2 rounded-xl px-5 text-xs font-semibold"
                >
                  {savedSuccess ? <Check className="h-4 w-4 text-emerald-400" /> : null}
                  {savedSuccess ? 'Credentials Saved' : updateCredentials.isPending ? 'Saving...' : 'Save Credentials'}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
