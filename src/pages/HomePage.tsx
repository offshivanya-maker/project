import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Shield, Lock, Radar, Terminal, Bug, Network, Eye, Server,
  ArrowRight, Send, Users, BookOpen, Wrench, Newspaper, CheckCircle2,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useSeo } from '@/hooks/useSeo';
import { SectionHeading, FeatureCard, CtaLink } from '@/components/ui';
import type { Article, Resource, TelegramBot } from '@/lib/types';

const categories = [
  { icon: Shield, title: 'Cybersecurity', description: 'Defense fundamentals, hardening guides, threat awareness and secure practices.', to: '/cybersecurity' },
  { icon: Bug, title: 'Ethical Hacking', description: 'Penetration testing methodology, lab walkthroughs and CTF preparation.', to: '/ethical-hacking' },
  { icon: Radar, title: 'OSINT', description: 'Open-source intelligence techniques, tooling and investigation workflows.', to: '/osint' },
  { icon: Lock, title: 'Digital Privacy', description: 'Anonymity, encryption and protecting your digital footprint.', to: '/cybersecurity' },
  { icon: Terminal, title: 'Tools & Scripts', description: 'A curated arsenal of utilities, frameworks and community tooling.', to: '/tools' },
  { icon: Network, title: 'Community', description: 'Telegram ecosystem, discussions, events and team activities.', to: '/community' },
];

const heroStats = [
  { value: '24/7', label: 'Threat monitoring' },
  { value: '100+', label: 'Learning resources' },
  { value: '2', label: 'Official Telegram hubs' },
  { value: '100%', label: 'Ethics-first' },
];

export function HomePage() {
  useSeo({
    title: 'Explore. Learn. Secure. Innovate. | XENOPIAS Cybersecurity & OSINT',
    description:
      'XENOPIAS is an ethics-first cybersecurity platform for ethical hacking, OSINT labs, practical courses, curated tools, and an active Telegram community.',
  });

  const [articles, setArticles] = useState<Article[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [bots, setBots] = useState<TelegramBot[]>([]);

  useEffect(() => {
    (async () => {
      const [a, r, b] = await Promise.all([
        supabase.from('articles').select('id,title,slug,excerpt,published_at,type').eq('status', 'published').order('published_at', { ascending: false }).limit(3),
        supabase.from('resources').select('*').eq('featured', true).limit(6),
        supabase.from('telegram_bots').select('*').eq('enabled', true).limit(3),
      ]);
      if (a.data) setArticles(a.data as Article[]);
      if (r.data) setResources(r.data as Resource[]);
      if (b.data) setBots(b.data as TelegramBot[]);
    })();
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.12] animate-grid-move"
          style={{
            backgroundImage:
              'linear-gradient(rgba(34,211,238,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,0.5) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
        <div className="pointer-events-none absolute -top-40 left-1/2 h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-cyber-500/10 blur-[120px]" />

        <div className="container-x relative flex flex-col items-center py-24 text-center sm:py-32 lg:py-36">
          <span className="badge-cyber animate-fade-in">
            <span className="h-1.5 w-1.5 rounded-full bg-cyber-400 animate-pulse-glow" />
            Premium Cybersecurity Ecosystem
          </span>
          <h1 className="mt-6 max-w-4xl font-display text-4xl font-bold leading-[1.15] tracking-tight text-white sm:text-6xl lg:text-7xl animate-fade-up">
            Explore. Learn. <span className="text-gradient glow-text">Secure.</span> Innovate.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-300 animate-fade-up">
            XENOPIAS is a cybersecurity learning community and platform covering ethical hacking,
            OSINT and digital defense — with a curated tool arsenal, structured courses and an
            active Telegram ecosystem.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row animate-fade-up">
            <CtaLink to="/signup">Get Started</CtaLink>
            <CtaLink to="/tools" variant="secondary">Explore Resources</CtaLink>
          </div>

          <div className="mt-16 grid w-full max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4">
            {heroStats.map((s) => (
              <div key={s.label} className="card p-4">
                <p className="font-display text-2xl font-bold text-cyber-400">{s.value}</p>
                <p className="mt-1 text-xs text-ink-300">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About */}
      <section className="border-y border-ink-700/60 bg-ink-850/50 py-20">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.25em] text-cyber-400">About XENOPIAS</p>
            <h2 className="section-title mt-3 text-left">A complete cybersecurity ecosystem, not just a website</h2>
            <p className="mt-4 leading-relaxed text-ink-300">
              XENOPIAS brings together structured learning, practical tooling and a real community.
              Whether you are defending a network, learning penetration testing or investigating
              open sources, you get guided paths, curated resources and direct access to
              practitioners on Telegram.
            </p>
            <ul className="mt-6 space-y-3">
              {[
                'Ethics-first approach to offensive security education',
                'Curated tools and resources, reviewed by the team',
                'Active Telegram channel and community group',
                'Free accounts with personal dashboards',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-ink-200">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyber-400" />
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-8">
              <CtaLink to="/about" variant="secondary">Learn more about us</CtaLink>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { icon: Eye, label: 'Threat Awareness', desc: 'Stay ahead of adversaries with practical defense content.' },
              { icon: Server, label: 'Hands-on Labs', desc: 'Learn by doing with guided practical exercises.' },
              { icon: Newspaper, label: 'Curated Intel', desc: 'Articles and tutorials, filtered for signal over noise.' },
              { icon: Users, label: 'Real Community', desc: 'Thousands of peers on Telegram, not ghosts.' },
            ].map((f) => (
              <div key={f.label} className="card p-5">
                <f.icon className="h-6 w-6 text-cyber-400" />
                <h3 className="mt-3 font-display font-semibold text-white">{f.label}</h3>
                <p className="mt-1.5 text-sm text-ink-300">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-20">
        <div className="container-x">
          <SectionHeading
            kicker="Focus Areas"
            title="Cybersecurity categories"
            description="Six core disciplines, each with dedicated content, resources and community discussion."
          />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((c) => (
              <Link key={c.title} to={c.to} className="card card-hover group p-6">
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-cyber-500/30 bg-cyber-500/10">
                    <c.icon className="h-5 w-5 text-cyber-400" />
                  </span>
                  <ArrowRight className="h-4 w-4 text-ink-400 transition-transform group-hover:translate-x-1 group-hover:text-cyber-400" />
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-white">{c.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-300">{c.description}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured tools */}
      <section className="border-y border-ink-700/60 bg-ink-850/50 py-20">
        <div className="container-x">
          <SectionHeading
            kicker="Arsenal"
            title="Featured tools and resources"
            description="Hand-picked platforms and utilities the community actually uses."
          />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {resources.length === 0
              ? Array.from({ length: 3 }).map((_, i) => <div key={i} className="card h-36 animate-pulse" />)
              : resources.map((r) => (
                  <a key={r.id} href={r.url} target="_blank" rel="noopener noreferrer" className="card card-hover flex flex-col p-6">
                    <div className="flex items-center justify-between">
                      <Wrench className="h-5 w-5 text-cyber-400" />
                      <span className="badge-cyber">{r.category ?? 'Tool'}</span>
                    </div>
                    <h3 className="mt-4 font-display font-semibold text-white">{r.title}</h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-300">{r.description}</p>
                  </a>
                ))}
          </div>
          <div className="mt-10 text-center">
            <CtaLink to="/tools" variant="secondary">Browse all tools</CtaLink>
          </div>
        </div>
      </section>

      {/* Latest articles */}
      <section className="py-20">
        <div className="container-x">
          <SectionHeading kicker="Intelligence" title="Latest articles and tutorials" />
          <div className="mt-12 grid gap-5 lg:grid-cols-3">
            {articles.length === 0
              ? Array.from({ length: 3 }).map((_, i) => <div key={i} className="card h-44 animate-pulse" />)
              : articles.map((a) => (
                  <Link key={a.id} to={`/blog/${a.slug}`} className="card card-hover flex flex-col p-6">
                    <div className="flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-cyber-400" />
                      <span className="badge-cyber capitalize">{a.type}</span>
                    </div>
                    <h3 className="mt-4 font-display text-lg font-semibold text-white">{a.title}</h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-300">{a.excerpt}</p>
                    <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-cyber-400">
                      Read <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </Link>
                ))}
          </div>
          <div className="mt-10 text-center">
            <CtaLink to="/blog" variant="secondary">All articles</CtaLink>
          </div>
        </div>
      </section>

      {/* Telegram showcase */}
      <section className="border-y border-ink-700/60 bg-ink-850/50 py-20">
        <div className="container-x">
          <SectionHeading
            kicker="Telegram Ecosystem"
            title="Join the community on Telegram"
            description="News, releases and discussion - directly in your messenger."
          />
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            <a href="https://t.me/xenopias" target="_blank" rel="noopener noreferrer" className="card card-hover p-6">
              <Send className="h-6 w-6 text-cyber-400" />
              <h3 className="mt-4 font-display font-semibold text-white">Main Channel</h3>
              <p className="mt-2 text-sm text-ink-300">Official broadcast: security news, tool releases and announcements.</p>
              <span className="mt-4 inline-block text-sm font-medium text-cyber-400">t.me/xenopias</span>
            </a>
            <a href="https://t.me/xenopias_group" target="_blank" rel="noopener noreferrer" className="card card-hover p-6">
              <Users className="h-6 w-6 text-cyber-400" />
              <h3 className="mt-4 font-display font-semibold text-white">Community Group</h3>
              <p className="mt-2 text-sm text-ink-300">Discussion, Q&A, CTF coordination and peer support.</p>
              <span className="mt-4 inline-block text-sm font-medium text-cyber-400">t.me/xenopias_group</span>
            </a>
            {bots.map((b) => (
              <a key={b.id} href={`https://t.me/${b.username}`} target="_blank" rel="noopener noreferrer" className="card card-hover p-6">
                <Terminal className="h-6 w-6 text-cyber-400" />
                <h3 className="mt-4 font-display font-semibold text-white">{b.name}</h3>
                <p className="mt-2 text-sm text-ink-300">{b.description}</p>
                <span className="mt-4 inline-block text-sm font-medium text-cyber-400">@{b.username}</span>
              </a>
            ))}
          </div>
          <div className="mt-10 text-center">
            <CtaLink to="/telegram" variant="secondary">All bots & channels</CtaLink>
          </div>
        </div>
      </section>

      {/* Community CTA */}
      <section className="py-20">
        <div className="container-x">
          <div className="card relative overflow-hidden p-10 text-center sm:p-14">
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-cyber-500/10 via-transparent to-volt-600/10" />
            <div className="relative">
              <h2 className="section-title">Ready to level up your security skills?</h2>
              <p className="mx-auto mt-4 max-w-xl text-ink-300">
                Create a free account to save resources, track your reading and get the most out of
                the XENOPIAS ecosystem.
              </p>
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <CtaLink to="/signup">Create free account</CtaLink>
                <CtaLink to="/community" variant="secondary">Meet the community</CtaLink>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
