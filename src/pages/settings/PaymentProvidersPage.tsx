import { useState } from 'react';
import { CreditCard, Check, KeyRound, Landmark } from 'lucide-react';
import { usePaymentProviders, useUpdatePaymentProvider } from '@/hooks/api/useWallets';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/apiClient';

// Which credential fields each provider's gateway adapter actually reads —
// see config/services.php on the backend for the matching env-var fallbacks.
const SECRET_FIELDS: Record<string, { key: string; label: string; placeholder: string }[]> = {
  pocketfi: [
    { key: 'public_key', label: 'Public Key', placeholder: 'Bearer token for account creation' },
    { key: 'secret_key', label: 'Secret Key', placeholder: 'Webhook signing key only' },
    { key: 'business_id', label: 'Business ID', placeholder: 'Your PocketFi business ID' },
  ],
  stripe: [
    { key: 'key', label: 'Publishable Key', placeholder: 'pk_live_...' },
    { key: 'secret', label: 'Secret Key', placeholder: 'sk_live_...' },
    { key: 'webhook_secret', label: 'Webhook Secret', placeholder: 'whsec_...' },
  ],
  paystack: [
    { key: 'secret_key', label: 'Secret Key', placeholder: 'sk_live_...' },
    { key: 'webhook_secret', label: 'Webhook Secret', placeholder: 'Optional — defaults to secret key' },
  ],
  flutterwave: [
    { key: 'secret_key', label: 'Secret Key', placeholder: 'FLWSECK-...' },
    { key: 'webhook_secret', label: 'Webhook Secret (hash)', placeholder: 'Configured in Flutterwave dashboard' },
  ],
};

export function PaymentProvidersPage() {
  const { data: providers = [] } = usePaymentProviders();
  const updateProvider = useUpdatePaymentProvider();
  const canManage = useAdminPermission('settings.manage');

  // Pending (unsaved) secret input values, keyed by provider code then field key.
  const [secretDrafts, setSecretDrafts] = useState<Record<string, Record<string, string>>>({});
  const [savedCode, setSavedCode] = useState<string | null>(null);
  const [errorByCode, setErrorByCode] = useState<Record<string, string>>({});

  const setDraft = (code: string, field: string, value: string) => {
    setSecretDrafts((prev) => ({ ...prev, [code]: { ...prev[code], [field]: value } }));
  };

  const handleToggleEnabled = async (code: string, isEnabled: boolean) => {
    try {
      await updateProvider.mutateAsync({ code, is_enabled: !isEnabled });
    } catch (err) {
      setErrorByCode((prev) => ({ ...prev, [code]: err instanceof ApiError ? err.message : 'Something went wrong.' }));
    }
  };

  const handleToggleBank = async (code: string, bankCode: string, enabledBanks: string[]) => {
    const next = enabledBanks.includes(bankCode)
      ? enabledBanks.filter((b) => b !== bankCode)
      : [...enabledBanks, bankCode];

    try {
      await updateProvider.mutateAsync({ code, config: { enabled_banks: next } });
    } catch (err) {
      setErrorByCode((prev) => ({ ...prev, [code]: err instanceof ApiError ? err.message : 'Something went wrong.' }));
    }
  };

  const handleSaveCredentials = async (code: string) => {
    setErrorByCode((prev) => ({ ...prev, [code]: '' }));
    // Only send fields the admin actually typed into — an untouched field is
    // left alone server-side, so a blank draft never accidentally wipes a
    // credential that was already configured.
    const draft = secretDrafts[code] ?? {};
    const secrets = Object.fromEntries(Object.entries(draft).filter(([, v]) => v.trim() !== ''));

    if (Object.keys(secrets).length === 0) return;

    try {
      await updateProvider.mutateAsync({ code, secrets });
      setSecretDrafts((prev) => ({ ...prev, [code]: {} }));
      setSavedCode(code);
      setTimeout(() => setSavedCode(null), 2000);
    } catch (err) {
      setErrorByCode((prev) => ({ ...prev, [code]: err instanceof ApiError ? err.message : 'Something went wrong.' }));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <CreditCard className="h-6 w-6 text-primary" />
          Payment Providers
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Enable funding methods and manage their API credentials. Credentials are encrypted at rest and never
          shown back once saved — only whether a value is currently configured.
        </p>
      </div>

      <div className="space-y-4">
        {providers.map((provider) => {
          const fields = SECRET_FIELDS[provider.code] ?? [];
          const draft = secretDrafts[provider.code] ?? {};
          const hasDraftValue = Object.values(draft).some((v) => v.trim() !== '');

          return (
            <div key={provider.code} className="rounded-2xl border bg-card p-6 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-foreground">{provider.display_name}</h3>
                    <Badge variant="outline" className="font-mono text-[10px] text-muted-foreground">
                      {provider.code}
                    </Badge>
                    <Badge variant={provider.is_enabled ? 'success' : 'outline'}>
                      {provider.is_enabled ? 'Enabled' : 'Disabled'}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Currencies: {provider.supported_currencies.join(', ') || 'none'}
                  </p>
                </div>

                {canManage && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={updateProvider.isPending}
                    onClick={() => handleToggleEnabled(provider.code, provider.is_enabled)}
                    className="h-7 text-xs shrink-0"
                  >
                    {provider.is_enabled ? 'Disable' : 'Enable'}
                  </Button>
                )}
              </div>

              {errorByCode[provider.code] && (
                <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-600">
                  {errorByCode[provider.code]}
                </div>
              )}

              {fields.length > 0 && (
                <div className="border-t pt-4 space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                    <KeyRound className="h-3.5 w-3.5 text-muted-foreground" />
                    Credentials
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {fields.map((field) => {
                      const isConfigured = provider.secrets_configured.includes(field.key);
                      return (
                        <div key={field.key}>
                          <label className="block text-[11px] font-semibold text-foreground mb-1">
                            {field.label}{' '}
                            {isConfigured && (
                              <span className="text-emerald-600 dark:text-emerald-400 font-normal">(configured)</span>
                            )}
                          </label>
                          <input
                            type="password"
                            disabled={!canManage}
                            value={draft[field.key] ?? ''}
                            onChange={(e) => setDraft(provider.code, field.key, e.target.value)}
                            placeholder={isConfigured ? '•••••••• (leave blank to keep)' : field.placeholder}
                            className="w-full rounded-xl border bg-background px-3 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
                          />
                        </div>
                      );
                    })}
                  </div>

                  {canManage && (
                    <div className="flex items-center gap-3 pt-1">
                      <Button
                        type="button"
                        size="sm"
                        disabled={!hasDraftValue || updateProvider.isPending}
                        onClick={() => handleSaveCredentials(provider.code)}
                        className="h-8 text-xs gap-1.5"
                      >
                        {savedCode === provider.code ? <Check className="h-3.5 w-3.5" /> : null}
                        {savedCode === provider.code
                          ? 'Saved'
                          : updateProvider.isPending
                            ? 'Saving...'
                            : 'Save Credentials'}
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {provider.bank_catalog && provider.bank_catalog.length > 0 && (
                <div className="border-t pt-4 space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                    <Landmark className="h-3.5 w-3.5 text-muted-foreground" />
                    Available Banks
                  </div>
                  <p className="text-[11px] text-muted-foreground -mt-2">
                    Which banks advertisers can generate a dedicated account for. A disabled bank stops appearing
                    as an option to generate, but doesn't remove accounts already generated against it.
                  </p>

                  <div className="flex flex-wrap gap-2">
                    {provider.bank_catalog.map((bank) => {
                      const enabledBanks = (provider.config?.enabled_banks as string[] | undefined) ?? [];
                      const isEnabled = enabledBanks.includes(bank.code);
                      return (
                        <button
                          key={bank.code}
                          type="button"
                          disabled={!canManage || updateProvider.isPending}
                          onClick={() => handleToggleBank(provider.code, bank.code, enabledBanks)}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors disabled:opacity-50 ${
                            isEnabled
                              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                              : 'bg-muted/40 border-border text-muted-foreground'
                          }`}
                        >
                          {isEnabled ? <Check className="inline h-3 w-3 mr-1" /> : null}
                          {bank.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
