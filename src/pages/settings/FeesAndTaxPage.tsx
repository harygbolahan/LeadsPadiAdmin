import React, { useState } from 'react';
import { Percent, Check, Edit2 } from 'lucide-react';
import { useAdminStore } from '@/stores/useAdminStore';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';

export function FeesAndTaxPage() {
  const feeComponents = useAdminStore((s) => s.feeComponents);
  const taxSetting = useAdminStore((s) => s.taxSetting);
  const updateFeeComponent = useAdminStore((s) => s.updateFeeComponent);
  const updateTaxSetting = useAdminStore((s) => s.updateTaxSetting);
  const canManage = useAdminPermission('settings.manage');

  // Inline edit state for fee components
  const [editingFeeId, setEditingFeeId] = useState<string | null>(null);
  const [tempRate, setTempRate] = useState<number>(0);

  // Tax form state
  const [taxEnabled, setTaxEnabled] = useState(taxSetting.enabled);
  const [taxLabel, setTaxLabel] = useState(taxSetting.label);
  const [taxRate, setTaxRate] = useState(taxSetting.rate_percent);
  const [taxSaved, setTaxSaved] = useState(false);

  const handleStartEditFee = (id: string, currentRate: number) => {
    setEditingFeeId(id);
    setTempRate(currentRate);
  };

  const handleSaveFee = (id: string, enabled: boolean) => {
    updateFeeComponent(id, tempRate, enabled);
    setEditingFeeId(null);
  };

  const handleTaxSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateTaxSetting({
      enabled: taxEnabled,
      label: taxLabel,
      rate_percent: Number(taxRate),
    });
    setTaxSaved(true);
    setTimeout(() => setTaxSaved(false), 2000);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Percent className="h-6 w-6 text-primary" />
          Fee Components & Tax Settings
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage commission take rates, network service fees, and value-added tax (VAT).
        </p>
      </div>

      {/* Platform Fee Components Section */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-foreground">Platform Fee Components</h2>
          <p className="text-xs text-muted-foreground">
            Commission and handling fee rates automatically applied to campaign spends.
          </p>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Fee Component Name</TableHead>
              <TableHead>Rate (%)</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {feeComponents.map((fee) => (
              <TableRow key={fee.id}>
                <TableCell className="font-semibold text-foreground">{fee.name}</TableCell>
                <TableCell className="font-mono text-sm font-bold">
                  {editingFeeId === fee.id ? (
                    <input
                      type="number"
                      step="0.1"
                      value={tempRate}
                      onChange={(e) => setTempRate(Number(e.target.value))}
                      className="w-24 rounded border bg-background px-2 py-1 text-xs font-mono"
                    />
                  ) : (
                    `${fee.rate_percent}%`
                  )}
                </TableCell>
                <TableCell>
                  <Badge variant={fee.enabled ? 'success' : 'outline'}>
                    {fee.enabled ? 'Enabled' : 'Disabled'}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  {canManage && (
                    <div className="flex items-center justify-end gap-2">
                      {editingFeeId === fee.id ? (
                        <Button
                          size="sm"
                          onClick={() => handleSaveFee(fee.id, fee.enabled)}
                          className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
                        >
                          <Check className="h-3.5 w-3.5" /> Save Rate
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleStartEditFee(fee.id, fee.rate_percent)}
                          className="h-7 text-xs gap-1"
                        >
                          <Edit2 className="h-3.5 w-3.5" /> Edit Rate
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => updateFeeComponent(fee.id, fee.rate_percent, !fee.enabled)}
                        className="h-7 text-xs"
                      >
                        {fee.enabled ? 'Disable' : 'Enable'}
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
          <h2 className="text-lg font-bold text-foreground">Tax Settings Configuration</h2>
          <p className="text-xs text-muted-foreground">
            Configure global VAT calculation and tax label displayed on advertiser invoices.
          </p>
        </div>

        <form onSubmit={handleTaxSubmit} className="space-y-4 max-w-lg">
          <div className="flex items-center gap-3 p-3 rounded-xl border bg-muted/20">
            <input
              type="checkbox"
              id="taxEnabled"
              checked={taxEnabled}
              onChange={(e) => setTaxEnabled(e.target.checked)}
              className="h-4 w-4 rounded border"
            />
            <label htmlFor="taxEnabled" className="text-xs font-semibold text-foreground">
              Enable Automatic Tax Calculation on Checkouts
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">Tax Label</label>
            <input
              type="text"
              value={taxLabel}
              onChange={(e) => setTaxLabel(e.target.value)}
              placeholder="e.g. VAT (Value Added Tax)"
              required
              className="w-full rounded-lg border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">Tax Rate (%)</label>
            <input
              type="number"
              step="0.1"
              value={taxRate}
              onChange={(e) => setTaxRate(Number(e.target.value))}
              required
              className="w-full rounded-lg border bg-background px-3 py-2 text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          {canManage && (
            <div className="flex items-center gap-3 pt-2">
              <Button type="submit" className="gap-2">
                {taxSaved ? <Check className="h-4 w-4 text-emerald-400" /> : null}
                {taxSaved ? 'Tax Settings Saved!' : 'Save Tax Settings'}
              </Button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
