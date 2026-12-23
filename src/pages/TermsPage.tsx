import { useSeo } from '@/hooks/useSeo';
import { PageHero } from '@/components/ui';

const sections: { title: string; body: string[] }[] = [
  {
    title: '1. Acceptance of terms',
    body: [
      'By accessing XENOPIAS at xenopias.com or creating an account, you agree to these Terms & Conditions and to our Privacy Policy. If you do not agree, please do not use the platform.',
    ],
  },
  {
    title: '2. Accounts',
    body: [
      'You are responsible for the security of your credentials and for all activity under your account. You must provide accurate registration information. Accounts may be suspended or removed for violations of these terms.',
    ],
  },
  {
    title: '3. Acceptable use',
    body: [
      'XENOPIAS is an educational cybersecurity platform. You agree to use all information, techniques and tools discussed on the platform exclusively on systems you own or have explicit written authorization to test.',
      'Prohibited: unauthorized access attempts, distributing malware, harvesting credentials of others, harassment of members, spam, and any activity illegal under applicable law.',
      'We teach offensive security solely to build better defenders. Misuse of community knowledge is a violation of these terms and may be reported to the relevant authorities.',
    ],
  },
  {
    title: '4. Content',
    body: [
      'Articles, tutorials and tools on the platform are provided for educational purposes with no warranty of any kind. We do not guarantee completeness, accuracy or fitness for a particular purpose.',
      'You retain ownership of content you submit (e.g. contact messages, profile data). You grant us a limited license to store and display it as needed to operate the service.',
    ],
  },
  {
    title: '5. Community conduct',
    body: [
      'Our Telegram channel and group are moderated. Be respectful, keep discussion legal and on-topic, and do not request or offer illegal services. Violations lead to removal from community spaces.',
    ],
  },
  {
    title: '6. Subscriptions and communications',
    body: [
      'Newsletter emails are sent only to subscribers who opted in and every message contains an unsubscribe link. Contact enquiries are answered to the address you provide.',
    ],
  },
  {
    title: '7. Limitation of liability',
    body: [
      'To the maximum extent permitted by law, XENOPIAS and its operators shall not be liable for indirect, incidental or consequential damages arising from your use of the platform, including misuse of educational security content.',
    ],
  },
  {
    title: '8. Changes and termination',
    body: [
      'We may update these terms as the platform evolves; continued use after changes constitutes acceptance. You may stop using the service and delete your account at any time.',
    ],
  },
  {
    title: '9. Contact',
    body: [
      'Questions about these terms? Reach us through the contact form or our official Telegram channels.',
    ],
  },
];

export function TermsPage() {
  useSeo({
    title: 'Terms & Conditions',
    description: 'The rules for using the XENOPIAS platform: accounts, acceptable use, content ownership and liability.',
  });

  return (
    <div>
      <PageHero
        kicker="Legal"
        title="Terms & Conditions"
        description="The ground rules for using XENOPIAS - read them once, they are short."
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
