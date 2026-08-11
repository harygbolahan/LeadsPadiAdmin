import { useState } from 'react';
import { CreditCard, Check, KeyRound, Landmark, ShieldCheck, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { usePaymentProviders, useUpdatePaymentProvider } from '@/hooks/api/useWallets';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/apiClient';

const POCKETFI_SECRET_FIELDS = [
  { key: 'public_key', label: 'Public Key', placeholder: 'Bearer token for account creation' },
  { key: 'secret_key', label: 'Secret Key', placeholder: 'Webhook signing key only' },
  { key: 'business_id', label: 'Business ID', placeholder: 'Your PocketFi business ID' },
];

export function PaymentProvidersPage() {
  const { data: providers = [], isLoading, error } = usePaymentProviders();
  const updateProvider = useUpdatePaymentProvider();
  const canManage = useAdminPermission('settings.manage');

  // Filter to ONLY PocketFi provider as requested
  const pocketfiProvider = providers.find((p) => p.code.toLowerCase() === 'pocketfi');

  // Pending (unsaved) secret input values
  const [secretDrafts, setSecretDrafts] = useState<Record<string, string>>({});
  const [showSecret, setShowSecret] = useState<Record<string, boolean>>({});
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const setDraftField = (field: string, value: string) => {
    setSecretDrafts((prev) => ({ ...prev, [field]: value }));
  };

  const toggleShowSecret = (field: string) => {
    setShowSecret((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const handleToggleEnabled = async () => {
    if (!pocketfiProvider) return;
    setErrorMsg('');
    try {
      await updateProvider.mutateAsync({
        code: pocketfiProvider.code,
        is_enabled: !pocketfiProvider.is_enabled,
      });
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Failed to update provider status.');
    }
  };

  const handleToggleBank = async (bankCode: string, currentEnabledBanks: string[]) => {
    if (!pocketfiProvider) return;
    setErrorMsg('');
    const next = currentEnabledBanks.includes(bankCode)
      ? currentEnabledBanks.filter((b) => b !== bankCode)
      : [...currentEnabledBanks, bankCode];

    try {
      await updateProvider.mutateAsync({
        code: pocketfiProvider.code,
        config: { ...pocketfiProvider.config, enabled_banks: next },
      });
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Failed to update enabled banks.');
    }
  };

  const handleSelectAllBanks = async () => {
    if (!pocketfiProvider || !pocketfiProvider.bank_catalog) return;
    setErrorMsg('');
    const allBankCodes = pocketfiProvider.bank_catalog.map((b) => b.code);
    try {
      await updateProvider.mutateAsync({
        code: pocketfiProvider.code,
        config: { ...pocketfiProvider.config, enabled_banks: allBankCodes },
      });
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Failed to enable all banks.');
    }
  };

  const handleDeselectAllBanks = async () => {
    if (!pocketfiProvider) return;
    setErrorMsg('');
    try {
      await updateProvider.mutateAsync({
        code: pocketfiProvider.code,
        config: { ...pocketfiProvider.config, enabled_banks: [] },
      });
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Failed to disable all banks.');
    }
  };

  const handleSaveCredentials = async () => {
    if (!pocketfiProvider) return;
    setErrorMsg('');

    // Only send fields user explicitly typed
    const secrets = Object.fromEntries(Object.entries(secretDrafts).filter(([, v]) => v.trim() !== ''));

    if (Object.keys(secrets).length === 0) return;

    try {
      await updateProvider.mutateAsync({ code: pocketfiProvider.code, secrets });
      setSecretDrafts({});
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Failed to save credentials.');
    }
  };

  const hasDraftValue = Object.values(secretDrafts).some((v) => v.trim() !== '');

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <CreditCard className="h-6 w-6" />
            </div>
            PocketFi Payment Gateway
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Configure PocketFi API credentials and manage supported virtual bank options for advertiser wallet funding.
          </p>
        </div>

        {pocketfiProvider && (
          <div className="flex items-center gap-2">
            <Badge variant={pocketfiProvider.is_enabled ? 'success' : 'outline'} className="text-xs px-3 py-1">
              {pocketfiProvider.is_enabled ? 'Gateway Active' : 'Gateway Disabled'}
            </Badge>
          </div>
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
          <h3 className="text-sm font-semibold text-foreground">Failed to load payment provider settings</h3>
          <p className="text-xs text-muted-foreground">{error instanceof ApiError ? error.message : 'An error occurred.'}</p>
        </div>
      ) : !pocketfiProvider ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-3">
          <ShieldCheck className="h-8 w-8 text-muted-foreground mx-auto" />
          <h3 className="text-base font-semibold text-foreground">PocketFi Provider Not Configured</h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            The PocketFi payment provider code was not found in the backend configuration.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Main PocketFi Settings Card */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-6">
            {/* Header & Status Toggle */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-lg font-bold text-foreground">{pocketfiProvider.display_name}</h2>
                  <Badge variant="outline" className="font-mono text-xs text-muted-foreground">
                    {pocketfiProvider.code}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Supported Currencies:{' '}
                  <span className="font-semibold text-foreground font-mono">
                    {pocketfiProvider.supported_currencies.join(', ') || 'NGN'}
                  </span>
                </p>
              </div>

              {canManage && (
                <Button
                  type="button"
                  variant={pocketfiProvider.is_enabled ? 'destructive' : 'default'}
                  size="sm"
                  disabled={updateProvider.isPending}
                  onClick={handleToggleEnabled}
                  className="rounded-xl px-4 text-xs font-semibold shrink-0"
                >
                  {pocketfiProvider.is_enabled ? 'Disable Gateway' : 'Enable Gateway'}
                </Button>
              )}
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Credentials Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
                    <KeyRound className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-foreground">API Credentials</h3>
                    <p className="text-[11px] text-muted-foreground">
                      Credentials are encrypted at rest. Leave blank to keep current values.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {POCKETFI_SECRET_FIELDS.map((field) => {
                  const isConfigured = pocketfiProvider.secrets_configured.includes(field.key);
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
                    disabled={!hasDraftValue || updateProvider.isPending}
                    onClick={handleSaveCredentials}
                    className="gap-2 rounded-xl px-5 text-xs font-semibold"
                  >
                    {savedSuccess ? <Check className="h-4 w-4 text-emerald-400" /> : null}
                    {savedSuccess ? 'Credentials Saved' : updateProvider.isPending ? 'Saving...' : 'Save Credentials'}
                  </Button>
                </div>
              )}
            </div>

            {/* Supported Virtual Banks Section */}
            {pocketfiProvider.bank_catalog && pocketfiProvider.bank_catalog.length > 0 && (
              <div className="border-t border-border pt-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                      <Landmark className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-foreground">Available Virtual Banks</h3>
                      <p className="text-[11px] text-muted-foreground">
                        Control which bank options are offered to advertisers generating dedicated funding accounts.
                      </p>
                    </div>
                  </div>

                  {canManage && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSelectAllBanks}
                        disabled={updateProvider.isPending}
                        className="text-[11px] font-semibold text-primary hover:underline disabled:opacity-50"
                      >
                        Enable All
                      </button>
                      <span className="text-muted-foreground text-xs">•</span>
                      <button
                        type="button"
                        onClick={handleDeselectAllBanks}
                        disabled={updateProvider.isPending}
                        className="text-[11px] font-semibold text-muted-foreground hover:text-foreground hover:underline disabled:opacity-50"
                      >
                        Disable All
                      </button>
                    </div>
                  )}
                </div>

                {/* Bank pills grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                  {pocketfiProvider.bank_catalog.map((bank) => {
                    const enabledBanks = (pocketfiProvider.config?.enabled_banks as string[] | undefined) ?? [];
                    const isEnabled = enabledBanks.includes(bank.code);

                    return (
                      <button
                        key={bank.code}
                        type="button"
                        disabled={!canManage || updateProvider.isPending}
                        onClick={() => handleToggleBank(bank.code, enabledBanks)}
                        className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold border transition-all disabled:opacity-50 text-left ${
                          isEnabled
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300 shadow-xs'
                            : 'bg-muted/30 border-border text-muted-foreground hover:bg-muted/60'
                        }`}
                      >
                        <span className="truncate mr-2">{bank.label}</span>
                        <div
                          className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 border ${
                            isEnabled
                              ? 'bg-emerald-500 border-emerald-500 text-white'
                              : 'border-muted-foreground/30 bg-background'
                          }`}
                        >
                          {isEnabled && <Check className="h-2.5 w-2.5" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

