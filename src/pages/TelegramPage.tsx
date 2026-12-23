import { useEffect, useState } from 'react';
import { Send, Users, Terminal, ExternalLink, CheckCircle2, Shield } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useSeo } from '@/hooks/useSeo';
import { PageHero, SectionHeading, Spinner, EmptyState } from '@/components/ui';
import type { TelegramBot, SiteSettings } from '@/lib/types';

export function TelegramPage() {
  useSeo({
    title: 'Telegram Bots & Channels',
    description: 'The XENOPIAS Telegram ecosystem: official channel, community group and a directory of official bots and tools.',
  });

  const [bots, setBots] = useState<TelegramBot[] | null>(null);
  const [settings, setSettings] = useState<SiteSettings | null>(null);

  useEffect(() => {
    (async () => {
      const [b, s] = await Promise.all([
        supabase.from('telegram_bots').select('*').eq('enabled', true).order('name'),
        supabase.from('site_settings').select('*').eq('id', 1).maybeSingle(),
      ]);
      setBots((b.data as TelegramBot[]) ?? []);
      setSettings((s.data as SiteSettings) ?? null);
    })();
  }, []);

  const channelUrl = settings?.telegram_channel_url || 'https://t.me/xenopias';
  const groupUrl = settings?.telegram_group_url || 'https://t.me/xenopias_group';

  return (
    <div>
      <PageHero
        kicker="Telegram Ecosystem"
        title="XENOPIAS on Telegram"
        description="News, releases, discussion and automation - the most active part of the XENOPIAS ecosystem lives on Telegram."
      />

      {/* Official destinations */}
      <section className="py-14 sm:py-16">
        <div className="container-x">
          <SectionHeading kicker="Official" title="Channel & community group" />
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            <a href={channelUrl} target="_blank" rel="noopener noreferrer" className="card card-hover group p-8">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-cyber-500/30 bg-cyber-500/10">
                <Send className="h-6 w-6 text-cyber-400" />
              </span>
              <h3 className="mt-5 font-display text-xl font-semibold text-white">Main Channel</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-300">
                The official broadcast channel: security news, tool releases, tutorial drops and
                platform announcements.
              </p>
              <span className="mt-5 inline-flex items-center gap-2 font-medium text-cyber-400">
                Join Channel <ExternalLink className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </a>
            <a href={groupUrl} target="_blank" rel="noopener noreferrer" className="card card-hover group p-8">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-cyber-500/30 bg-cyber-500/10">
                <Users className="h-6 w-6 text-cyber-400" />
              </span>
              <h3 className="mt-5 font-display text-xl font-semibold text-white">Community Group</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-300">
                Open discussion: ask questions, share findings, coordinate CTF teams and get peer
                support.
              </p>
              <span className="mt-5 inline-flex items-center gap-2 font-medium text-cyber-400">
                Join Group <ExternalLink className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </a>
          </div>
        </div>
      </section>

      {/* Bots directory */}
      <section className="border-y border-ink-700/60 bg-ink-850/50 py-14 sm:py-16">
        <div className="container-x">
          <SectionHeading
            kicker="Directory"
            title="Telegram bots"
            description="Official bots built and maintained by the XENOPIAS team. Deep links open each bot directly."
          />
          {bots === null ? (
            <Spinner label="Loading bots..." />
          ) : bots.length === 0 ? (
            <div className="mt-10">
              <EmptyState
                title="No bots listed yet"
                description="Bots added in the admin panel will appear here automatically."
              />
            </div>
          ) : (
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {bots.map((b) => (
                <div key={b.id} className="card card-hover flex flex-col p-6">
                  <div className="flex items-center gap-3">
                    {b.avatar_url ? (
                      <img src={b.avatar_url} alt={b.name} className="h-12 w-12 rounded-full border border-ink-600 object-cover" />
                    ) : (
                      <span className="flex h-12 w-12 items-center justify-center rounded-full border border-cyber-500/30 bg-cyber-500/10">
                        <Terminal className="h-5 w-5 text-cyber-400" />
                      </span>
                    )}
                    <div className="min-w-0">
                      <h3 className="truncate font-display font-semibold text-white">{b.name}</h3>
                      <p className="truncate font-mono text-xs text-cyber-400">@{b.username}</p>
                    </div>
                  </div>
                  {b.category && <span className="mt-4"><span className="badge-cyber">{b.category}</span></span>}
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-300">{b.description}</p>
                  {b.features.length > 0 && (
                    <ul className="mt-4 space-y-1.5">
                      {b.features.map((f) => (
                        <li key={f} className="flex items-center gap-2 text-xs text-ink-300">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-cyber-400" /> {f}
                        </li>
                      ))}
                    </ul>
                  )}
                  <a
                    href={`https://t.me/${b.username}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary mt-6"
                  >
                    <Send className="h-4 w-4" /> Open Bot
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Security note */}
      <section className="py-14">
        <div className="container-x">
          <div className="card mx-auto max-w-3xl p-8 text-center">
            <Shield className="mx-auto h-8 w-8 text-cyber-400" />
            <h2 className="mt-4 font-display text-xl font-semibold text-white">A note on safety</h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-300">
              Only trust bots and channels listed on this page. XENOPIAS never asks for your
              passwords, wallet keys or personal credentials through Telegram. Bot tokens and API
              secrets are stored server-side only and are never exposed in the app.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

