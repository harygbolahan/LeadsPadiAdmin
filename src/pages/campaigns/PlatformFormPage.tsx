import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ArrowLeft, Save, AlertTriangle, Globe } from 'lucide-react';
import {
  usePlatforms,
  useCreatePlatform,
  useUpdatePlatform,
  type PlatformPayload,
} from '@/hooks/api/useCampaigns';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/apiClient';
import type { Platform } from '@/types/admin';

const INPUT =
  'w-full h-10 rounded-xl border border-border bg-background px-3.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-colors disabled:opacity-50 disabled:cursor-not-allowed placeholder:text-muted-foreground/60';

const MONO_INPUT =
  'w-full h-10 rounded-xl border border-border bg-background px-3.5 text-sm font-mono font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-colors';

function Field({ label, hint, required, children }: { label: string; hint?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold text-foreground">
        {label}{required && <span className="text-rose-500 ml-0.5">*</span>}
      </label>
      {children}
      {hint && <p className="text-[11px] text-muted-foreground leading-relaxed">{hint}</p>}
    </div>
  );
}

export function PlatformFormPage() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const isEditing = !!id;

  const { data: platforms = [] } = usePlatforms();
  const createPlatform = useCreatePlatform();
  const updatePlatform = useUpdatePlatform();
  const canManage = useAdminPermission('settings.manage');

  const existing: Platform | undefined = platforms.find((p) => p.id === id);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [icon, setIcon] = useState('');
  const [sortOrder, setSortOrder] = useState(1);
  const [errorMsg, setErrorMsg] = useState('');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (isEditing && existing && !hydrated) {
      setName(existing.name);
      setSlug(existing.slug);
      setIcon(existing.icon ?? '');
      setSortOrder(existing.sort_order);
      setHydrated(true);
    }
    if (!isEditing && !hydrated) {
      setSortOrder(platforms.length + 1);
      setHydrated(true);
    }
  }, [existing, isEditing, hydrated, platforms.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!isEditing && !/^[a-z0-9-]+$/.test(slug)) {
      setErrorMsg('Slug must contain only lower-case letters, digits, and hyphens (e.g. x-twitter).');
      return;
    }

    const payload: PlatformPayload = { name, slug, icon: icon || null, sort_order: Number(sortOrder) };

    try {
      if (isEditing && existing) {
        const { slug: _s, ...updatable } = payload;
        void _s;
        await updatePlatform.mutateAsync({ id: existing.id, payload: updatable });
      } else {
        await createPlatform.mutateAsync(payload);
      }
      navigate('/admin/platforms');
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  const isBusy = createPlatform.isPending || updatePlatform.isPending;

  if (!canManage) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3 text-center">
        <p className="text-sm font-semibold text-foreground">You don't have permission to manage platforms.</p>
        <Link to="/admin/platforms"><Button variant="outline" size="sm">Go Back</Button></Link>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-6 pb-12">
      <Link
        to="/admin/platforms"
        className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors group"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-muted group-hover:bg-primary/10 group-hover:text-primary transition-colors">
          <ArrowLeft className="h-3.5 w-3.5" />
        </span>
        Back to Platforms
      </Link>

      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
          <Globe className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {isEditing ? `Edit: ${existing?.name ?? '…'}` : 'Add Platform'}
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Saving pushes instantly to TaskFarm — no separate step needed there.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {errorMsg && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/25 bg-rose-500/8 p-4 text-sm text-rose-600 dark:text-rose-400 font-medium">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="rounded-2xl bg-card border border-border shadow-card p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Field label="Name" required>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Instagram" required className={INPUT} />
            </Field>
            <Field label="Slug" required hint={isEditing ? 'Cannot be changed after creation.' : 'Lowercase letters, digits, hyphens only.'}>
              <input type="text" disabled={isEditing} value={slug}
                onChange={(e) => setSlug(e.target.value)} placeholder="e.g. instagram" required className={INPUT} />
            </Field>
            <Field label="Icon Name" hint="Optional — an icon identifier for display.">
              <input type="text" value={icon} onChange={(e) => setIcon(e.target.value)}
                placeholder="e.g. Instagram" className={INPUT} />
            </Field>
            <Field label="Sort Order">
              <input type="number" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))}
                className={MONO_INPUT} />
            </Field>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-2xl bg-card border border-border shadow-card px-6 py-4">
          <Link to="/admin/platforms">
            <Button type="button" variant="outline">Cancel</Button>
          </Link>
          <Button type="submit" disabled={isBusy} className="gap-2 font-semibold px-6">
            <Save className="h-4 w-4" />
            {isEditing
              ? isBusy ? 'Saving…' : 'Save Changes'
              : isBusy ? 'Creating…' : 'Add Platform'}
          </Button>
        </div>
      </form>
    </div>
  );
}
