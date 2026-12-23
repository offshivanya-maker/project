import { Users, MessageSquare, Trophy, CalendarDays, Send, ShieldCheck, GitBranch, Lightbulb } from 'lucide-react';
import { useSeo } from '@/hooks/useSeo';
import { PageHero, SectionHeading, FeatureCard, CtaLink } from '@/components/ui';

export function CommunityPage() {
  useSeo({
    title: 'Community',
    description: 'Join the XENOPIAS community: Telegram group discussions, CTF teams, events and peer support for security learners.',
  });

  return (
    <div>
      <PageHero
        kicker="Community"
        title="Learn together, defend together"
        description="The XENOPIAS community is where questions get answered, findings get shared and skills get sharpened - in the open."
      />

      <section className="py-16 sm:py-20">
        <div className="container-x">
          <SectionHeading kicker="What happens here" title="Life in the ecosystem" />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <FeatureCard icon={MessageSquare} title="Daily discussion" description="Questions, write-ups and hot takes in the Telegram community group - moderated and friendly." />
            <FeatureCard icon={Trophy} title="CTF teams" description="Squad up for capture-the-flag events, from beginner-friendly to advanced competitions." />
            <FeatureCard icon={Lightbulb} title="Tool reviews" description="Members test and review tools before they land in the official directory." />
            <FeatureCard icon={CalendarDays} title="Events & releases" description="Announcements for workshops, challenges and new platform features." />
          </div>
        </div>
      </section>

      <section className="border-y border-ink-700/60 bg-ink-850/50 py-16 sm:py-20">
        <div className="container-x">
          <SectionHeading kicker="Guidelines" title="Community rules" />
          <div className="mx-auto mt-10 max-w-2xl space-y-4">
            {[
              { icon: ShieldCheck, text: 'Ethics first: only legal, authorized security testing. No requests or offers to attack systems you do not own.' },
              { icon: Users, text: 'Respect people. No harassment, doxxing or hate. Disagree with ideas, not identities.' },
              { icon: GitBranch, text: 'Share knowledge. Write-ups, hints and lessons learned help everyone grow.' },
              { icon: Send, text: 'No spam, scams or referral farming. Self-promotion only when it genuinely helps the community.' },
            ].map((r) => (
              <div key={r.text} className="card flex items-start gap-4 p-5">
                <r.icon className="mt-0.5 h-5 w-5 shrink-0 text-cyber-400" />
                <p className="text-sm leading-relaxed text-ink-200">{r.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 text-center">
        <div className="container-x">
          <Users className="mx-auto h-10 w-10 text-cyber-400" />
          <h2 className="section-title mt-5">Jump in - it is free</h2>
          <p className="mx-auto mt-3 max-w-lg text-ink-300">
            The community lives on Telegram. Introduce yourself, ask your first question and see
            what the ecosystem is about.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <a href="https://t.me/xenopias_group" target="_blank" rel="noopener noreferrer" className="btn-primary">
              <Send className="h-4 w-4" /> Join the group
            </a>
            <CtaLink to="/signup" variant="secondary">Create an account</CtaLink>
          </div>
        </div>
      </section>
    </div>
  );
}
