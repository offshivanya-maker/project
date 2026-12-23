import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, BookOpen, Clock, ArrowRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useSeo } from '@/hooks/useSeo';
import { PageHero, Spinner, EmptyState } from '@/components/ui';
import type { Article } from '@/lib/types';

export function CoursesPage() {
  useSeo({
    title: 'Courses & Tutorials',
    description: 'Structured cybersecurity courses and step-by-step tutorials: from security fundamentals to advanced OSINT and hacking labs.',
  });

  const [items, setItems] = useState<Article[] | null>(null);
  const [tab, setTab] = useState<'course' | 'tutorial'>('course');

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('articles')
        .select('id,title,slug,excerpt,tags,type,published_at')
        .eq('status', 'published')
        .in('type', ['course', 'tutorial'])
        .order('published_at', { ascending: false });
      setItems((data as Article[]) ?? []);
    })();
  }, []);

  const filtered = (items ?? []).filter((i) => i.type === tab);

  return (
    <div>
      <PageHero
        kicker="Learning"
        title="Courses & Tutorials"
        description="Structured learning paths and hands-on tutorials - go from fundamentals to advanced practice."
      />

      <section className="py-12 sm:py-16">
        <div className="container-x">
          <div className="mb-8 flex gap-2">
            {(['course', 'tutorial'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`rounded-lg px-4 py-2 text-sm font-medium capitalize transition-colors ${
                  tab === t ? 'bg-cyber-500/15 text-cyber-400 border border-cyber-500/40' : 'text-ink-300 border border-ink-600 hover:text-white'
                }`}
              >
                {t}s
              </button>
            ))}
          </div>

          {items === null ? (
            <Spinner label="Loading content..." />
          ) : filtered.length === 0 ? (
            <EmptyState
              title={`No ${tab}s published yet`}
              description="New courses and tutorials are added regularly - follow the Telegram channel for release announcements."
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((c) => (
                <Link key={c.id} to={`/blog/${c.slug}`} className="card card-hover flex flex-col p-6">
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-cyber-500/30 bg-cyber-500/10">
                      {c.type === 'course' ? <GraduationCap className="h-5 w-5 text-cyber-400" /> : <BookOpen className="h-5 w-5 text-cyber-400" />}
                    </span>
                    <span className="badge-cyber capitalize">{c.type}</span>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-semibold text-white">{c.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-300">{c.excerpt}</p>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="flex items-center gap-1 font-mono text-xs text-ink-400">
                      <Clock className="h-3.5 w-3.5" />
                      {c.published_at ? new Date(c.published_at).toLocaleDateString() : 'Draft'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-sm font-medium text-cyber-400">
                      Open <ArrowRight className="h-3.5 w-3.5" />
                    </span>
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
