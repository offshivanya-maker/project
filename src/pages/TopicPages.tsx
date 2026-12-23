import { Shield, Bug, Radar, Lock, Eye, Target, Globe, FileSearch, Network, Fingerprint, Skull, Key } from 'lucide-react';
import { useSeo } from '@/hooks/useSeo';
import { PageHero, SectionHeading, FeatureCard, CtaLink } from '@/components/ui';

type Topic = {
  kicker: string;
  title: string;
  description: string;
  seo: string;
  pillars: { icon: React.ComponentType<{ className?: string }>; title: string; description: string }[];
  path: string[];
  cta: string;
};

const topics: Record<string, Topic> = {
  cybersecurity: {
    kicker: 'Discipline',
    title: 'Cybersecurity',
    description:
      'Build a solid defensive foundation: understand modern threats, harden systems and adopt the practices professionals rely on every day.',
    seo: 'Learn cybersecurity: threat awareness, defense fundamentals, system hardening and best practices from the XENOPIAS community.',
    pillars: [
      { icon: Shield, title: 'Defense in Depth', description: 'Layered security across people, networks, endpoints and data - no single point of failure.' },
      { icon: Lock, title: 'Cryptography Basics', description: 'Encryption at rest and in transit, key management and where crypto actually breaks.' },
      { icon: Eye, title: 'Threat Awareness', description: 'Phishing, social engineering, malware and ransomware: recognize and respond.' },
      { icon: Network, title: 'Network Security', description: 'Segmentation, firewalls, VPNs, monitoring and zero-trust principles.' },
      { icon: Fingerprint, title: 'Identity & Access', description: 'MFA, password hygiene, least privilege and identity-first defense.' },
      { icon: ServerSafe, title: 'System Hardening', description: 'Secure configuration, patching discipline and attack-surface reduction.' },
    ],
    path: [
      'Security fundamentals - CIA triad, threat modeling and risk basics',
      'Personal opsec - hardening your own devices, accounts and browsing',
      'Network defense - traffic, monitoring and segmentation concepts',
      'Incident response - detection, containment and lessons learned',
      'Continuous learning - follow our blog and Telegram channel for active threats',
    ],
    cta: 'Browse security resources',
  },
  'ethical-hacking': {
    kicker: 'Discipline',
    title: 'Ethical Hacking',
    description:
      'Learn offensive security the right way: methodology, legal boundaries and hands-on practice in legal labs and CTF environments.',
    seo: 'Learn ethical hacking and penetration testing the ethical way - methodology, labs and CTF practice with XENOPIAS.',
    pillars: [
      { icon: Target, title: 'Methodology', description: 'Recon, enumeration, exploitation, persistence, covering tracks - and reporting.' },
      { icon: Skull, title: 'Exploit Fundamentals', description: 'How vulnerabilities work under the hood: web, network and client-side.' },
      { icon: Globe, title: 'Web Application Attacks', description: 'OWASP Top 10 in practice: injection, auth flaws, SSRF and more.' },
      { icon: Key, title: 'Privilege Escalation', description: 'Linux and Windows privesc techniques for lab environments.' },
      { icon: Bug, title: 'CTF Preparation', description: 'Training grounds, team play and competition strategy.' },
      { icon: Shield, title: 'Ethics & Law', description: 'Authorization, responsible disclosure and the rules that keep testing legal.' },
    ],
    path: [
      'Foundations - networking, Linux and scripting you need first',
      'Labs - structured practice platforms like TryHackMe and HackTheBox',
      'Web exploitation - master the OWASP Top 10 hands-on',
      'Privilege escalation and post-exploitation in safe environments',
      'Certifications and CTFs - test yourself and join team events',
    ],
    cta: 'Explore hacking resources',
  },
  osint: {
    kicker: 'Discipline',
    title: 'OSINT',
    description:
      'Open-source intelligence: find, verify and document publicly available information - responsibly and within the law.',
    seo: 'Learn OSINT - open-source intelligence techniques, tools and responsible investigation workflows with XENOPIAS.',
    pillars: [
      { icon: Radar, title: 'Collection Frameworks', description: 'Structured intelligence cycles: plan, collect, process, analyze, disseminate.' },
      { icon: FileSearch, title: 'Search Mastery', description: 'Advanced search operators, archives, and searching beyond the surface web.' },
      { icon: Globe, title: 'Domain & Infrastructure', description: 'DNS, certificates, hosting footprints and infrastructure mapping.' },
      { icon: Eye, title: 'People & Social OSINT', description: 'Public profiles, breach awareness and verification - ethically applied.' },
      { icon: Fingerprint, title: 'Verification', description: 'Geolocation, chronolocation and debunking misinformation.' },
      { icon: Shield, title: 'Operational Security', description: 'Protecting your own identity while you investigate others.' },
    ],
    path: [
      'Mindset - the intelligence cycle and hypothesis-driven research',
      'Search skills - operators, engines, archives and leak awareness',
      'Infrastructure - domains, IPs, certificates and infrastructure mapping',
      'Investigations - structuring cases, notes and evidence',
      'Practice - guided exercises shared on the blog and in Telegram',
    ],
    cta: 'Browse OSINT resources',
  },
};

function ServerSafe(props: { className?: string }) {
  return <Network {...props} />;
}

export function CybersecurityPage() {
  return <TopicPage topicKey="cybersecurity" />;
}

export function EthicalHackingPage() {
  return <TopicPage topicKey="ethical-hacking" />;
}

export function OsintPage() {
  return <TopicPage topicKey="osint" />;
}

function TopicPage({ topicKey }: { topicKey: keyof typeof topics }) {
  const topic = topics[topicKey];
  useSeo({ title: topic.title, description: topic.seo });

  return (
    <div>
      <PageHero kicker={topic.kicker} title={topic.title} description={topic.description} />

      <section className="py-16 sm:py-20">
        <div className="container-x">
          <SectionHeading kicker="Core Areas" title={`Pillars of ${topic.title}`} />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {topic.pillars.map((p) => (
              <FeatureCard key={p.title} icon={p.icon} title={p.title} description={p.description} />
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-ink-700/60 bg-ink-850/50 py-16 sm:py-20">
        <div className="container-x grid items-start gap-12 lg:grid-cols-2">
          <div>
            <SectionHeading kicker="Learning Path" title={`Your path into ${topic.title}`} />
            <p className="mx-auto mt-4 max-w-xl text-center text-ink-300">
              A structured sequence - start where you are, track your progress.
            </p>
          </div>
          <ol className="space-y-4">
            {topic.path.map((step, i) => (
              <li key={i} className="card flex items-start gap-4 p-5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-cyber-500/40 bg-cyber-500/10 font-mono text-sm font-bold text-cyber-400">
                  {i + 1}
                </span>
                <p className="text-sm leading-relaxed text-ink-200">{step}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="py-16 text-center">
        <div className="container-x">
          <CtaLink to="/tools">{topic.cta}</CtaLink>
        </div>
      </section>
    </div>
  );
}
