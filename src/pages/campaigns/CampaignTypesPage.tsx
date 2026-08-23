import { useNavigate } from 'react-router-dom';
import {
  Layers,
  Plus,
  Edit2,
  Power,
  Trash2,
  CheckCircle,
  XCircle,
  Zap,
  ClipboardList,
  ToggleRight,
} from 'lucide-react';
import {
  useCampaignTypes,
  useDisableCampaignType,
  useEnableCampaignType,
  useDeleteCampaignType,
} from '@/hooks/api/useCampaigns';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { ApiError } from '@/lib/apiClient';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { formatNaira } from '@/lib/formatters';

export function CampaignTypesPage() {
  const navigate = useNavigate();
  const { data: campaignTypes = [], isLoading } = useCampaignTypes();
  const disableCampaignType = useDisableCampaignType();
  const enableCampaignType = useEnableCampaignType();
  const deleteCampaignType = useDeleteCampaignType();
  const canManage = useAdminPermission('settings.manage');

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Delete "${name}"? This also deletes the matching TaskType on TaskFarm and can't be undone from the admin console.`)) return;
    try {
      await deleteCampaignType.mutateAsync(id);
    } catch (err) {
      window.alert(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  const enabledCount   = campaignTypes.filter((t) => t.is_enabled).length;
  const autoCount      = campaignTypes.filter((t) => t.fulfillment_mode === 'auto').length;
  const platformsCount = new Set(campaignTypes.map((t) => t.platform?.slug)).size;

  return (
    <div className="space-y-6">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Campaign Types</h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Configure the platform, action, pricing, and payout for each campaign type.
            </p>
          </div>
        </div>
        {canManage && (
          <Button onClick={() => navigate('/admin/campaign-types/new')} className="gap-2 shrink-0">
            <Plus className="h-4 w-4" /> Create Campaign Type
          </Button>
        )}
      </div>

      {/* ── Summary Cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Types',  value: campaignTypes.length, sub: 'In registry',      icon: Layers,      color: 'bg-muted text-muted-foreground' },
          { label: 'Enabled',      value: enabledCount,          sub: `${campaignTypes.length - enabledCount} disabled`, icon: ToggleRight, color: 'bg-emerald-500/10 text-emerald-600' },
          { label: 'Auto-Fulfill', value: autoCount,             sub: `${campaignTypes.length - autoCount} manual`,      icon: Zap,         color: 'bg-primary/10 text-primary' },
          { label: 'Platforms',    value: platformsCount,        sub: 'Unique networks',  icon: Layers,      color: 'bg-sky-500/10 text-sky-600' },
        ].map(({ label, value, sub, icon: Icon, color }) => (
          <div key={label} className="rounded-2xl bg-card border border-border shadow-card p-5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
              <p className="text-2xl font-extrabold text-foreground mt-1">{value}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">{sub}</p>
            </div>
            <span className={`flex h-10 w-10 items-center justify-center rounded-xl shrink-0 ${color}`}>
              <Icon className="h-5 w-5" />
            </span>
          </div>
        ))}
      </div>

      {/* ── Types Table ── */}
      <div className="rounded-2xl bg-card border border-border shadow-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              {['Type & Slug', 'Platform / Action', 'Unit', 'Pricing', 'Asset', 'Fulfillment', 'Status'].map((col, i) => (
                <TableHead
                  key={col}
                  className={`font-semibold text-[11px] uppercase tracking-wider text-muted-foreground ${i === 0 ? 'pl-5' : ''}`}
                >
                  {col}
                </TableHead>
              ))}
              {canManage && (
                <TableHead className="font-semibold text-[11px] uppercase tracking-wider text-muted-foreground text-right pr-5">
                  Actions
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-16">
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <div className="h-5 w-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    <span className="text-xs">Loading campaign types…</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : campaignTypes.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-16">
                  <div className="flex flex-col items-center gap-3">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
                      <Layers className="h-7 w-7 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="font-bold text-foreground text-sm">No campaign types yet</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Create the first type to start accepting campaigns.</p>
                    </div>
                    {canManage && (
                      <Button size="sm" onClick={() => navigate('/admin/campaign-types/new')} className="gap-1.5 mt-1">
                        <Plus className="h-3.5 w-3.5" /> Create Campaign Type
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              campaignTypes.map((t) => (
                <TableRow
                  key={t.id}
                  onClick={() => canManage && navigate(`/admin/campaign-types/${t.id}/edit`)}
                  className={`border-b border-border/60 last:border-0 transition-colors ${
                    !t.is_enabled ? 'opacity-55 bg-muted/10' : canManage ? 'hover:bg-muted/20 cursor-pointer' : ''
                  }`}
                >
                  {/* Name + Slug */}
                  <TableCell className="pl-5 py-4">
                    <span className="font-semibold text-sm text-foreground block">{t.display_name}</span>
                    <code className="text-[11px] font-mono text-muted-foreground">{t.slug}</code>
                    {t.description && (
                      <p className="text-[11px] text-muted-foreground mt-0.5 max-w-[200px] truncate">{t.description}</p>
                    )}
                  </TableCell>

                  {/* Platform / Action */}
                  <TableCell className="py-4">
                    <span className="font-semibold text-xs text-foreground block">{t.platform?.name ?? '—'}</span>
                    <span className="text-[11px] text-muted-foreground">{t.action}</span>
                  </TableCell>

                  {/* Unit Label */}
                  <TableCell className="py-4">
                    <span className="inline-flex items-center rounded-lg border border-border bg-muted/40 px-2.5 py-1 text-xs font-semibold text-foreground">
                      {t.unit_label}
                    </span>
                  </TableCell>

                  {/* Pricing */}
                  <TableCell className="py-4">
                    <p className="text-xs font-bold text-foreground font-mono">
                      {formatNaira(t.default_unit_price_cents)}
                      <span className="text-[10px] font-sans font-normal text-muted-foreground"> / {t.unit_label}</span>
                    </p>
                    {t.payout_rate_cents != null && (
                      <p className="text-[10px] text-muted-foreground">
                        Payout: {formatNaira(t.payout_rate_cents)}
                      </p>
                    )}
                  </TableCell>

                  {/* Asset */}
                  <TableCell className="py-4">
                    {t.requires_asset ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle className="h-3.5 w-3.5" /> Required
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground">
                        <XCircle className="h-3.5 w-3.5" /> None
                      </span>
                    )}
                  </TableCell>

                  {/* Fulfillment */}
                  <TableCell className="py-4">
                    <Badge variant={t.fulfillment_mode === 'auto' ? 'success' : 'outline'} className="text-[11px] gap-1">
                      {t.fulfillment_mode === 'auto'
                        ? <><Zap className="h-3 w-3" /> Auto</>
                        : <><ClipboardList className="h-3 w-3" /> Manual</>}
                    </Badge>
                  </TableCell>

                  {/* Status */}
                  <TableCell className="py-4">
                    <Badge variant={t.is_enabled ? 'success' : 'destructive'} className="text-[11px]">
                      {t.is_enabled ? 'Enabled' : 'Disabled'}
                    </Badge>
                  </TableCell>

                  {/* Actions */}
                  {canManage && (
                    <TableCell className="text-right pr-5 py-4" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => navigate(`/admin/campaign-types/${t.id}/edit`)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                          title="Edit"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        {t.is_enabled ? (
                          <button
                            disabled={disableCampaignType.isPending}
                            onClick={(e) => { e.stopPropagation(); disableCampaignType.mutate(t.id); }}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-amber-600 hover:bg-amber-500/10 transition-colors disabled:opacity-50"
                            title="Disable"
                          >
                            <Power className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <button
                            disabled={enableCampaignType.isPending}
                            onClick={(e) => { e.stopPropagation(); enableCampaignType.mutate(t.id); }}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-emerald-600 hover:bg-emerald-500/10 transition-colors disabled:opacity-50"
                            title="Enable"
                          >
                            <Power className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          disabled={deleteCampaignType.isPending}
                          onClick={(e) => { e.stopPropagation(); handleDelete(t.id, t.display_name); }}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-50"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
