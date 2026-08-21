import { useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  Plus,
  Edit2,
  Power,
  Trash2,
  Video,
  Image as ImageIcon,
  FileText,
} from 'lucide-react';
import {
  useTutorials,
  useDisableTutorial,
  useEnableTutorial,
  useDeleteTutorial,
} from '@/hooks/api/useTutorials';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';

const CONTENT_TYPE_ICON = { video: Video, image: ImageIcon, text: FileText } as const;

export function TutorialsPage() {
  const navigate = useNavigate();
  const { data: tutorials = [], isLoading } = useTutorials();
  const disableTutorial = useDisableTutorial();
  const enableTutorial = useEnableTutorial();
  const deleteTutorial = useDeleteTutorial();
  const canManage = useAdminPermission('tutorials.manage');

  const handleDelete = (id: string, title: string) => {
    if (window.confirm(`Delete "${title}"? This can't be undone from the admin console.`)) {
      deleteTutorial.mutate(id);
    }
  };

  return (
    <div className="space-y-6">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Tutorials</h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Manage the how-to videos, images, and articles shown on the user end.
            </p>
          </div>
        </div>
        {canManage && (
          <Button onClick={() => navigate('/admin/tutorials/new')} className="gap-2 shrink-0">
            <Plus className="h-4 w-4" /> Add Tutorial
          </Button>
        )}
      </div>

      {/* ── Table ── */}
      <div className="rounded-2xl bg-card border border-border shadow-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              {['Title', 'Content Type', 'Source', 'Sort Order', 'Status'].map((col, i) => (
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
                <TableCell colSpan={6} className="text-center py-16">
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <div className="h-5 w-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    <span className="text-xs">Loading tutorials…</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : tutorials.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-16">
                  <div className="flex flex-col items-center gap-3">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
                      <GraduationCap className="h-7 w-7 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="font-bold text-foreground text-sm">No tutorials yet</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Add the first one to help users get started.</p>
                    </div>
                    {canManage && (
                      <Button size="sm" onClick={() => navigate('/admin/tutorials/new')} className="gap-1.5 mt-1">
                        <Plus className="h-3.5 w-3.5" /> Add Tutorial
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              tutorials.map((t) => {
                const Icon = CONTENT_TYPE_ICON[t.content_type];
                return (
                  <TableRow
                    key={t.id}
                    onClick={() => canManage && navigate(`/admin/tutorials/${t.id}/edit`)}
                    className={`border-b border-border/60 last:border-0 transition-colors ${
                      !t.is_enabled ? 'opacity-55 bg-muted/10' : canManage ? 'hover:bg-muted/20 cursor-pointer' : ''
                    }`}
                  >
                    <TableCell className="pl-5 py-4">
                      <span className="font-semibold text-sm text-foreground block">{t.title}</span>
                      <code className="text-[11px] font-mono text-muted-foreground">{t.slug}</code>
                    </TableCell>

                    <TableCell className="py-4">
                      <Badge variant="outline" className="text-[11px] gap-1 capitalize">
                        <Icon className="h-3 w-3" /> {t.content_type}
                      </Badge>
                    </TableCell>

                    <TableCell className="py-4 max-w-[260px]">
                      {t.content_type === 'text' ? (
                        <p className="text-[11px] text-muted-foreground truncate">{t.body}</p>
                      ) : (
                        <p className="text-[11px] font-mono text-muted-foreground truncate">{t.media_url}</p>
                      )}
                    </TableCell>

                    <TableCell className="py-4">
                      <span className="text-xs font-mono text-foreground">{t.sort_order}</span>
                    </TableCell>

                    <TableCell className="py-4">
                      <Badge variant={t.is_enabled ? 'success' : 'destructive'} className="text-[11px]">
                        {t.is_enabled ? 'Enabled' : 'Disabled'}
                      </Badge>
                    </TableCell>

                    {canManage && (
                      <TableCell className="text-right pr-5 py-4" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => navigate(`/admin/tutorials/${t.id}/edit`)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                            title="Edit"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          {t.is_enabled ? (
                            <button
                              disabled={disableTutorial.isPending}
                              onClick={(e) => { e.stopPropagation(); disableTutorial.mutate(t.id); }}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-amber-600 hover:bg-amber-500/10 transition-colors disabled:opacity-50"
                              title="Disable"
                            >
                              <Power className="h-3.5 w-3.5" />
                            </button>
                          ) : (
                            <button
                              disabled={enableTutorial.isPending}
                              onClick={(e) => { e.stopPropagation(); enableTutorial.mutate(t.id); }}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-emerald-600 hover:bg-emerald-500/10 transition-colors disabled:opacity-50"
                              title="Enable"
                            >
                              <Power className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            disabled={deleteTutorial.isPending}
                            onClick={(e) => { e.stopPropagation(); handleDelete(t.id, t.title); }}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-50"
                            title="Delete"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
