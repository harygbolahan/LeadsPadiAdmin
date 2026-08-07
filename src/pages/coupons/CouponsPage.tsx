import { useState } from 'react';
import { Tags, Plus, Edit2, Trash2 } from 'lucide-react';
import { useAdminStore } from '@/stores/useAdminStore';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/Modal';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { CursorPagination } from '@/components/ui/Pagination';
import { formatNaira, formatDate, majorToCents } from '@/lib/formatters';
import type { Coupon } from '@/types/admin';

export function CouponsPage() {
  const coupons = useAdminStore((s) => s.coupons);
  const createCoupon = useAdminStore((s) => s.createCoupon);
  const updateCoupon = useAdminStore((s) => s.updateCoupon);
  const deleteCoupon = useAdminStore((s) => s.deleteCoupon);
  const canManage = useAdminPermission('coupons.manage');

  // Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [deletingCouponId, setDeletingCouponId] = useState<string | null>(null);

  // Create Form Fields
  const [code, setCode] = useState('');
  const [type, setType] = useState<Coupon['type']>('percentage_discount');
  const [value, setValue] = useState(10);
  const [minFundingMajor, setMinFundingMajor] = useState(500000); // ₦500,000
  const [maxTotal, setMaxTotal] = useState(100);
  const [maxPerOrg, setMaxPerOrg] = useState(1);
  const [startsAt, setStartsAt] = useState(new Date().toISOString().split('T')[0]);
  const [expiresAt, setExpiresAt] = useState(
    new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]
  );
  const [enabled, setEnabled] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const openCreateModal = () => {
    setCode('');
    setType('percentage_discount');
    setValue(10);
    setMinFundingMajor(500000);
    setMaxTotal(100);
    setMaxPerOrg(1);
    setStartsAt(new Date().toISOString().split('T')[0]);
    setExpiresAt(new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]);
    setEnabled(true);
    setErrorMsg('');
    setIsCreateModalOpen(true);
  };

  const openEditModal = (c: Coupon) => {
    setEditingCoupon(c);
    setExpiresAt(c.expires_at.split('T')[0]);
    setMaxTotal(c.max_redemptions_total);
    setMaxPerOrg(c.max_redemptions_per_org);
    setEnabled(c.enabled);
    setErrorMsg('');
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!code) {
      setErrorMsg('Coupon code is required.');
      return;
    }
    const startMs = new Date(startsAt).getTime();
    const expiryMs = new Date(expiresAt).getTime();
    if (expiryMs <= startMs) {
      setErrorMsg('Expiration date must be after the start date.');
      return;
    }

    createCoupon({
      code: code.toUpperCase(),
      type,
      value: Number(value),
      min_funding_cents: majorToCents(minFundingMajor),
      max_redemptions_total: Number(maxTotal),
      max_redemptions_per_org: Number(maxPerOrg),
      starts_at: new Date(startsAt).toISOString(),
      expires_at: new Date(expiresAt).toISOString(),
      enabled,
    });
    setIsCreateModalOpen(false);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCoupon) return;

    updateCoupon(editingCoupon.id, {
      enabled,
      expires_at: new Date(expiresAt).toISOString(),
      max_redemptions_total: Number(maxTotal),
      max_redemptions_per_org: Number(maxPerOrg),
    });
    setEditingCoupon(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Tags className="h-6 w-6 text-primary" />
            Promotional Coupons
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage deposit bonus vouchers, percentage discounts, and redemptions.
          </p>
        </div>
        {canManage && (
          <Button onClick={openCreateModal} className="gap-2">
            <Plus className="h-4 w-4" />
            Create Coupon
          </Button>
        )}
      </div>

      {/* Table */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Code & Type</TableHead>
            <TableHead>Value / Discount</TableHead>
            <TableHead>Min Deposit (₦)</TableHead>
            <TableHead>Redemptions (Used / Max)</TableHead>
            <TableHead>Validity Period</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {coupons.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                No coupons active.
              </TableCell>
            </TableRow>
          ) : (
            coupons.map((c) => (
              <TableRow key={c.id}>
                <TableCell className="font-semibold text-foreground">
                  <span className="font-mono text-sm tracking-wider bg-muted px-2 py-0.5 rounded">
                    {c.code}
                  </span>
                  <span className="text-muted-foreground block text-[11px] mt-0.5">{c.type}</span>
                </TableCell>
                <TableCell className="font-mono text-xs font-bold text-foreground">
                  {c.type === 'percentage_discount' || c.type === 'percentage_bonus'
                    ? `${c.value}%`
                    : formatNaira(c.value)}
                </TableCell>
                <TableCell className="font-mono text-xs">
                  {c.min_funding_cents ? formatNaira(c.min_funding_cents) : 'None'}
                </TableCell>
                <TableCell className="text-xs font-medium">
                  {c.redemptions_count} / {c.max_redemptions_total} (max {c.max_redemptions_per_org}/org)
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {formatDate(c.starts_at)} → {formatDate(c.expires_at)}
                </TableCell>
                <TableCell>
                  <Badge variant={c.enabled ? 'success' : 'outline'}>
                    {c.enabled ? 'Enabled' : 'Disabled'}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  {canManage && (
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => openEditModal(c)} className="h-8">
                        <Edit2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeletingCouponId(c.id)}
                        className="h-8 text-rose-600 hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <CursorPagination hasMore={false} onNext={() => {}} />

      {/* Confirm Delete Modal */}
      <ConfirmModal
        isOpen={!!deletingCouponId}
        onClose={() => setDeletingCouponId(null)}
        onConfirm={() => deletingCouponId && deleteCoupon(deletingCouponId)}
        title="Delete Promotional Coupon"
        description="Are you sure you want to permanently delete this promotional coupon? Advertisers will no longer be able to redeem it."
        variant="danger"
        confirmText="Delete Coupon"
      />

      {/* Create Coupon Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create Promotional Coupon"
        description="All fields including code, type, and value are set upon creation."
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4 pt-2">
          {errorMsg && (
            <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-600">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Coupon Code</label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="e.g. NAIRA2026"
                required
                className="w-full rounded-lg border bg-background px-3 py-2 text-xs font-mono font-bold tracking-wider uppercase focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as any)}
                className="w-full rounded-lg border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="percentage_discount">Percentage Discount (%)</option>
                <option value="percentage_bonus">Percentage Bonus (%)</option>
                <option value="fixed_bonus">Fixed Bonus (₦)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Value</label>
              <input
                type="number"
                value={value}
                onChange={(e) => setValue(Number(e.target.value))}
                required
                className="w-full rounded-lg border bg-background px-3 py-2 text-xs font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Min Deposit (₦)</label>
              <input
                type="number"
                step="1000"
                value={minFundingMajor}
                onChange={(e) => setMinFundingMajor(Number(e.target.value))}
                className="w-full rounded-lg border bg-background px-3 py-2 text-xs font-mono font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Max Redemptions Total</label>
              <input
                type="number"
                value={maxTotal}
                onChange={(e) => setMaxTotal(Number(e.target.value))}
                required
                className="w-full rounded-lg border bg-background px-3 py-2 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Max Per Org</label>
              <input
                type="number"
                value={maxPerOrg}
                onChange={(e) => setMaxPerOrg(Number(e.target.value))}
                required
                className="w-full rounded-lg border bg-background px-3 py-2 text-xs font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Starts At</label>
              <input
                type="date"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                required
                className="w-full rounded-lg border bg-background px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Expires At</label>
              <input
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                required
                className="w-full rounded-lg border bg-background px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button type="button" variant="outline" onClick={() => setIsCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Coupon</Button>
          </div>
        </form>
      </Modal>

      {/* Edit Coupon Modal (Only patchable fields enabled: enabled, expiry, max redemptions) */}
      <Modal
        isOpen={!!editingCoupon}
        onClose={() => setEditingCoupon(null)}
        title={`Patch Coupon: ${editingCoupon?.code}`}
        description="Note: Code, type, and discount value are immutable after creation."
      >
        <form onSubmit={handleEditSubmit} className="space-y-4 pt-2">
          <div className="flex items-center gap-2 p-3 border rounded-xl bg-muted/20">
            <input
              type="checkbox"
              id="patchEnabled"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="rounded border"
            />
            <label htmlFor="patchEnabled" className="text-xs font-semibold text-foreground">
              Coupon Active & Redeemable
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">Expires At</label>
            <input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              required
              className="w-full rounded-lg border bg-background px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Max Total Redemptions</label>
              <input
                type="number"
                value={maxTotal}
                onChange={(e) => setMaxTotal(Number(e.target.value))}
                required
                className="w-full rounded-lg border bg-background px-3 py-2 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Max Per Org</label>
              <input
                type="number"
                value={maxPerOrg}
                onChange={(e) => setMaxPerOrg(Number(e.target.value))}
                required
                className="w-full rounded-lg border bg-background px-3 py-2 text-xs font-mono"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button type="button" variant="outline" onClick={() => setEditingCoupon(null)}>
              Cancel
            </Button>
            <Button type="submit">Save Changes</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
