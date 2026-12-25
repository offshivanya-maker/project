import { useMemo, useState } from 'react';
import { X, ExternalLink, FileArchive, FolderKanban, PlaySquare } from 'lucide-react';

type PostType = 'article' | 'tutorial' | 'course';
type PostStatus = 'draft' | 'published';

export type PostDraft = {
  title: string;
  slug: string;
  type: PostType;
  excerpt: string;
  content: string;
  tags: string;
  status: PostStatus;
  coverImage: string;
  youtubeUrl: string;
  driveUrl: string;
  telegramUrl: string;
};

function getYouTubeEmbed(url: string) {
  const match = url.trim().match(/(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{11})/);
  return match ? `https://www.youtube-nocookie.com/embed/${match[1]}` : null;
}

function getDrivePreview(url: string) {
  const clean = url.trim();
  const fileMatch = clean.match(/drive\.google\.com\/file\/d\/([^/]+)/);
  if (fileMatch) return `https://drive.google.com/file/d/${fileMatch[1]}/preview`;
  return null;
}

export function PostEditorModal({
  initial,
  onClose,
  onSave,
}: {
  initial?: Partial<PostDraft>;
  onClose: () => void;
  onSave: (draft: PostDraft) => Promise<void> | void;
}) {
  const [form, setForm] = useState<PostDraft>({
    title: initial?.title ?? '',
    slug: initial?.slug ?? '',
    type: initial?.type ?? 'course',
    excerpt: initial?.excerpt ?? '',
    content: initial?.content ?? '',
    tags: initial?.tags ?? 'cybersecurity, osint',
    status: initial?.status ?? 'draft',
    coverImage: initial?.coverImage ?? '',
    youtubeUrl: initial?.youtubeUrl ?? '',
    driveUrl: initial?.driveUrl ?? '',
    telegramUrl: initial?.telegramUrl ?? '',
  });

  const [mobileTab, setMobileTab] = useState<'edit' | 'preview'>('edit');
  const [saving, setSaving] = useState(false);

  const ytEmbed = useMemo(() => getYouTubeEmbed(form.youtubeUrl), [form.youtubeUrl]);
  const driveEmbed = useMemo(() => getDrivePreview(form.driveUrl), [form.driveUrl]);
  const tagList = form.tags
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  function setField<K extends keyof PostDraft>(key: K, value: PostDraft[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      await onSave(form);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-ink-700 bg-ink-900 text-ink-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-ink-800 px-5 py-3.5">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">New post</h2>
            <p className="text-xs text-ink-400">Left side edit, right side live preview</p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border border-ink-700 bg-ink-950 p-0.5 lg:hidden">
              <button
                type="button"
                onClick={() => setMobileTab('edit')}
                className={`rounded-md px-3 py-1 text-xs ${mobileTab === 'edit' ? 'bg-cyber-500 text-ink-950 font-semibold' : 'text-ink-300'}`}
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => setMobileTab('preview')}
                className={`rounded-md px-3 py-1 text-xs ${mobileTab === 'preview' ? 'bg-cyber-500 text-ink-950 font-semibold' : 'text-ink-300'}`}
              >
                Preview
              </button>
            </div>
            <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-800 hover:text-white">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Split Body */}
        <form onSubmit={handleSubmit} className="grid min-h-0 flex-1 lg:grid-cols-2">
          {/* Editor */}
          <div className={`space-y-4 overflow-y-auto border-r border-ink-800 p-5 ${mobileTab === 'preview' ? 'hidden lg:block' : ''}`}>
            <div>
              <label className="mb-1 block text-xs text-ink-300">Title</label>
              <input
                value={form.title}
                onChange={(e) => setField('title', e.target.value)}
                placeholder="OSINT Fundamentals Course"
                className="w-full rounded-lg border border-ink-700 bg-ink-950 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-ink-300">Slug (optional)</label>
                <input
                  value={form.slug}
                  onChange={(e) => setField('slug', e.target.value)}
                  placeholder="auto-generated"
                  className="w-full rounded-lg border border-ink-700 bg-ink-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-300">Type</label>
                <select
                  value={form.type}
                  onChange={(e) => setField('type', e.target.value as PostType)}
                  className="w-full rounded-lg border border-cyber-500/60 bg-ink-950 px-3 py-2 text-sm text-white"
                >
                  <option value="article">Article</option>
                  <option value="tutorial">Tutorial</option>
                  <option value="course">Course</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-ink-300">Excerpt</label>
              <textarea
                rows={2}
                value={form.excerpt}
                onChange={(e) => setField('excerpt', e.target.value)}
                className="w-full rounded-lg border border-ink-700 bg-ink-950 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs text-ink-300">YouTube URL</label>
                <input
                  value={form.youtubeUrl}
                  onChange={(e) => setField('youtubeUrl', e.target.value)}
                  placeholder="https://youtu.be/..."
                  className="w-full rounded-lg border border-ink-700 bg-ink-950 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-300">Drive URL</label>
                <input
                  value={form.driveUrl}
                  onChange={(e) => setField('driveUrl', e.target.value)}
                  placeholder="https://drive.google.com/..."
                  className="w-full rounded-lg border border-ink-700 bg-ink-950 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-300">Telegram ZIP URL</label>
                <input
                  value={form.telegramUrl}
                  onChange={(e) => setField('telegramUrl', e.target.value)}
                  placeholder="https://t.me/..."
                  className="w-full rounded-lg border border-ink-700 bg-ink-950 px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-ink-300">Content (Markdown)</label>
              <textarea
                rows={7}
                value={form.content}
                onChange={(e) => setField('content', e.target.value)}
                className="w-full rounded-lg border border-ink-700 bg-ink-950 px-3 py-2 font-mono text-xs text-white"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs text-ink-300">Tags</label>
                <input
                  value={form.tags}
                  onChange={(e) => setField('tags', e.target.value)}
                  className="w-full rounded-lg border border-ink-700 bg-ink-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-300">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setField('status', e.target.value as PostStatus)}
                  className="w-full rounded-lg border border-ink-700 bg-ink-950 px-3 py-2 text-sm text-white"
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-300">Cover image URL</label>
                <input
                  value={form.coverImage}
                  onChange={(e) => setField('coverImage', e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-lg border border-ink-700 bg-ink-950 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>
          </div>

          {/* Live Preview */}
          <div className={`space-y-4 overflow-y-auto bg-ink-950/60 p-5 ${mobileTab === 'edit' ? 'hidden lg:block' : ''}`}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-wider text-cyber-400">
                Live Preview · {form.type}
              </span>
              <span className="rounded bg-ink-800 px-2 py-0.5 text-xs text-ink-300">
                {form.status}
              </span>
            </div>

            <div className="card space-y-4 p-4">
              {ytEmbed ? (
                <div className="aspect-video overflow-hidden rounded-xl border border-ink-800 bg-black">
                  <iframe
                    src={ytEmbed}
                    title={form.title || 'Preview'}
                    className="h-full w-full"
                    allowFullScreen
                  />
                </div>
              ) : form.coverImage ? (
                <img
                  src={form.coverImage}
                  alt={form.title || 'Cover'}
                  className="aspect-video w-full rounded-xl object-cover"
                />
              ) : (
                <div className="flex aspect-video items-center justify-center rounded-xl border border-dashed border-ink-700 text-xs text-ink-400">
                  <PlaySquare className="mr-2 h-4 w-4" /> YouTube embed ya cover yahan dikhega
                </div>
              )}

              <div>
                <h3 className="font-display text-xl font-semibold text-white">
                  {form.title || 'Untitled post'}
                </h3>
                {form.excerpt && (
                  <p className="mt-1 text-sm text-ink-300">{form.excerpt}</p>
                )}
              </div>

              {tagList.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {tagList.map((tag) => (
                    <span key={tag} className="rounded bg-cyber-500/10 px-2 py-0.5 font-mono text-xs text-cyber-400">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {form.driveUrl && (
                  <a
                    href={form.driveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-ink-700 bg-ink-900 px-3 py-1.5 text-xs text-ink-200 hover:text-white"
                  >
                    <FolderKanban className="h-3.5 w-3.5" /> Drive notes <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {form.telegramUrl && (
                  <a
                    href={form.telegramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-cyber-500 px-3 py-1.5 text-xs font-semibold text-ink-950"
                  >
                    <FileArchive className="h-3.5 w-3.5" /> Telegram ZIP <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              {driveEmbed && (
                <div className="overflow-hidden rounded-xl border border-ink-800">
                  <iframe src={driveEmbed} title="Drive preview" className="h-56 w-full" />
                </div>
              )}

              {form.content && (
                <pre className="whitespace-pre-wrap rounded-xl border border-ink-800 bg-ink-900/70 p-3 font-sans text-sm leading-relaxed text-ink-200">
                  {form.content}
                </pre>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="col-span-full flex items-center justify-end gap-2.5 border-t border-ink-800 bg-ink-900 px-5 py-3">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
