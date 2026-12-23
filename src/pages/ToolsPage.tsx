import { useEffect, useMemo, useState } from 'react';
import { ExternalLink, Search, Bookmark, BookmarkCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useSeo } from '@/hooks/useSeo';
import { useAuth } from '@/context/AuthContext';
import { PageHero, Spinner, EmptyState } from '@/components/ui';
import type { Resource } from '@/lib/types';

export function ToolsPage() {
  useSeo({
    title: 'Tools & Resources',
    description: 'A curated directory of cybersecurity tools, platforms and learning resources reviewed by the XENOPIAS team.',
  });

  const { session } = useAuth();
  const [resources, setResources] = useState<Resource[] | null>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [saved, setSaved] = useState<Set<string>>(new Set());

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('resources').select('*').order('title');
      setResources((data as Resource[]) ?? []);
    })();
  }, []);

  useEffect(() => {
    if (!session) return;
    (async () => {
      const { data } = await supabase.from('saved_resources').select('resource_id');
      if (data) setSaved(new Set(data.map((r) => r.resource_id as string)));
    })();
  }, [session]);

  const categories = useMemo(() => {
    if (!resources) return [];
    return ['All', ...Array.from(new Set(resources.map((r) => r.category).filter(Boolean) as string[]))];
  }, [resources]);

  const filtered = useMemo(() => {
    if (!resources) return [];
    return resources.filter((r) => {
      const matchCat = category === 'All' || r.category === category;
      const q = query.toLowerCase();
      const matchQ = !q || r.title.toLowerCase().includes(q) || (r.description ?? '').toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [resources, query, category]);

  const toggleSave = async (resourceId: string) => {
    if (!session) return;
    if (saved.has(resourceId)) {
      setSaved((prev) => {
        const next = new Set(prev);
        next.delete(resourceId);
        return next;
      });
      await supabase.from('saved_resources').delete().eq('resource_id', resourceId).eq('user_id', (await supabase.auth.getUser()).data.user?.id ?? '');
    } else {
      setSaved((prev) => new Set(prev).add(resourceId));
      await supabase.from('saved_resources').insert({ resource_id: resourceId });
    }
  };

  return (
    <div>
      <PageHero
        kicker="Arsenal"
        title="Tools & Resources"
        description="A curated, growing directory of platforms, utilities and references the community relies on."
      />

      <section className="py-12 sm:py-16">
        <div className="container-x">
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <input
                className="input pl-9"
                placeholder="Search tools..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    category === c
                      ? 'border-cyber-500/50 bg-cyber-500/15 text-cyber-400'
                      : 'border-ink-600 text-ink-300 hover:border-cyber-500/40 hover:text-cyber-400'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {resources === null ? (
            <Spinner label="Loading resources..." />
          ) : filtered.length === 0 ? (
            <EmptyState title="No resources found" description="Try a different search term or category." />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((r) => (
                <div key={r.id} className="card card-hover flex flex-col p-6">
                  <div className="flex items-start justify-between gap-3">
                    <span className="badge-cyber">{r.category ?? 'Tool'}</span>
                    {session && (
                      <button
                        onClick={() => toggleSave(r.id)}
                        title={saved.has(r.id) ? 'Saved' : 'Save to dashboard'}
                        className="text-ink-300 transition-colors hover:text-cyber-400"
                      >
                        {saved.has(r.id) ? <BookmarkCheck className="h-5 w-5 text-cyber-400" /> : <Bookmark className="h-5 w-5" />}
                      </button>
                    )}
                  </div>
                  <h3 className="mt-4 font-display text-lg font-semibold text-white">{r.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-300">{r.description}</p>
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-cyber-400 hover:underline"
                  >
                    Visit <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
