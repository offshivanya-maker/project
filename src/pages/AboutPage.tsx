import { useEffect } from 'react';
import { Shield, Zap, Users, Send, CheckCircle2, ExternalLink } from 'lucide-react';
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

const founderLinks = [
  { label: 'Instagram — WriterofPureFeelings', href: 'https://www.instagram.com/writerofpurefeelings' },
  { label: 'LinkedIn — Ramji Kushwaha', href: 'https://www.linkedin.com/in/ramji-kushwaha-75ba6a' },
];

const founderInterests = [
  'Cybersecurity and Information Security',
  'Ethical Hacking and Vulnerability Assessment',
  'Network Security and Cyber Threat Awareness',
  'Continuous Learning and Technical Writing',
];

export function AboutPage() {
  useSeo({
    title: 'About XENOPIAS — Ramji Kushwaha (Founder)',
    description:
      'Founder of XENOPIAS, aspiring cybersecurity professional, ethical hacking learner, and writer behind WriterofPureFeelings.',
  });

  useEffect(() => {
    const scriptId = 'xenopias-founder-jsonld';
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }

    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: 'Ramji Kushwaha',
      alternateName: ['WriterofPureFeelings', 'Writer of Pure Feelings'],
      url: 'https://xenopias.com/about',
      jobTitle: 'Founder & Aspiring Cybersecurity Professional',
      worksFor: {
        '@type': 'Organization',
        name: 'XENOPIAS',
        url: 'https://xenopias.com',
      },
      knowsAbout: founderInterests,
      sameAs: [
        'https://xenopias.com',
        'https://www.instagram.com/writerofpurefeelings',
        'https://www.linkedin.com/in/ramji-kushwaha-75ba6a',
      ],
    });
  }, []);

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
          <SectionHeading kicker="Founder" title="Ramji Kushwaha" />
          <div className="mx-auto mt-8 max-w-3xl card p-6 sm:p-8 space-y-4 text-ink-300 leading-relaxed">
            <p className="font-mono text-xs uppercase tracking-wider text-cyber-400">
              Founder, XENOPIAS · Aspiring Cybersecurity Professional · Cybersecurity Learner · WriterofPureFeelings
            </p>
            <p>
              I am Ramji Kushwaha, founder of XENOPIAS and an aspiring cybersecurity professional with
              a strong interest in ethical hacking, information security, and understanding how digital
              systems can be protected against cyber threats.
            </p>
            <p>
              I believe cybersecurity is not just about finding vulnerabilities — it is about
              understanding risks, thinking critically, and helping build a safer digital world. I am
              working towards strengthening my technical knowledge and developing practical skills
              through continuous learning and hands-on exploration.
            </p>
            <p>
              Beyond technology, I am also a writer behind Writer of Pure Feelings, where I express
              emotions, thoughts, and human experiences through words. Writing has helped me value
              creativity, observation, and clear communication — qualities I believe are valuable in
              cybersecurity as well.
            </p>

            <div className="pt-2">
              <h3 className="font-display text-sm font-semibold uppercase tracking-wide text-white">
                Areas of Interest
              </h3>
              <ul className="mt-2 grid gap-1.5 sm:grid-cols-2 text-sm text-ink-300">
                {founderInterests.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-cyber-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <p className="text-sm leading-relaxed">
              My goal is to grow into a skilled cybersecurity professional, contribute to meaningful
              security work, and keep learning with curiosity, integrity, and consistency. I welcome
              opportunities to connect with cybersecurity learners, professionals, and fellow writers.
            </p>
            <p className="font-mono text-xs text-cyber-400">
              #Cybersecurity #InformationSecurity #EthicalHacking #TechnicalWriting
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              {founderLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-ink-700 bg-ink-900/70 px-3.5 py-2 text-sm text-ink-200 hover:border-cyber-500/50 hover:text-white"
                >
                  <span>{link.label}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-20">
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

      <section className="border-y border-ink-700/60 bg-ink-850/50 py-16 sm:py-20">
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
