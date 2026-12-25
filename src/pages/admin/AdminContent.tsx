import { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  X,
  Upload,
  ExternalLink,
  FileArchive,
  FolderKanban,
  PlaySquare,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { AdminPageHeader, logAdminAction } from './AdminLayout';
import type { Article, Resource } from '@/lib/types';

type ContentTab = 'articles' | 'resources';

function getYouTubeEmbed(url: string) {
  const match = url.trim().match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);
  return match ? `https://www.youtube-nocookie.com/embed/${match[1]}` : null;
}

function getDrivePreview(url: string) {
  const clean = url.trim();
  const fileMatch = clean.match(/drive\.google\.com\/file\/d\/([^/]+)/);
  if (fileMatch) return `https://drive.google.com/file/d/${fileMatch[1]}/preview`;
  return null;
}

function extractAttachmentsFromContent(content: string) {
  const ytMatch = content.match(/YouTube:\s*(https?:\/\/\S+)/i);
  const driveMatch = content.match(/Drive(?:\s+Notes)?:\s*(https?:\/\/\S+)/i);
  const tgMatch = content.match(/Telegram(?:\s+ZIP)?:\s*(https?:\/\/\S+)/i);

  const cleanedContent = content
    .replace(/\n+## Resources\n(?:-\s*(?:YouTube|Drive(?:\s+Notes)?|Telegram(?:\s+ZIP)?):\s*https?:\/\/\S+\n?)*/gi, '')
    .trimEnd();

  return {
    youtubeUrl: ytMatch?.[1] ?? '',
    driveUrl: driveMatch?.[1] ?? '',
    telegramUrl: tgMatch?.[1] ?? '',
    cleanedContent,
  };
}

function buildContentWithAttachments(
  baseContent: string,
  links: { youtubeUrl: string; driveUrl: string; telegramUrl: string }
) {
  const cleanBase = extractAttachmentsFromContent(baseContent).cleanedContent.trim();
  const lines: string[] = [];
  if (links.youtubeUrl.trim()) lines.push(`- YouTube: ${links.youtubeUrl.trim()}`);
  if (links.driveUrl.trim()) lines.push(`- Drive Notes: ${links.driveUrl.trim()}`);
  if (links.telegramUrl.trim()) lines.push(`- Telegram ZIP: ${links.telegramUrl.trim()}`);

  if (!lines.length) return cleanBase;
  return cleanBase ? `${cleanBase}\n\n## Resources\n${lines.join('\n')}` : `## Resources\n${lines.join('\n')}`;
}

function renderSimpleMarkdown(md: string) {
  const lines = md.split('\n');
  return lines.map((line, idx) => {
    if (line.startsWith('### ')) {
      return <h4 key={idx} className="mt-4 font-display text-base font-semibold text-white">{line.slice(4)}</h4>;
    }
    if (line.startsWith('## ')) {
      return <h3 key={idx} className="mt-5 font-display text-lg font-semibold text-white">{line.slice(3)}</h3>;
    }
    if (line.startsWith('# ')) {
      return <h2 key={idx} className="mt-5 font-display text-xl font-bold text-white">{line.slice(2)}</h2>;
    }
    if (line.startsWith('- ') || line.startsWith('* ')) {
      return (
        <div key={idx} className="flex items-start gap-2 pl-2 text-sm text-ink-200">
          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyber-400" />
          <span>{line.slice(2)}</span>
        </div>
      );
    }
    if (!line.trim()) return <div key={idx} className="h-2" />;
    return <p key={idx} className="text-sm leading-relaxed text-ink-200">{line}</p>;
  });
}

export function AdminContent() {
  const [tab, setTab] = useState<ContentTab>('articles');
  const [articles, setArticles] = useState<Article[] | null>(null);
  const [resources, setResources] = useState<Resource[] | null>(null);
  const [editingArticle, setEditingArticle] = useState<Partial<Article> | null>(null);
  const [editingResource, setEditingResource] = useState<Partial<Resource> | null>(null);
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    const [a, r] = await Promise.all([
      supabase.from('articles').select('*').order('created_at', { ascending: false }),
      supabase.from('resources').select('*').order('title'),
    ]);
    setArticles((a.data as Article[]) ?? []);
    setResources((r.data as Resource[]) ?? []);
  };

  useEffect(() => { load(); }, []);

  const uploadImage = async (file: File, onDone: (url: string) => void) => {
    setUploading(true);
    const ext = file.name.split('.').pop() || 'png';
    const path = `content/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const { error } = await supabase.storage.from('media').upload(path, file, { contentType: file.type });
    if (!error) {
      const { data } = supabase.storage.from('media').getPublicUrl(path);
      onDone(data.publicUrl);
    } else if (error.message.includes('not found') || error.message.includes('bucket')) {
      alert('Storage bucket "media" is not created yet. Create a public bucket named "media" in the Supabase storage settings to enable uploads.');
    } else {
      alert(`Upload failed: ${error.message}`);
    }
    setUploading(false);
  };

  const togglePublish = async (a: Article) => {
    const next = a.status === 'published' ? 'draft' : 'published';
    const { error } = await supabase
      .from('articles')
      .update({ status: next, published_at: next === 'published' ? (a.published_at ?? new Date().toISOString()) : a.published_at })
      .eq('id', a.id);
    if (!error) {
      await logAdminAction(next === 'published' ? 'Published article' : 'Unpublished article', 'article', a.id, { title: a.title });
      setArticles((prev) => prev?.map((p) => (p.id === a.id ? { ...p, status: next } : p)) ?? null);
    }
  };

  const removeArticle = async (a: Article) => {
    if (!confirm(`Delete "${a.title}"? This cannot be undone.`)) return;
    await supabase.from('articles').delete().eq('id', a.id);
    await logAdminAction('Deleted article', 'article', a.id, { title: a.title });
    setArticles((prev) => prev?.filter((p) => p.id !== a.id) ?? null);
  };

  const removeResource = async (r: Resource) => {
    if (!confirm(`Delete "${r.title}"? This cannot be undone.`)) return;
    await supabase.from('resources').delete().eq('id', r.id);
    await logAdminAction('Deleted resource', 'resource', r.id, { title: r.title });
    setResources((prev) => prev?.filter((p) => p.id !== r.id) ?? null);
  };

  return (
    <div>
      <AdminPageHeader
        title="Content management"
        description="Create and manage articles, tutorials, courses and resources."
        action={
          <div className="flex gap-2">
            {tab === 'articles' ? (
              <button onClick={() => setEditingArticle({ type: 'article', status: 'draft', tags: [] })} className="btn-primary">
                <Plus className="h-4 w-4" /> New post
              </button>
            ) : (
              <button onClick={() => setEditingResource({ featured: false })} className="btn-primary">
                <Plus className="h-4 w-4" /> New resource
              </button>
            )}
          </div>
        }
      />

      <div className="mb-6 flex gap-2">
        {(['articles', 'resources'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-lg border px-4 py-1.5 text-sm font-medium capitalize ${
              tab === t ? 'border-cyber-500/50 bg-cyber-500/15 text-cyber-400' : 'border-ink-600 text-ink-300'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'articles' ? (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-ink-700 text-left text-xs uppercase tracking-wider text-ink-400">
                <th className="px-5 py-3 font-medium">Title</th>
                <th className="px-5 py-3 font-medium">Type</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Views</th>
                <th className="px-5 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {(articles ?? []).map((a) => (
                <tr key={a.id} className="border-b border-ink-800 last:border-0">
                  <td className="px-5 py-3.5 font-medium text-ink-100">{a.title}</td>
                  <td className="px-5 py-3.5"><span className="badge-cyber capitalize">{a.type}</span></td>
                  <td className="px-5 py-3.5">
                    <button onClick={() => togglePublish(a)} className={a.status === 'published' ? 'badge-success' : 'badge-warning'}>
                      {a.status}
                    </button>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-ink-400">{a.views}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex justify-end gap-1.5">
                      <button onClick={() => setEditingArticle(a)} className="rounded-md p-1.5 text-ink-300 hover:bg-ink-800" title="Edit"><Pencil className="h-4 w-4" /></button>
                      <button onClick={() => removeArticle(a)} className="rounded-md p-1.5 text-danger-400 hover:bg-ink-800" title="Delete"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {articles?.length === 0 && <p className="px-5 py-8 text-center text-sm text-ink-300">No content yet - create the first post.</p>}
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-ink-700 text-left text-xs uppercase tracking-wider text-ink-400">
                <th className="px-5 py-3 font-medium">Title</th>
                <th className="px-5 py-3 font-medium">Category</th>
                <th className="px-5 py-3 font-medium">Featured</th>
                <th className="px-5 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {(resources ?? []).map((r) => (
                <tr key={r.id} className="border-b border-ink-800 last:border-0">
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-ink-100">{r.title}</p>
                    <p className="truncate font-mono text-xs text-ink-400">{r.url}</p>
                  </td>
                  <td className="px-5 py-3.5"><span className="badge-cyber">{r.category ?? '—'}</span></td>
                  <td className="px-5 py-3.5">{r.featured ? <span className="badge-success">featured</span> : <span className="text-xs text-ink-400">—</span>}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex justify-end gap-1.5">
                      <button onClick={() => setEditingResource(r)} className="rounded-md p-1.5 text-ink-300 hover:bg-ink-800" title="Edit"><Pencil className="h-4 w-4" /></button>
                      <button onClick={() => removeResource(r)} className="rounded-md p-1.5 text-danger-400 hover:bg-ink-800" title="Delete"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {resources?.length === 0 && <p className="px-5 py-8 text-center text-sm text-ink-300">No resources yet.</p>}
        </div>
      )}

      {editingArticle && (
        <ArticleEditor
          article={editingArticle}
          uploading={uploading}
          onUpload={uploadImage}
          onClose={() => setEditingArticle(null)}
          onSaved={async () => { setEditingArticle(null); await load(); }}
        />
      )}

      {editingResource && (
        <ResourceEditor
          resource={editingResource}
          onClose={() => setEditingResource(null)}
          onSaved={async () => { setEditingResource(null); await load(); }}
        />
      )}
    </div>
  );
}

function ArticleEditor({
  article, onClose, onSaved, onUpload, uploading,
}: {
  article: Partial<Article>;
  onClose: () => void;
  onSaved: () => Promise<void>;
  onUpload: (file: File, onDone: (url: string) => void) => Promise<void>;
  uploading: boolean;
}) {
  const isNew = !article.id;
  const parsed = useMemo(() => extractAttachmentsFromContent(article.content ?? ''), [article.content]);

  const [form, setForm] = useState({
    title: article.title ?? '',
    slug: article.slug ?? '',
    excerpt: article.excerpt ?? '',
    content: parsed.cleanedContent,
    type: article.type ?? 'article',
    status: article.status ?? 'draft',
    cover_image_url: article.cover_image_url ?? '',
    youtube_url: parsed.youtubeUrl,
    drive_url: parsed.driveUrl,
    telegram_url: parsed.telegramUrl,
    tagsInput: (article.tags ?? []).join(', '),
  });
  const [mobilePane, setMobilePane] = useState<'editor' | 'preview'>('editor');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const ytEmbed = useMemo(() => getYouTubeEmbed(form.youtube_url), [form.youtube_url]);
  const driveEmbed = useMemo(() => getDrivePreview(form.drive_url), [form.drive_url]);
  const tagList = form.tagsInput.split(',').map((t) => t.trim()).filter(Boolean);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    const slug = form.slug.trim() || form.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const mergedContent = buildContentWithAttachments(form.content, {
      youtubeUrl: form.youtube_url,
      driveUrl: form.drive_url,
      telegramUrl: form.telegram_url,
    });

    const payload = {
      title: form.title.trim(),
      slug,
      excerpt: form.excerpt.trim() || null,
      content: mergedContent,
      type: form.type,
      status: form.status,
      cover_image_url: form.cover_image_url || null,
      tags: tagList,
      published_at: form.status === 'published' ? (article.published_at ?? new Date().toISOString()) : null,
    };

    const { error } = isNew
      ? await supabase.from('articles').insert(payload)
      : await supabase.from('articles').update(payload).eq('id', article.id);

    setSaving(false);
    if (error) { setError(error.message); return; }
    await logAdminAction(isNew ? 'Created article' : 'Updated article', 'article', article.id, { title: payload.title });
    await onSaved();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="card flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-ink-800 px-5 py-3.5">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">{isNew ? 'New post' : 'Edit post'}</h2>
            <p className="text-xs text-ink-400">Edit on the left, live course/tutorial preview on the right</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border border-ink-700 bg-ink-950 p-0.5 lg:hidden">
              <button
                type="button"
                onClick={() => setMobilePane('editor')}
                className={`rounded-md px-3 py-1 text-xs ${mobilePane === 'editor' ? 'bg-cyber-500 font-semibold text-ink-950' : 'text-ink-300'}`}
              >
                Editor
              </button>
              <button
                type="button"
                onClick={() => setMobilePane('preview')}
                className={`rounded-md px-3 py-1 text-xs ${mobilePane === 'preview' ? 'bg-cyber-500 font-semibold text-ink-950' : 'text-ink-300'}`}
              >
                Preview
              </button>
            </div>
            <button type="button" onClick={onClose} className="rounded-md p-1.5 text-ink-300 hover:bg-ink-800">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="grid min-h-0 flex-1 lg:grid-cols-2">
          {/* Left: Form */}
          <div className={`space-y-4 overflow-y-auto border-r border-ink-800 p-5 ${mobilePane === 'preview' ? 'hidden lg:block' : ''}`}>
            <div>
              <label className="label">Title</label>
              <input required className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Slug (optional)</label>
                <input className="input" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="auto-generated" />
              </div>
              <div>
                <label className="label">Type</label>
                <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as Article['type'] })}>
                  <option value="article">Article</option>
                  <option value="tutorial">Tutorial</option>
                  <option value="course">Course</option>
                </select>
              </div>
            </div>

            <div>
              <label className="label">Excerpt</label>
              <textarea rows={2} className="input resize-y" value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="label">YouTube URL</label>
                <input className="input text-xs" value={form.youtube_url} onChange={(e) => setForm({ ...form, youtube_url: e.target.value })} placeholder="https://youtu.be/..." />
              </div>
              <div>
                <label className="label">Drive URL</label>
                <input className="input text-xs" value={form.drive_url} onChange={(e) => setForm({ ...form, drive_url: e.target.value })} placeholder="https://drive.google.com/..." />
              </div>
              <div>
                <label className="label">Telegram ZIP URL</label>
                <input className="input text-xs" value={form.telegram_url} onChange={(e) => setForm({ ...form, telegram_url: e.target.value })} placeholder="https://t.me/..." />
              </div>
            </div>

            <div>
              <label className="label">Content (Markdown: ## heading, **bold**, `code`, - lists)</label>
              <textarea rows={10} required className="input resize-y font-mono text-xs" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
            </div>

            <div>
              <label className="label">Tags (comma separated)</label>
              <input className="input" value={form.tagsInput} onChange={(e) => setForm({ ...form, tagsInput: e.target.value })} placeholder="security, osint" />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Status</label>
                <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Article['status'] })}>
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
              </div>
              <div>
                <label className="label">Cover image</label>
                <div className="flex gap-2">
                  <input className="input flex-1" value={form.cover_image_url} onChange={(e) => setForm({ ...form, cover_image_url: e.target.value })} placeholder="https://... or upload" />
                  <label className="btn-secondary shrink-0 cursor-pointer">
                    {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) onUpload(f, (url) => setForm((prev) => ({ ...prev, cover_image_url: url })));
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Live Preview */}
          <div className={`space-y-4 overflow-y-auto bg-ink-950/60 p-5 ${mobilePane === 'editor' ? 'hidden lg:block' : ''}`}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-wider text-cyber-400">
                Preview · {form.type}
              </span>
              <span className={form.status === 'published' ? 'badge-success' : 'badge-warning'}>
                {form.status}
              </span>
            </div>

            <div className="card space-y-4 p-4">
              {ytEmbed ? (
                <div className="aspect-video overflow-hidden rounded-xl border border-ink-800 bg-black">
                  <iframe
                    src={ytEmbed}
                    title={form.title || 'YouTube preview'}
                    className="h-full w-full"
                    allowFullScreen
                  />
                </div>
              ) : form.cover_image_url ? (
                <img
                  src={form.cover_image_url}
                  alt={form.title || 'Cover'}
                  className="aspect-video w-full rounded-xl object-cover"
                />
              ) : (
                <div className="flex aspect-video items-center justify-center rounded-xl border border-dashed border-ink-700 text-xs text-ink-400">
                  <PlaySquare className="mr-2 h-4 w-4" /> YouTube embed ya cover image yahan dikhega
                </div>
              )}

              <div>
                <h3 className="font-display text-xl font-semibold text-white">
                  {form.title || 'Untitled post'}
                </h3>
                {form.excerpt && <p className="mt-1 text-sm text-ink-300">{form.excerpt}</p>}
              </div>

              {tagList.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {tagList.map((tag) => (
                    <span key={tag} className="badge-cyber">#{tag}</span>
                  ))}
                </div>
              )}

              {(form.drive_url || form.telegram_url) && (
                <div className="flex flex-wrap gap-2">
                  {form.drive_url && (
                    <a href={form.drive_url} target="_blank" rel="noopener noreferrer" className="btn-secondary text-xs">
                      <FolderKanban className="h-3.5 w-3.5" /> Drive notes <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {form.telegram_url && (
                    <a href={form.telegram_url} target="_blank" rel="noopener noreferrer" className="btn-primary text-xs">
                      <FileArchive className="h-3.5 w-3.5" /> Telegram ZIP <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              )}

              {driveEmbed && (
                <div className="overflow-hidden rounded-xl border border-ink-800">
                  <iframe src={driveEmbed} title="Drive preview" className="h-52 w-full" />
                </div>
              )}

              <div className="space-y-1.5 border-t border-ink-800 pt-3">
                {renderSimpleMarkdown(form.content)}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-ink-800 bg-ink-900 px-5 py-3">
          <div className="text-sm text-danger-400">{error}</div>
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

function ResourceEditor({ resource, onClose, onSaved }: { resource: Partial<Resource>; onClose: () => void; onSaved: () => Promise<void> }) {
  const isNew = !resource.id;
  const [form, setForm] = useState({
    title: resource.title ?? '',
    description: resource.description ?? '',
    url: resource.url ?? '',
    category: resource.category ?? '',
    featured: resource.featured ?? false,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    const slug = resource.slug ?? form.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const payload = {
      title: form.title.trim(),
      slug,
      description: form.description.trim() || null,
      url: form.url.trim(),
      category: form.category.trim() || null,
      featured: form.featured,
    };
    const { error } = isNew
      ? await supabase.from('resources').insert(payload)
      : await supabase.from('resources').update(payload).eq('id', resource.id);
    setSaving(false);
    if (error) { setError(error.message); return; }
    await logAdminAction(isNew ? 'Created resource' : 'Updated resource', 'resource', resource.id, { title: payload.title });
    await onSaved();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="card w-full max-w-lg space-y-5 p-6 sm:p-8">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-white">{isNew ? 'New resource' : 'Edit resource'}</h2>
          <button type="button" onClick={onClose} className="rounded-md p-1.5 text-ink-300 hover:bg-ink-800"><X className="h-5 w-5" /></button>
        </div>
        <div>
          <label className="label">Title</label>
          <input required className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </div>
        <div>
          <label className="label">URL</label>
          <input required type="url" className="input" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://..." />
        </div>
        <div>
          <label className="label">Description</label>
          <textarea rows={3} className="input resize-y" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="label">Category</label>
            <input className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="OSINT, Web Security..." />
          </div>
          <label className="flex items-end gap-3 pb-2.5">
            <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} className="h-4 w-4 accent-cyan-500" />
            <span className="text-sm text-ink-200">Featured on homepage</span>
          </label>
        </div>
        {error && <p className="text-sm text-danger-400">{error}</p>}
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={saving} className="btn-primary">{saving && <Loader2 className="h-4 w-4 animate-spin" />} Save</button>
        </div>
      </form>
    </div>
  );
}
