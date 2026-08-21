import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ArrowLeft, Save, AlertTriangle, GraduationCap, Video, Image as ImageIcon, FileText } from 'lucide-react';
import {
  useTutorials,
  useCreateTutorial,
  useUpdateTutorial,
  type TutorialPayload,
} from '@/hooks/api/useTutorials';
import { useAdminPermission } from '@/hooks/useAdminPermission';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/apiClient';
import type { Tutorial } from '@/types/admin';

const INPUT =
  'w-full h-10 rounded-xl border border-border bg-background px-3.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-colors disabled:opacity-50 disabled:cursor-not-allowed placeholder:text-muted-foreground/60';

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

const CONTENT_TYPES: { value: TutorialPayload['content_type']; label: string; icon: React.ElementType; desc: string }[] = [
  { value: 'video', label: 'Video', icon: Video, desc: 'YouTube/Vimeo link, embedded on the user end.' },
  { value: 'image', label: 'Image', icon: ImageIcon, desc: 'Image URL shown with an optional caption.' },
  { value: 'text', label: 'Text', icon: FileText, desc: 'Plain written guide, no external link needed.' },
];

export function TutorialFormPage() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const isEditing = !!id;

  const { data: tutorials = [] } = useTutorials();
  const createTutorial = useCreateTutorial();
  const updateTutorial = useUpdateTutorial();
  const canManage = useAdminPermission('tutorials.manage');

  const existing: Tutorial | undefined = tutorials.find((t) => t.id === id);

  const [title, setTitle] = useState('');
  const [contentType, setContentType] = useState<TutorialPayload['content_type']>('video');
  const [mediaUrl, setMediaUrl] = useState('');
  const [body, setBody] = useState('');
  const [sortOrder, setSortOrder] = useState(1);
  const [isEnabled, setIsEnabled] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (isEditing && existing && !hydrated) {
      setTitle(existing.title);
      setContentType(existing.content_type);
      setMediaUrl(existing.media_url ?? '');
      setBody(existing.body ?? '');
      setSortOrder(existing.sort_order);
      setIsEnabled(existing.is_enabled);
      setHydrated(true);
    }
    if (!isEditing && !hydrated) {
      setSortOrder(tutorials.length + 1);
      setHydrated(true);
    }
  }, [existing, isEditing, hydrated, tutorials.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if ((contentType === 'video' || contentType === 'image') && !mediaUrl.trim()) {
      setErrorMsg(`A ${contentType} URL is required for this content type.`);
      return;
    }
    if (contentType === 'text' && !body.trim()) {
      setErrorMsg('Body text is required for a text tutorial.');
      return;
    }

    const payload: TutorialPayload = {
      title,
      content_type: contentType,
      media_url: contentType === 'text' ? null : mediaUrl,
      body: body || null,
      sort_order: Number(sortOrder),
      is_enabled: isEnabled,
    };

    try {
      if (isEditing && existing) {
        await updateTutorial.mutateAsync({ id: existing.id, payload });
      } else {
        await createTutorial.mutateAsync(payload);
      }
      navigate('/admin/tutorials');
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  };

  const isBusy = createTutorial.isPending || updateTutorial.isPending;

  if (!canManage) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3 text-center">
        <p className="text-sm font-semibold text-foreground">You don't have permission to manage tutorials.</p>
        <Link to="/admin/tutorials"><Button variant="outline" size="sm">Go Back</Button></Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-12">
      <Link
        to="/admin/tutorials"
        className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors group"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-muted group-hover:bg-primary/10 group-hover:text-primary transition-colors">
          <ArrowLeft className="h-3.5 w-3.5" />
        </span>
        Back to Tutorials
      </Link>

      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
          <GraduationCap className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {isEditing ? `Edit: ${existing?.title ?? '…'}` : 'Add Tutorial'}
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {isEditing ? 'Update this tutorial\'s content and visibility.' : 'Add a new how-to guide for users.'}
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
          <Field label="Title" required>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. How to launch your first campaign" required className={INPUT} />
          </Field>

          <div className="space-y-3">
            <p className="text-sm font-semibold text-foreground">Content Type</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {CONTENT_TYPES.map(({ value, label, icon: Icon, desc }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setContentType(value)}
                  className={`text-left p-4 rounded-xl border-2 transition-all ${
                    contentType === value ? 'border-primary bg-primary/5' : 'border-border bg-muted/10 hover:bg-muted/30'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <Icon className="h-4 w-4 text-primary" />
                    <span className="text-sm font-bold text-foreground">{label}</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">{desc}</p>
                </button>
              ))}
            </div>
          </div>

          {(contentType === 'video' || contentType === 'image') && (
            <Field
              label={contentType === 'video' ? 'Video URL' : 'Image URL'}
              required
              hint={contentType === 'video' ? 'YouTube or Vimeo link.' : 'Direct link to the image.'}
            >
              <input type="url" value={mediaUrl} onChange={(e) => setMediaUrl(e.target.value)}
                placeholder={contentType === 'video' ? 'https://youtube.com/watch?v=…' : 'https://…/image.jpg'}
                className={INPUT} />
            </Field>
          )}

          <Field
            label={contentType === 'text' ? 'Body' : 'Caption / Description'}
            required={contentType === 'text'}
            hint={contentType === 'text' ? 'The full written guide.' : 'Optional caption shown alongside the media.'}
          >
            <textarea
              rows={contentType === 'text' ? 8 : 3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full rounded-xl border border-border bg-background p-3.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary resize-none leading-relaxed"
            />
          </Field>

          <Field label="Sort Order" hint="Lower numbers appear first.">
            <input type="number" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))}
              className={`${INPUT} font-mono`} />
          </Field>

          <div className="flex items-start gap-3.5">
            <button
              type="button"
              role="switch"
              aria-checked={isEnabled}
              onClick={() => setIsEnabled(!isEnabled)}
              className={`relative mt-0.5 flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 transition-all duration-200 ${
                isEnabled ? 'border-primary bg-primary' : 'border-border bg-muted'
              }`}
            >
              <span className={`h-4 w-4 rounded-full bg-white shadow transition-transform duration-200 ${isEnabled ? 'translate-x-5' : 'translate-x-0.5'}`} />
            </button>
            <div>
              <p className="text-sm font-semibold text-foreground leading-none">Enabled</p>
              <p className="text-xs text-muted-foreground mt-1">Visible on the user end's Tutorials page.</p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-2xl bg-card border border-border shadow-card px-6 py-4">
          <Link to="/admin/tutorials">
            <Button type="button" variant="outline">Cancel</Button>
          </Link>
          <Button type="submit" disabled={isBusy} className="gap-2 font-semibold px-6">
            <Save className="h-4 w-4" />
            {isEditing ? (isBusy ? 'Saving…' : 'Save Changes') : (isBusy ? 'Adding…' : 'Add Tutorial')}
          </Button>
        </div>
      </form>
    </div>
  );
}
