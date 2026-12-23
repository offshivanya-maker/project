import { useSeo } from '@/hooks/useSeo';
import { PageHero } from '@/components/ui';

const sections: { title: string; body: string[] }[] = [
  {
    title: '1. Information we collect',
    body: [
      'Account information: when you register we collect your email address and the name you provide. Optional profile details (avatar, bio) are collected only if you add them.',
      'Usage data: articles you view and resources you save are stored to power your personal dashboard.',
      'Messages you send us: contact form submissions and newsletter subscriptions are stored so we can respond and send requested communications.',
    ],
  },
  {
    title: '2. How we use your information',
    body: [
      'To operate your account: authentication, your dashboard, saved resources and notifications.',
      'To communicate with you: replies to contact enquiries, transactional emails and, only if you opt in, newsletter announcements.',
      'To keep the platform secure: audit logging of administrative actions and fraud/abuse prevention.',
    ],
  },
  {
    title: '3. Legal basis and consent',
    body: [
      'We process account data to perform the service you requested. Newsletter emails are sent only with your explicit opt-in, and every newsletter contains an unsubscribe link.',
    ],
  },
  {
    title: '4. Data sharing',
    body: [
      'We do not sell your personal data. Data is shared only with service providers necessary to run the platform: our hosting provider (Cloudflare), our database and authentication provider (Supabase) and our email delivery provider. Each processes data only on our instructions.',
    ],
  },
  {
    title: '5. Data retention and deletion',
    body: [
      'You can delete your account from your dashboard settings, which removes your profile and personal data. Aggregate or legally required records (e.g. audit logs) may be retained as needed.',
    ],
  },
  {
    title: '6. Security',
    body: [
      'We use industry-standard measures: encrypted transport (TLS), password hashing handled by our authentication provider, database row-level security and least-privilege access controls. No system is perfectly secure; we nonetheless commit to promptly addressing any incident affecting your data.',
    ],
  },
  {
    title: '7. Cookies and local storage',
    body: [
      'We use browser local storage only to keep you signed in and remember your preferences. We do not use third-party advertising or cross-site tracking cookies.',
    ],
  },
  {
    title: '8. Your rights',
    body: [
      'You may request access, correction, export or deletion of your personal data at any time through your account settings or by contacting us via the contact form.',
    ],
  },
  {
    title: '9. Changes to this policy',
    body: [
      'We may update this policy as the platform evolves. Material changes will be announced on the site and, for significant updates, by email.',
    ],
  },
  {
    title: '10. Contact',
    body: [
      'Questions about this policy? Use the contact form or reach the team on our official Telegram channels.',
    ],
  },
];

export function PrivacyPage() {
  useSeo({
    title: 'Privacy Policy',
    description: 'How XENOPIAS collects, uses and protects your personal data, and the rights you have over it.',
  });

  return (
    <div>
      <PageHero
        kicker="Legal"
        title="Privacy Policy"
        description="Your data, your rights. This policy explains what we collect and how we protect it."
      />
      <section className="py-12 sm:py-16">
        <div className="container-x max-w-3xl space-y-8">
          {sections.map((s) => (
            <div key={s.title} className="card p-6">
              <h2 className="font-display text-lg font-semibold text-white">{s.title}</h2>
              {s.body.map((p, i) => (
                <p key={i} className="mt-3 text-sm leading-relaxed text-ink-300">{p}</p>
              ))}
            </div>
          ))}
          <p className="text-center text-xs text-ink-400">Last updated: December 2026</p>
        </div>
      </section>
    </div>
  );
}
