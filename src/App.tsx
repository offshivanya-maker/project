import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Spinner } from '@/components/ui';

import { HomePage } from '@/pages/HomePage';
import { AboutPage } from '@/pages/AboutPage';
import { CybersecurityPage } from '@/pages/TopicPages';
import { EthicalHackingPage } from '@/pages/TopicPages';
import { OsintPage } from '@/pages/TopicPages';
import { ToolsPage } from '@/pages/ToolsPage';
import { CoursesPage } from '@/pages/CoursesPage';
import { TelegramPage } from '@/pages/TelegramPage';
import { CommunityPage } from '@/pages/CommunityPage';
import { BlogPage, ArticlePage } from '@/pages/BlogPage';
import { ContactPage } from '@/pages/ContactPage';
import { PrivacyPage } from '@/pages/PrivacyPage';
import { TermsPage } from '@/pages/TermsPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { SignupPage } from '@/pages/auth/SignupPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage';
import { DashboardPage } from '@/pages/dashboard/DashboardPage';
import { AdminLayout } from '@/pages/admin/AdminLayout';
import { AdminOverview } from '@/pages/admin/AdminOverview';
import { AdminUsers } from '@/pages/admin/AdminUsers';
import { AdminContent } from '@/pages/admin/AdminContent';
import { AdminTelegram } from '@/pages/admin/AdminTelegram';
import { AdminContacts } from '@/pages/admin/AdminContacts';
import { AdminEmail } from '@/pages/admin/AdminEmail';
import { AdminSettings } from '@/pages/admin/AdminSettings';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);
  return null;
}

function Protected({ children, adminOnly = false }: { children: React.ReactNode; adminOnly?: boolean }) {
  const { session, profile, loading, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) return <div className="min-h-screen bg-ink-900"><Spinner label="Verifying access..." /></div>;
  if (!session) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/dashboard" replace />;

  return <>{children}</>;
}

function Shell() {
  return (
    <div className="flex min-h-screen flex-col bg-ink-900">
      <ScrollToTop />
      <Header />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/cybersecurity" element={<CybersecurityPage />} />
          <Route path="/ethical-hacking" element={<EthicalHackingPage />} />
          <Route path="/osint" element={<OsintPage />} />
          <Route path="/tools" element={<ToolsPage />} />
          <Route path="/courses" element={<CoursesPage />} />
          <Route path="/telegram" element={<TelegramPage />} />
          <Route path="/community" element={<CommunityPage />} />
          <Route path="/blog" element={<BlogPage />} />
          <Route path="/blog/:slug" element={<ArticlePage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route
            path="/dashboard"
            element={
              <Protected>
                <DashboardPage />
              </Protected>
            }
          />
          <Route
            path="/admin/*"
            element={
              <Protected adminOnly>
                <AdminLayout />
              </Protected>
            }
          >
            <Route index element={<AdminOverview />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="content" element={<AdminContent />} />
            <Route path="telegram" element={<AdminTelegram />} />
            <Route path="contacts" element={<AdminContacts />} />
            <Route path="email" element={<AdminEmail />} />
            <Route path="settings" element={<AdminSettings />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Shell />
      </BrowserRouter>
    </AuthProvider>
  );
}
