import { useNavigate } from 'react-router-dom';
import { Globe, Plus, Edit2, Power, CheckCircle, Link2, Trash2, RefreshCw } from 'lucide-react';
import {
  usePlatforms,
  useDisablePlatform,
  useEnablePlatform,
  useDeletePlatform,
} from '@/hooks/api/useCampaigns';
import { useSyncPendingIntegration } from '@/hooks/api/useIntegration';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { ApiError } from '@/lib/apiClient';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';

export function PlatformsPage() {
  const navigate = useNavigate();
  const { data: platforms = [], isLoading } = usePlatforms();
  const disablePlatform = useDisablePlatform();
  const enablePlatform = useEnablePlatform();
  const deletePlatform = useDeletePlatform();
  const syncPending = useSyncPendingIntegration();
  const canManage = useAdminPermission('settings.manage');
  const unsyncedCount = platforms.filter((p) => !p.integration_category_uuid).length;

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Delete "${name}"? This also deletes the matching TaskCategory on TaskFarm.`)) return;
    try {
      await deletePlatform.mutateAsync(id);
    } catch (err) {
      window.alert(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  return (
    <div className="space-y-6">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
            <Globe className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Platforms</h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Instagram, TikTok, and every other network campaigns run on. Creating or editing one here
              pushes instantly to TaskFarm — nothing to configure on their side.
            </p>
          </div>
        </div>
        {canManage && (
          <div className="flex items-center gap-2 shrink-0">
            {unsyncedCount > 0 && (
              <Button
                variant="outline"
                disabled={syncPending.isPending}
                onClick={() => syncPending.mutate()}
                className="gap-2"
              >
                <RefreshCw className={`h-4 w-4 ${syncPending.isPending ? 'animate-spin' : ''}`} />
                {syncPending.isPending ? 'Syncing…' : `Sync now (${unsyncedCount})`}
              </Button>
            )}
            <Button onClick={() => navigate('/admin/platforms/new')} className="gap-2">
              <Plus className="h-4 w-4" /> Add Platform
            </Button>
          </div>
        )}
      </div>

      {/* ── Table ── */}
      <div className="rounded-2xl bg-card border border-border shadow-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              {['Platform', 'Slug', 'TaskFarm Sync', 'Status'].map((col, i) => (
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
                <TableCell colSpan={5} className="text-center py-16">
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <div className="h-5 w-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    <span className="text-xs">Loading platforms…</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : platforms.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-16">
                  <div className="flex flex-col items-center gap-3">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
                      <Globe className="h-7 w-7 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="font-bold text-foreground text-sm">No platforms yet</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Add one before creating campaign types.</p>
                    </div>
                    {canManage && (
                      <Button size="sm" onClick={() => navigate('/admin/platforms/new')} className="gap-1.5 mt-1">
                        <Plus className="h-3.5 w-3.5" /> Add Platform
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              platforms.map((p) => (
                <TableRow
                  key={p.id}
                  onClick={() => canManage && navigate(`/admin/platforms/${p.id}/edit`)}
                  className={`border-b border-border/60 last:border-0 transition-colors ${
                    !p.is_enabled ? 'opacity-55 bg-muted/10' : canManage ? 'hover:bg-muted/20 cursor-pointer' : ''
                  }`}
                >
                  <TableCell className="pl-5 py-4">
                    <span className="font-semibold text-sm text-foreground block">{p.name}</span>
                  </TableCell>
                  <TableCell className="py-4">
                    <code className="text-[11px] font-mono text-muted-foreground">{p.slug}</code>
                  </TableCell>
                  <TableCell className="py-4">
                    {p.integration_category_uuid ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle className="h-3.5 w-3.5" /> Synced
                      </span>
                    ) : (
                      <div className="space-y-0.5">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                          <Link2 className="h-3.5 w-3.5" /> Not synced yet
                        </span>
                        {p.sync_error && (
                          <p
                            title={p.sync_error}
                            className="max-w-[260px] truncate text-[11px] text-rose-600 dark:text-rose-400"
                          >
                            {p.sync_error}
                          </p>
                        )}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="py-4">
                    <Badge variant={p.is_enabled ? 'success' : 'destructive'} className="text-[11px]">
                      {p.is_enabled ? 'Enabled' : 'Disabled'}
                    </Badge>
                  </TableCell>
                  {canManage && (
                    <TableCell className="text-right pr-5 py-4" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => navigate(`/admin/platforms/${p.id}/edit`)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                          title="Edit"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        {p.is_enabled ? (
                          <button
                            disabled={disablePlatform.isPending}
                            onClick={(e) => { e.stopPropagation(); disablePlatform.mutate(p.id); }}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-amber-600 hover:bg-amber-500/10 transition-colors disabled:opacity-50"
                            title="Disable"
                          >
                            <Power className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <button
                            disabled={enablePlatform.isPending}
                            onClick={(e) => { e.stopPropagation(); enablePlatform.mutate(p.id); }}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-emerald-600 hover:bg-emerald-500/10 transition-colors disabled:opacity-50"
                            title="Enable"
                          >
                            <Power className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          disabled={deletePlatform.isPending}
                          onClick={(e) => { e.stopPropagation(); handleDelete(p.id, p.name); }}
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
