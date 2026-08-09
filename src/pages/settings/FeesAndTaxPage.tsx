import React, { useState } from 'react';
import { Percent, Check, Edit2, AlertTriangle, ShieldCheck } from 'lucide-react';
import {
  useFeeComponents,
  useUpdateFeeComponent,
  useTaxSetting,
  useUpdateTaxSetting,
} from '@/hooks/api/useWallets';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { ApiError } from '@/lib/apiClient';

export function FeesAndTaxPage() {
  const { data: feeComponents = [] } = useFeeComponents();
  const updateFeeComponent = useUpdateFeeComponent();
  const { data: taxSetting } = useTaxSetting();
  const updateTaxSetting = useUpdateTaxSetting();
  const canManage = useAdminPermission('settings.manage');

  // Inline edit state for fee components
  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [tempRate, setTempRate] = useState<number>(0);
  const [feeError, setFeeError] = useState('');

  // Tax form state
  const [taxEnabled, setTaxEnabled] = useState(false);
  const [taxLabel, setTaxLabel] = useState('VAT');
  const [taxRate, setTaxRate] = useState(0);
  const [taxSaved, setTaxSaved] = useState(false);
  const [taxError, setTaxError] = useState('');

  // Seed the editable form from the fetched setting once
  const [taxSynced, setTaxSynced] = useState(false);
  if (taxSetting && !taxSynced) {
    setTaxSynced(true);
    setTaxEnabled(taxSetting.tax_enabled);
    setTaxLabel(taxSetting.tax_label);
    setTaxRate(taxSetting.tax_rate_percentage);
  }

  const handleStartEditFee = (code: string, currentRate: string) => {
    setEditingCode(code);
    setTempRate(Number(currentRate));
    setFeeError('');
  };

  const handleSaveFee = async (code: string, isEnabled: boolean) => {
    setFeeError('');
    try {
      await updateFeeComponent.mutateAsync({ code, rate_value: tempRate, is_enabled: isEnabled });
      setEditingCode(null);
    } catch (err) {
      setFeeError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  const handleTaxSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTaxError('');
    try {
      await updateTaxSetting.mutateAsync({
        tax_enabled: taxEnabled,
        tax_label: taxLabel,
        tax_rate_percentage: Number(taxRate),
      });
      setTaxSaved(true);
      setTimeout(() => setTaxSaved(false), 2000);
    } catch (err) {
      setTaxError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Percent className="h-6 w-6 text-primary" />
          Fees & Tax Configuration
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Configure platform service fees, commission rates, and value-added tax (VAT) settings.
        </p>
      </div>

      {/* Platform Fee Components Section */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-foreground">Platform Fee Components</h2>
          <p className="text-xs text-muted-foreground">
            Active service fees and commissions automatically applied during checkout and wallet funding.
          </p>
        </div>

        {feeError && (
          <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-xs font-semibold text-rose-600">{feeError}</div>
        )}

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Fee Component Name</TableHead>
              <TableHead>Applied Rate</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {feeComponents.map((fee) => (
              <TableRow key={fee.code}>
                <TableCell className="font-semibold text-foreground">
                  {fee.display_name}
                  <span className="text-[11px] text-muted-foreground block font-mono">{fee.trigger_event}</span>
                </TableCell>
                <TableCell className="font-mono text-xs font-bold">
                  {editingCode === fee.code ? (
                    <div className="space-y-1">
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="100"
                        value={tempRate}
                        onChange={(e) => setTempRate(Number(e.target.value))}
                        className="w-24 rounded-lg border bg-background px-2.5 py-1 text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                      {fee.rate_type === 'flat' && (
                        <div className="flex items-start gap-1 text-[10px] text-amber-600 dark:text-amber-400">
                          <AlertTriangle className="h-3 w-3 shrink-0 mt-0.5" />
                          <span>Flat fee values are set in cents (max $1.00 / 100¢).</span>
                        </div>
                      )}
                    </div>
                  ) : fee.rate_type === 'percentage' ? (
                    `${fee.rate_value}%`
                  ) : (
                    `${fee.rate_value}¢ flat`
                  )}
                </TableCell>
                <TableCell>
                  <Badge variant={fee.is_enabled ? 'success' : 'outline'}>
                    {fee.is_enabled ? 'Active' : 'Disabled'}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  {canManage && (
                    <div className="flex items-center justify-end gap-2">
                      {editingCode === fee.code ? (
                        <Button
                          size="sm"
                          disabled={updateFeeComponent.isPending}
                          onClick={() => handleSaveFee(fee.code, fee.is_enabled)}
                          className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
                        >
                          <Check className="h-3.5 w-3.5" /> Save Rate
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleStartEditFee(fee.code, fee.rate_value)}
                          className="h-7 text-xs gap-1"
                        >
                          <Edit2 className="h-3.5 w-3.5" /> Edit Rate
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={updateFeeComponent.isPending}
                        onClick={() => updateFeeComponent.mutate({ code: fee.code, is_enabled: !fee.is_enabled })}
                        className="h-7 text-xs"
                      >
                        {fee.is_enabled ? 'Disable' : 'Enable'}
                      </Button>
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Tax Settings Form */}
      <div className="rounded-2xl border bg-card p-6 shadow-xs space-y-4">
        <div>
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            Tax Calculation Settings
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            Configure global Value-Added Tax (VAT) rate and invoice itemization labels.
          </p>
        </div>

        <form onSubmit={handleTaxSubmit} className="space-y-4 max-w-lg">
          {taxError && (
            <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-600">{taxError}</div>
          )}

          <button
            type="button"
            onClick={() => canManage && setTaxEnabled(!taxEnabled)}
            disabled={!canManage}
            className={`w-full flex items-center justify-between p-3.5 rounded-xl border transition-all text-xs font-semibold ${
              taxEnabled
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : 'border-border bg-muted/20 text-muted-foreground'
            }`}
          >
            <span>Automatic Tax Calculation on Checkout</span>
            <div
              className={`w-9 h-5 rounded-full p-0.5 transition-colors ${
                taxEnabled ? 'bg-emerald-500' : 'bg-muted-foreground/30'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white transition-transform ${
                  taxEnabled ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </div>
          </button>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">Tax Label (Invoice Description)</label>
            <input
              type="text"
              value={taxLabel}
              onChange={(e) => setTaxLabel(e.target.value)}
              placeholder="e.g. VAT (7.5%)"
              required
              className="w-full rounded-xl border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">Tax Rate Percentage (%)</label>
            <input
              type="number"
              step="0.1"
              min="0"
              max="100"
              value={taxRate}
              onChange={(e) => setTaxRate(Number(e.target.value))}
              required
              className="w-full rounded-xl border bg-background px-3 py-2 text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          {canManage && (
            <div className="flex items-center gap-3 pt-2">
              <Button type="submit" disabled={updateTaxSetting.isPending} className="gap-2">
                {taxSaved ? <Check className="h-4 w-4 text-emerald-400" /> : null}
                {taxSaved ? 'Tax Settings Saved!' : updateTaxSetting.isPending ? 'Saving...' : 'Save Tax Settings'}
              </Button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
