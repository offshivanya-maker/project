import { Link } from 'react-router-dom';
import { Github, Twitter, Youtube, Linkedin, Send, Shield } from 'lucide-react';

const columns = [
  {
    title: 'Platform',
    links: [
      { to: '/about', label: 'About' },
      { to: '/blog', label: 'Blog' },
      { to: '/courses', label: 'Courses' },
      { to: '/tools', label: 'Tools & Resources' },
    ],
  },
  {
    title: 'Focus Areas',
    links: [
      { to: '/cybersecurity', label: 'Cybersecurity' },
      { to: '/ethical-hacking', label: 'Ethical Hacking' },
      { to: '/osint', label: 'OSINT' },
      { to: '/community', label: 'Community' },
    ],
  },
  {
    title: 'Telegram',
    links: [
      { to: '/telegram', label: 'Bots & Channels' },
      { href: 'https://t.me/xenopias', label: 'Main Channel' },
      { href: 'https://t.me/xenopias_group', label: 'Community Group' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { to: '/privacy', label: 'Privacy Policy' },
      { to: '/terms', label: 'Terms & Conditions' },
      { to: '/contact', label: 'Contact Us' },
    ],
  },
];

const socials = [
  { icon: Twitter, href: 'https://x.com', label: 'X / Twitter' },
  { icon: Github, href: 'https://github.com', label: 'GitHub' },
  { icon: Youtube, href: 'https://youtube.com', label: 'YouTube' },
  { icon: Linkedin, href: 'https://linkedin.com', label: 'LinkedIn' },
  { icon: Send, href: 'https://t.me/xenopias', label: 'Telegram' },
];

export function Footer() {
  return (
    <footer className="border-t border-ink-700/60 bg-ink-950">
      <div className="container-x py-12 lg:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <Link to="/" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyber-500/40 bg-cyber-500/10">
                <Shield className="h-5 w-5 text-cyber-400" />
              </span>
              <span className="font-display text-xl font-bold tracking-[0.18em] text-white">
                XENO<span className="text-cyber-400">PIAS</span>
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink-300">
              A premium cybersecurity ecosystem for learning, ethical hacking, OSINT and digital
              defense. Explore. Learn. Secure. Innovate.
            </p>
            <div className="mt-5 flex gap-2">
              {socials.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-ink-700 text-ink-300 transition-colors hover:border-cyber-500/50 hover:text-cyber-400"
                >
                  <s.icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          {columns.map((col) => (
            <div key={col.title}>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-white">{col.title}</h3>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    {'to' in l && l.to ? (
                      <Link to={l.to} className="text-sm text-ink-300 transition-colors hover:text-cyber-400">
                        {l.label}
                      </Link>
                    ) : (
                      <a
                        href={'href' in l ? l.href : '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-ink-300 transition-colors hover:text-cyber-400"
                      >
                        {l.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-ink-700/60 pt-6 sm:flex-row">
          <p className="text-xs text-ink-400">
            © {new Date().getFullYear()} XENOPIAS. All rights reserved.
          </p>
          <p className="font-mono text-xs text-ink-400">
            <span className="text-cyber-400">&gt;_</span> stay ethical. stay secure.
          </p>
        </div>
      </div>
    </footer>
  );
}
