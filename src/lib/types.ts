export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  role: 'user' | 'admin';
  status: 'active' | 'suspended';
  newsletter_opt_in: boolean;
  created_at: string;
  updated_at: string;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
};

export type Article = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string | null;
  cover_image_url: string | null;
  type: 'article' | 'tutorial' | 'course';
  status: 'draft' | 'published';
  tags: string[];
  views: number;
  category_id: string | null;
  author_id: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Resource = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  url: string;
  category: string | null;
  icon: string | null;
  featured: boolean;
  created_at: string;
};

export type TelegramBot = {
  id: string;
  name: string;
  username: string;
  description: string | null;
  avatar_url: string | null;
  features: string[];
  category: string | null;
  enabled: boolean;
  created_at: string;
  updated_at: string;
};

export type ContactMessage = {
  id: string;
  user_id: string | null;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'read' | 'replied';
  created_at: string;
};

export type NewsletterSubscriber = {
  id: string;
  email: string;
  status: 'subscribed' | 'unsubscribed';
  subscribed_at: string;
  unsubscribed_at: string | null;
};

export type Notification = {
  id: string;
  user_id: string;
  title: string;
  message: string | null;
  type: string;
  read: boolean;
  created_at: string;
};

export type SavedResource = {
  id: string;
  user_id: string;
  resource_id: string;
  created_at: string;
};

export type ArticleView = {
  id: string;
  user_id: string;
  article_id: string;
  viewed_at: string;
};

export type AdminActivityLog = {
  id: string;
  admin_id: string | null;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
};

export type SiteSettings = {
  id: number;
  site_name: string;
  logo_url: string | null;
  contact_email: string | null;
  telegram_channel_url: string | null;
  telegram_group_url: string | null;
  social_links: {
    twitter?: string;
    github?: string;
    discord?: string;
    youtube?: string;
    linkedin?: string;
  };
  seo_title: string | null;
  seo_description: string | null;
  updated_at: string;
};
