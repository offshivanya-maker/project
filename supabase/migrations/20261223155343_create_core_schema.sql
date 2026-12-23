/*
# XENOPIAS core schema

1. New Tables
- `profiles` - one row per user account: email, full_name, avatar_url, bio,
  role ('user' or 'admin'), status ('active' or 'suspended'),
  newsletter_opt_in. Created automatically when a user signs up.
- `categories` - content categories (name, slug, description).
- `articles` - blog posts, tutorials and courses (type distinguishes them).
- `resources` - tools & resources directory entries.
- `telegram_bots` - Telegram bot directory entries.
- `contact_messages` - messages sent through the contact form.
- `newsletter_subscribers` - email subscribers with status.
- `notifications` - per-user notifications.
- `saved_resources` - resources a user saved.
- `article_views` - recently viewed articles per user.
- `admin_activity_logs` - audit log of admin actions.
- `site_settings` - single-row global website configuration.

2. Security
- RLS enabled on every table.
- Owner-scoped policies for per-user data.
- Public read only for published content and enabled bots.
- Admin checks use is_admin() (SECURITY DEFINER) reading profiles.role;
  role is never writable by end users.
- Explicit GRANTs for anon/authenticated/service_role.

3. Notes
- New users get a profile row via trigger on auth.users (default role 'user').
- Admin role is NEVER self-service; assigned by the project owner.
- Tables are created BEFORE the helper functions that reference them.
*/

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============ TABLES ============
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text,
  avatar_url text,
  bio text,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended')),
  newsletter_opt_in boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  excerpt text,
  content text,
  cover_image_url text,
  type text NOT NULL DEFAULT 'article' CHECK (type IN ('article','tutorial','course')),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published')),
  tags text[] NOT NULL DEFAULT '{}',
  views integer NOT NULL DEFAULT 0,
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  author_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text,
  url text NOT NULL,
  category text,
  icon text,
  featured boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.telegram_bots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  username text NOT NULL,
  description text,
  avatar_url text,
  features text[] NOT NULL DEFAULT '{}',
  category text,
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  name text NOT NULL,
  email text NOT NULL,
  subject text NOT NULL,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','read','replied')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.newsletter_subscribers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'subscribed' CHECK (status IN ('subscribed','unsubscribed')),
  subscribed_at timestamptz NOT NULL DEFAULT now(),
  unsubscribed_at timestamptz
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text,
  type text NOT NULL DEFAULT 'info',
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.saved_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  resource_id uuid NOT NULL REFERENCES public.resources(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, resource_id)
);

CREATE TABLE IF NOT EXISTS public.article_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  article_id uuid NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
  viewed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, article_id)
);

CREATE TABLE IF NOT EXISTS public.admin_activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity_type text,
  entity_id text,
  details jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.site_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  site_name text NOT NULL DEFAULT 'XENOPIAS',
  logo_url text,
  contact_email text,
  telegram_channel_url text DEFAULT 'https://t.me/xenopias',
  telegram_group_url text DEFAULT 'https://t.me/xenopias_group',
  social_links jsonb NOT NULL DEFAULT '{}',
  seo_title text DEFAULT 'XENOPIAS - Cybersecurity Platform',
  seo_description text DEFAULT 'Explore. Learn. Secure. Innovate. XENOPIAS is a cybersecurity learning community.',
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.site_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- ============ INDEXES ============
CREATE INDEX IF NOT EXISTS idx_articles_status_type ON public.articles (status, type);
CREATE INDEX IF NOT EXISTS idx_articles_category ON public.articles (category_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications (user_id, read);
CREATE INDEX IF NOT EXISTS idx_saved_user ON public.saved_resources (user_id);
CREATE INDEX IF NOT EXISTS idx_views_user ON public.article_views (user_id, viewed_at DESC);
CREATE INDEX IF NOT EXISTS idx_contacts_status ON public.contact_messages (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_logs_created ON public.admin_activity_logs (created_at DESC);

-- ============ FUNCTIONS (after tables) ============
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin' AND status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$;

-- ============ TRIGGERS ============
DROP TRIGGER IF EXISTS trg_profiles_updated ON public.profiles;
CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_articles_updated ON public.articles;
CREATE TRIGGER trg_articles_updated BEFORE UPDATE ON public.articles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_bots_updated ON public.telegram_bots;
CREATE TRIGGER trg_bots_updated BEFORE UPDATE ON public.telegram_bots
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============ RLS ============
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.telegram_bots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

-- Profiles
DROP POLICY IF EXISTS "read own profile" ON public.profiles;
CREATE POLICY "read own profile" ON public.profiles FOR SELECT
TO authenticated USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "update own profile" ON public.profiles;
CREATE POLICY "update own profile" ON public.profiles FOR UPDATE
TO authenticated USING (auth.uid() = id AND status = 'active')
WITH CHECK (auth.uid() = id);

-- Categories: public read, admin write
DROP POLICY IF EXISTS "public read categories" ON public.categories;
CREATE POLICY "public read categories" ON public.categories FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "admin write categories" ON public.categories;
CREATE POLICY "admin write categories" ON public.categories
TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Articles: public read published, admin all
DROP POLICY IF EXISTS "public read published articles" ON public.articles;
CREATE POLICY "public read published articles" ON public.articles FOR SELECT
TO anon, authenticated USING (status = 'published' OR public.is_admin());

DROP POLICY IF EXISTS "admin write articles" ON public.articles;
CREATE POLICY "admin write articles" ON public.articles
TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Resources: public read, admin write
DROP POLICY IF EXISTS "public read resources" ON public.resources;
CREATE POLICY "public read resources" ON public.resources FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "admin write resources" ON public.resources;
CREATE POLICY "admin write resources" ON public.resources
TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Telegram bots: public read enabled, admin all
DROP POLICY IF EXISTS "public read enabled bots" ON public.telegram_bots;
CREATE POLICY "public read enabled bots" ON public.telegram_bots FOR SELECT
TO anon, authenticated USING (enabled = true OR public.is_admin());

DROP POLICY IF EXISTS "admin write bots" ON public.telegram_bots;
CREATE POLICY "admin write bots" ON public.telegram_bots
TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Contact messages
DROP POLICY IF EXISTS "public send contact" ON public.contact_messages;
CREATE POLICY "public send contact" ON public.contact_messages FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "owner read contact" ON public.contact_messages;
CREATE POLICY "owner read contact" ON public.contact_messages FOR SELECT
TO authenticated USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "admin update contact" ON public.contact_messages;
CREATE POLICY "admin update contact" ON public.contact_messages FOR UPDATE
TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admin delete contact" ON public.contact_messages;
CREATE POLICY "admin delete contact" ON public.contact_messages FOR DELETE
TO authenticated USING (public.is_admin());

-- Newsletter
DROP POLICY IF EXISTS "public subscribe" ON public.newsletter_subscribers;
CREATE POLICY "public subscribe" ON public.newsletter_subscribers FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "admin read newsletter" ON public.newsletter_subscribers;
CREATE POLICY "admin read newsletter" ON public.newsletter_subscribers FOR SELECT
TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "admin update newsletter" ON public.newsletter_subscribers;
CREATE POLICY "admin update newsletter" ON public.newsletter_subscribers FOR UPDATE
TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admin delete newsletter" ON public.newsletter_subscribers;
CREATE POLICY "admin delete newsletter" ON public.newsletter_subscribers FOR DELETE
TO authenticated USING (public.is_admin());

-- Notifications: owner scoped
DROP POLICY IF EXISTS "owner read notifications" ON public.notifications;
CREATE POLICY "owner read notifications" ON public.notifications FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "owner update notifications" ON public.notifications;
CREATE POLICY "owner update notifications" ON public.notifications FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "owner delete notifications" ON public.notifications;
CREATE POLICY "owner delete notifications" ON public.notifications FOR DELETE
TO authenticated USING (auth.uid() = user_id);

-- Saved resources: owner scoped
DROP POLICY IF EXISTS "owner read saved" ON public.saved_resources;
CREATE POLICY "owner read saved" ON public.saved_resources FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "owner insert saved" ON public.saved_resources;
CREATE POLICY "owner insert saved" ON public.saved_resources FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "owner delete saved" ON public.saved_resources;
CREATE POLICY "owner delete saved" ON public.saved_resources FOR DELETE
TO authenticated USING (auth.uid() = user_id);

-- Article views: owner scoped
DROP POLICY IF EXISTS "owner read views" ON public.article_views;
CREATE POLICY "owner read views" ON public.article_views FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "owner insert views" ON public.article_views;
CREATE POLICY "owner insert views" ON public.article_views FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "owner delete views" ON public.article_views;
CREATE POLICY "owner delete views" ON public.article_views FOR DELETE
TO authenticated USING (auth.uid() = user_id);

-- Admin logs
DROP POLICY IF EXISTS "admin read logs" ON public.admin_activity_logs;
CREATE POLICY "admin read logs" ON public.admin_activity_logs FOR SELECT
TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "admin insert logs" ON public.admin_activity_logs;
CREATE POLICY "admin insert logs" ON public.admin_activity_logs FOR INSERT
TO authenticated WITH CHECK (public.is_admin());

-- Site settings
DROP POLICY IF EXISTS "public read settings" ON public.site_settings;
CREATE POLICY "public read settings" ON public.site_settings FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "admin update settings" ON public.site_settings;
CREATE POLICY "admin update settings" ON public.site_settings FOR UPDATE
TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ============ GRANTS ============
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (full_name, avatar_url, bio, newsletter_opt_in) ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.articles TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.resources TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.telegram_bots TO anon, authenticated;
GRANT INSERT ON public.contact_messages TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.contact_messages TO authenticated;
GRANT INSERT ON public.newsletter_subscribers TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.newsletter_subscribers TO authenticated;
GRANT SELECT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.saved_resources TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.article_views TO authenticated;
GRANT SELECT, INSERT ON public.admin_activity_logs TO authenticated;
GRANT SELECT ON public.site_settings TO anon, authenticated;
GRANT UPDATE ON public.site_settings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO service_role;

REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;