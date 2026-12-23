import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BookOpen, Calendar, Tag } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useSeo } from '@/hooks/useSeo';
import { useAuth } from '@/context/AuthContext';
import { PageHero, Spinner, EmptyState } from '@/components/ui';
import type { Article } from '@/lib/types';

export function BlogPage() {
  useSeo({
    title: 'Blog & Articles',
    description: 'Cybersecurity articles, threat analysis, ethical hacking guides and OSINT techniques from the XENOPIAS team.',
  });

  const [articles, setArticles] = useState<Article[] | null>(null);
  const [tag, setTag] = useState<string | null>(null);
  const { session } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('articles')
        .select('id,title,slug,excerpt,tags,type,published_at,views')
        .eq('status', 'published')
        .order('published_at', { ascending: false });
      setArticles((data as Article[]) ?? []);
    })();
  }, []);

  const allTags = Array.from(new Set((articles ?? []).flatMap((a) => a.tags))).slice(0, 12);
  const filtered = tag ? (articles ?? []).filter((a) => a.tags.includes(tag)) : articles ?? [];

  return (
    <div>
      <PageHero
        kicker="Intelligence"
        title="Blog & Articles"
        description="Analysis, guides and techniques from the XENOPIAS team - signal over noise."
      />

      <section className="py-12 sm:py-16">
        <div className="container-x">
          {allTags.length > 0 && (
            <div className="mb-8 flex flex-wrap gap-2">
              <button
                onClick={() => setTag(null)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  !tag ? 'border-cyber-500/50 bg-cyber-500/15 text-cyber-400' : 'border-ink-600 text-ink-300 hover:text-white'
                }`}
              >
                All
              </button>
              {allTags.map((t) => (
                <button
                  key={t}
                  onClick={() => setTag(t === tag ? null : t)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    tag === t ? 'border-cyber-500/50 bg-cyber-500/15 text-cyber-400' : 'border-ink-600 text-ink-300 hover:text-white'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          )}

          {articles === null ? (
            <Spinner label="Loading articles..." />
          ) : filtered.length === 0 ? (
            <EmptyState title="No articles yet" description="Check back soon - new content is on the way." />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((a) => (
                <Link key={a.id} to={`/blog/${a.slug}`} className="card card-hover flex flex-col p-6">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-mono text-xs text-ink-400">
                      <Calendar className="h-3.5 w-3.5" />
                      {a.published_at ? new Date(a.published_at).toLocaleDateString() : ''}
                    </span>
                    <span className="badge-cyber capitalize">{a.type}</span>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-semibold leading-snug text-white">{a.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-300">{a.excerpt}</p>
                  <div className="mt-4 flex items-center gap-2">
                    <Tag className="h-3.5 w-3.5 text-ink-400" />
                    <span className="font-mono text-xs text-ink-400">{a.tags.join(' · ') || 'general'}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function renderMarkdown(md: string) {
  // Minimal, safe markdown: headings, bold, code, lists, paragraphs.
  const lines = md.split('\n');
  const out: React.ReactNode[] = [];
  let listBuffer: string[] = [];

  const flushList = (key: string) => {
    if (listBuffer.length > 0) {
      out.push(
        <ul key={key} className="my-4 space-y-2 pl-5">
          {listBuffer.map((item, i) => (
            <li key={i} className="list-disc text-ink-200">{renderInline(item)}</li>
          ))}
        </ul>
      );
      listBuffer = [];
    }
  };

  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('- ')) {
      listBuffer.push(trimmed.slice(2));
      return;
    }
    flushList(`list-${idx}`);
    if (!trimmed) return;
    if (trimmed.startsWith('### ')) {
      out.push(<h3 key={idx} className="mt-8 font-display text-xl font-semibold text-white">{renderInline(trimmed.slice(4))}</h3>);
    } else if (trimmed.startsWith('## ')) {
      out.push(<h2 key={idx} className="mt-10 font-display text-2xl font-bold text-white">{renderInline(trimmed.slice(3))}</h2>);
    } else if (/^\d+\.\s/.test(trimmed)) {
      out.push(<p key={idx} className="my-2 pl-5 text-ink-200">{renderInline(trimmed)}</p>);
    } else {
      out.push(<p key={idx} className="my-4 leading-relaxed text-ink-200">{renderInline(trimmed)}</p>);
    }
  });
  flushList('list-end');
  return out;
}

function renderInline(text: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) parts.push(text.slice(lastIndex, match.index));
    const token = match[0];
    if (token.startsWith('**')) {
      parts.push(<strong key={key++} className="font-semibold text-white">{token.slice(2, -2)}</strong>);
    } else {
      parts.push(<code key={key++} className="rounded bg-ink-800 px-1.5 py-0.5 font-mono text-xs text-cyber-400">{token.slice(1, -1)}</code>);
    }
    lastIndex = match.index + token.length;
  }
  if (lastIndex < text.length) parts.push(text.slice(lastIndex));
  return <>{parts}</>;
}

export function ArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const [article, setArticle] = useState<Article | null>(null);
  const [loading, setLoading] = useState(true);
  const { session } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from('articles')
        .select('*')
        .eq('slug', slug ?? '')
        .maybeSingle();
      if (error || !data || (data as Article).status !== 'published') {
        navigate('/blog');
        return;
      }
      setArticle(data as Article);
      setLoading(false);
      if (session) {
        await supabase
          .from('article_views')
          .upsert({ article_id: (data as Article).id }, { onConflict: 'user_id,article_id' });
      }
    })();
  }, [slug, session, navigate]);

  useSeo({ title: article?.title ?? 'Article', description: article?.excerpt ?? '' });

  if (loading) return <div className="min-h-screen bg-ink-900"><Spinner label="Loading article..." /></div>;
  if (!article) return null;

  return (
    <div>
      <section className="relative border-b border-ink-700/60 bg-ink-900 py-14">
        <div className="pointer-events-none absolute inset-0 opacity-[0.1]" style={{
          backgroundImage: 'linear-gradient(rgba(34,211,238,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,0.4) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          maskImage: 'radial-gradient(ellipse at top, black 20%, transparent 70%)',
        }} />
        <div className="container-x relative max-w-3xl">
          <button onClick={() => navigate('/blog')} className="mb-6 text-sm text-ink-300 hover:text-cyber-400">
            ← Back to blog
          </button>
          <div className="flex items-center gap-3">
            <span className="badge-cyber capitalize">{article.type}</span>
            <span className="flex items-center gap-1.5 font-mono text-xs text-ink-400">
              <Calendar className="h-3.5 w-3.5" />
              {article.published_at ? new Date(article.published_at).toLocaleDateString() : ''}
            </span>
          </div>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">{article.title}</h1>
          {article.excerpt && <p className="mt-4 text-lg text-ink-300">{article.excerpt}</p>}
        </div>
      </section>

      <section className="py-10">
        <div className="container-x max-w-3xl">
          <article className="prose-invert">{renderMarkdown(article.content ?? '')}</article>
        </div>
      </section>
    </div>
  );
}

