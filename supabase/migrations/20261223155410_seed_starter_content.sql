/*
# Seed starter content

1. Purpose
- Give the site real starting content: content categories, the two official
  XENOPIAS Telegram destinations as directory entries, and one welcome article.
- No fake third-party services or credentials are seeded.

2. Data
- categories: Cybersecurity, Ethical Hacking, OSINT, Tools, Privacy
- telegram_bots: Main Channel + Community Group entries (real public links)
- articles: one published welcome post
- resources: a handful of well-known free/public learning resources

3. Security
- No policy changes; seeded rows inherit existing RLS.
- Rows are idempotent (upsert on stable slug values).
*/

INSERT INTO public.categories (name, slug, description) VALUES
  ('Cybersecurity', 'cybersecurity', 'Defense, hardening, threat awareness and security fundamentals.'),
  ('Ethical Hacking', 'ethical-hacking', 'Penetration testing, labs, CTFs and offensive security learning.'),
  ('OSINT', 'osint', 'Open-source intelligence techniques, tools and investigations.'),
  ('Tools & Resources', 'tools', 'Utilities, scripts and platforms for security work.'),
  ('Privacy', 'privacy', 'Digital privacy, anonymity and data protection.')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.telegram_bots (name, username, description, category, features, enabled) VALUES
  ('XENOPIAS Main Channel', 'xenopias', 'The official XENOPIAS broadcast channel: security news, tool releases, tutorials and community announcements.', 'Announcements', ARRAY['Security news','Tool releases','Tutorial drops','Announcements'], true),
  ('XENOPIAS Community Group', 'xenopias_group', 'The public discussion group: ask questions, share findings, join team activities and connect with members.', 'Community', ARRAY['Q&A and help','Community discussions','CTF team coordination','Resource sharing'], true)
ON CONFLICT DO NOTHING;

INSERT INTO public.articles (title, slug, excerpt, content, type, status, tags, published_at) VALUES
  (
    'Welcome to XENOPIAS',
    'welcome-to-xenopias',
    'XENOPIAS is a cybersecurity learning ecosystem: explore, learn, secure and innovate with our community, tools and Telegram ecosystem.',
    E'## Explore. Learn. Secure. Innovate.\n\nXENOPIAS is a community-driven cybersecurity platform covering defensive security, ethical hacking and open-source intelligence (OSINT).\n\n### What you will find here\n\n- **Guides and articles** on security fundamentals and current threats\n- **Tutorials and courses** that take you from beginner to practitioner\n- **A curated tools directory** for hands-on work\n- **A Telegram ecosystem** with a broadcast channel and an active community group\n\n### Getting started\n\n1. Create a free account to save resources and track what you read.\n2. Join the Telegram channel and community group.\n3. Browse the Tools & Resources and Courses sections.\n\nWelcome aboard — stay curious, stay ethical, stay secure.',
    'article', 'published', ARRAY['community','getting-started'], now()
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.resources (title, slug, description, url, category, featured) VALUES
  ('OWASP Top Ten', 'owasp-top-ten', 'The industry-standard list of the most critical web application security risks, maintained by OWASP.', 'https://owasp.org/www-project-top-ten/', 'Web Security', true),
  ('TryHackMe', 'tryhackme', 'Hands-on cybersecurity training with guided rooms covering hacking, forensics and defense.', 'https://tryhackme.com', 'Learning Platforms', true),
  ('Have I Been Pwned', 'have-i-been-pwned', 'Check whether your email or accounts appear in known data breaches.', 'https://haveibeenpwned.com', 'Privacy', true),
  ('Shodan', 'shodan', 'Search engine for internet-connected devices - useful for exposure research and OSINT.', 'https://www.shodan.io', 'OSINT', true),
  ('MITRE ATT&CK', 'mitre-attack', 'A curated knowledge base of adversary tactics and techniques based on real-world observations.', 'https://attack.mitre.org', 'Threat Intelligence', true),
  ('Kali Linux', 'kali-linux', 'The industry-standard Linux distribution for penetration testing and security auditing.', 'https://www.kali.org', 'Operating Systems', true)
ON CONFLICT (slug) DO NOTHING;