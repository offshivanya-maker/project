import { Shield, Zap, Users, Send, CheckCircle2 } from 'lucide-react';
import { useSeo } from '@/hooks/useSeo';
import { PageHero, SectionHeading, CtaLink } from '@/components/ui';

const values = [
  { icon: Shield, title: 'Ethics First', description: 'We teach offense only to build better defenders. Every technique is framed in legality, authorization and responsible disclosure.' },
  { icon: Zap, title: 'Practical Over Theoretical', description: 'Hands-on labs, real tools and real scenarios. Knowledge you can apply the same day.' },
  { icon: Users, title: 'Community Driven', description: 'Members share findings, review tools and mentor newcomers. The ecosystem grows with its people.' },
  { icon: Send, title: 'Direct & Transparent', description: 'No gatekeeping. Public channel, open group and clear communication from the team.' },
];

const milestones = [
  { phase: 'Foundation', desc: 'XENOPIAS started as a small study group sharing security notes and tool write-ups.' },
  { phase: 'Community', desc: 'The Telegram channel and community group launched, growing into the hub of daily activity.' },
  { phase: 'Platform', desc: 'This platform: structured articles, curated resources, courses and member accounts.' },
  { phase: 'Ecosystem', desc: 'Bots, automation and richer learning paths - built with and for the community.' },
];

export function AboutPage() {
  useSeo({
    title: 'About XENOPIAS',
    description: 'XENOPIAS is an ethics-first cybersecurity ecosystem: practical learning, curated tools and an active Telegram community.',
  });

  return (
    <div>
      <PageHero
        kicker="About"
        title="We build defenders"
        description="XENOPIAS exists to make serious cybersecurity education accessible, practical and community-driven - without ever compromising on ethics."
      />

      <section className="py-16 sm:py-20">
        <div className="container-x">
          <SectionHeading kicker="Mission" title="Why XENOPIAS exists" />
          <div className="mx-auto mt-8 max-w-3xl space-y-4 text-center leading-relaxed text-ink-300">
            <p>
              Security knowledge is often locked behind expensive certifications, gatekept forums or
              scattered across unreliable sources. Meanwhile attackers collaborate freely.
            </p>
            <p>
              XENOPIAS is our answer: an open ecosystem where defenders, students and curious minds
              learn offensive and defensive security together - ethically, practically and in good
              company. From your first Linux command to advanced OSINT investigations, you learn it
              here with people who practice it.
            </p>
          </div>
        </div>
      </section>

      <section className="border-y border-ink-700/60 bg-ink-850/50 py-16 sm:py-20">
        <div className="container-x">
          <SectionHeading kicker="Values" title="How we operate" />
          <div className="mt-12 grid gap-5 sm:grid-cols-2">
            {values.map((v) => (
              <div key={v.title} className="card card-hover p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-cyber-500/30 bg-cyber-500/10">
                  <v.icon className="h-5 w-5 text-cyber-400" />
                </span>
                <h3 className="mt-4 font-display text-lg font-semibold text-white">{v.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-300">{v.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-20">
        <div className="container-x">
          <SectionHeading kicker="Journey" title="The story so far" />
          <div className="mx-auto mt-12 max-w-2xl space-y-6">
            {milestones.map((m, i) => (
              <div key={m.phase} className="card relative p-6 pl-14">
                <span className="absolute left-5 top-6 flex h-7 w-7 items-center justify-center rounded-full border border-cyber-500/40 bg-cyber-500/10 font-mono text-xs font-bold text-cyber-400">
                  {i + 1}
                </span>
                <h3 className="font-display font-semibold text-white">{m.phase}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-300">{m.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-ink-700/60 bg-ink-850/50 py-16 text-center">
        <div className="container-x">
          <h2 className="section-title">Join us on the journey</h2>
          <p className="mx-auto mt-3 max-w-lg text-ink-300">
            Create an account or jump straight into the Telegram community - both are free.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <CtaLink to="/signup">Create account</CtaLink>
            <CtaLink to="/telegram" variant="secondary">Join Telegram</CtaLink>
          </div>
          <ul className="mx-auto mt-8 max-w-md space-y-2 text-left">
            {['No spam, ever', 'Ethics-first content only', 'Community moderated'].map((t) => (
              <li key={t} className="flex items-center gap-2 text-sm text-ink-300">
                <CheckCircle2 className="h-4 w-4 text-cyber-400" /> {t}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
