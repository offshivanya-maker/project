# XENOPIAS — Cybersecurity Platform

A complete, production-ready cybersecurity ecosystem: public website, user accounts, admin panel, Telegram ecosystem, and email infrastructure.

Stack: **React + TypeScript + Tailwind CSS (Vite)** frontend · **Supabase** (PostgreSQL, Auth, Edge Functions) backend · deployable to **Cloudflare Pages**.

---

## 1. Features

### Public site
- Home (hero, categories, featured tools, latest articles, Telegram showcase)
- About, Cybersecurity, Ethical Hacking, OSINT, Community
- Tools & Resources directory (search, filter, save to your dashboard)
- Courses & Tutorials, Blog with full article pages
- Telegram page with bot directory + deep links (t.me/...)
- Contact form (stored in DB + email notifications), newsletter signup
- Privacy Policy, Terms & Conditions
- SEO: per-page titles/descriptions, Open Graph, `sitemap.xml`, `robots.txt`

### User accounts (Supabase Auth)
- Register, login, logout, forgot/reset password
- Email confirmation flow
- User dashboard: welcome, stats, saved resources, recently read articles, notifications, support requests
- Profile: name, avatar URL, bio, newsletter opt-in, change password

### Admin panel (`/admin`, role-gated)
- Overview with platform stats, recent registrations, activity log
- User management: search, filter, suspend/activate, grant/revoke admin, delete
- Content management: articles/tutorials/courses (Markdown) + resources, image uploads
- Telegram management: bots CRUD, enable/disable, channel/group links
- Contact management: mark read, reply via email, track status
- Email management: single sends, newsletter broadcasts to opted-in subscribers, subscriber list
- Site settings: name, logo, social links, Telegram URLs, SEO defaults
- Audit trail: all admin actions logged to `admin_activity_logs`

### Security
- Database **Row Level Security** on every table; users see only their own private data
- Admin checks run server-side via the `is_admin()` SQL function reading `profiles.role` — never trusting the frontend
- The admin panel route additionally verifies the role from the authenticated profile
- Edge functions verify the caller's JWT and admin role before sending email
- All secrets (email API keys, tokens) live in server-side env vars — never in frontend code
- No public admin registration: promote the first admin by SQL (below)

---

## 2. First-run setup

### 2.1 Create the first admin account
1. Sign up normally at `/signup` with your own email.
2. Run this in the Supabase SQL editor (Table editor → SQL):

```sql
UPDATE public.profiles SET role = 'admin' WHERE email = 'you@example.com';
```

That account now sees the **Admin Panel** link and can access `/admin`. Never promote anyone else unless you intend to.

### 2.2 Create the media storage bucket (for image uploads)
In Supabase → Storage, create a **public** bucket named `media`. Admin image uploads go here.

---

## 3. Email configuration (Resend)

Outbound email uses [Resend](https://resend.com). Until configured, the platform works normally and email actions report "not configured" instead of pretending to send.

**Setup checklist:**
1. Create a Resend account and verify your sending domain (`xenopias.com`).
2. Add the DNS records Resend shows you (SPF/DKIM). **Do not remove existing MX/SPF/DKIM/DMARC records** — only add what Resend requires, and review any MX changes manually.
3. Set these secrets in the Supabase Edge Function secrets (Dashboard → Edge Functions → Secrets, or via CLI/CI):
   - `RESEND_API_KEY` — your Resend API key
   - `MAIL_FROM` — e.g. `XENOPIAS <no-reply@xenopias.com>`
   - `ADMIN_EMAIL` — inbox that receives contact-form notifications
   - `EMAIL_WEBHOOK_SECRET` — any random string, used to authenticate inbound email
4. **Inbound email (optional):** point your provider's inbound webhook for `support@xenopias.com` to:
   `https://<project-ref>.supabase.co/functions/v1/email-webhook?secret=<EMAIL_WEBHOOK_SECRET>`
   Inbound emails are stored as contact messages and appear in the admin panel. Until configured, incoming email is not active (by design).

**What sends what:**
| Event | Email |
|---|---|
| Contact form submission | Admin notification + sender confirmation (via `contact-webhook`) |
| Admin reply to enquiry | Email to the enquirer (via `send-email`) |
| Admin single send | Email to any address (via `send-email`) |
| Admin broadcast | Email to all opted-in subscribers (via `send-email`) |

---

## 4. Telegram integration

- The Telegram page lists the official channel (`https://t.me/xenopias`) and group (`https://t.me/xenopias_group`), plus every enabled bot from the database.
- Admins manage bots at `/admin/telegram`: add (name, username, description, avatar, features, category, active toggle), edit, disable, delete. Deep links are generated as `https://t.me/<username>`.
- Channel/group URLs are editable in admin settings.
- **Bot tokens are never stored in the frontend.** If you later want bots to send messages, store each token as an Edge Function secret and proxy calls through a new edge function.

---

## 5. Deployment (Cloudflare Pages, domain xenopias.com)

The frontend is a standard Vite SPA with client-side routing — Cloudflare Pages serves it directly; no Node server needed. All server-side logic runs on Supabase Edge Functions (Cloudflare-compatible architecture).

1. Push this project to a Git repository (GitHub/GitLab).
2. In Cloudflare → Workers & Pages → **Create → Pages → Connect to Git**, select the repo.
3. Build settings:
   - Framework preset: **Vite**
   - Build command: `npm run build`
   - Output directory: `dist`
4. Environment variables (Production):
   - `VITE_SUPABASE_URL` — your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY` — your Supabase anon (public) key
   - (Set the same pair for Preview if you use preview deployments.)
5. **Custom domain:** in the Pages project → Custom domains, add `xenopias.com` and `www.xenopias.com`. Cloudflare handles DNS automatically since the zone is already on your account. Your existing live site is **not** modified until you explicitly attach this Pages project to the domain — review that step when ready to go live.
6. SPA routing: add a `_redirects` file in `public/` containing `/* /index.html 200` if Cloudflare asks for it (Pages auto-detects SPAs by default).

> This replaces nothing automatically. Your current site stays live until the Pages project is attached to the domain.

---

## 6. Local development

```bash
npm install
npm run dev      # start dev server
npm run build    # production build
npm run typecheck
```

Database schema is applied through Supabase migrations (`supabase/migrations/`).

---

## 7. Database overview

| Table | Purpose |
|---|---|
| `profiles` | User accounts, roles, status, newsletter opt-in |
| `categories` | Content categories |
| `articles` | Articles, tutorials, courses (`type` column) |
| `resources` | Tools & resources directory |
| `telegram_bots` | Bot directory with enable/disable |
| `contact_messages` | Contact form + inbound email |
| `newsletter_subscribers` | Opt-in mailing list |
| `notifications` | Per-user notifications |
| `saved_resources` | Bookmarked resources per user |
| `article_views` | Reading history per user |
| `admin_activity_logs` | Audit trail |
| `site_settings` | Single-row site configuration |

RLS: owner-scoped for private tables; public read only for published content; admin write gated by `is_admin()`.
