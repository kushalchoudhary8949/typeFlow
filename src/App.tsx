import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CookieConsent } from './components/CookieConsent';
import { AuthModal } from './components/AuthModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomePage } from './pages/HomePage';
import { PracticePage } from './pages/PracticePage';
import { LessonsPage } from './pages/LessonsPage';
import { TypingToolsPage } from './pages/TypingToolsPage';
import { ArticlesPage } from './pages/ArticlesPage';
import { ArticleDetailPage } from './pages/ArticleDetailPage';
import { DashboardPage } from './pages/DashboardPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { SupportPage } from './pages/SupportPage';
import { FaqPage } from './pages/FaqPage';
import {
  CookiePolicyPage,
  DisclaimerPage,
  PrivacyPolicyPage,
  TermsPage,
} from './pages/LegalPages';
import { NotFoundPage } from './pages/NotFoundPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { WeeklyChampionsPage } from './pages/WeeklyChampionsPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    document.documentElement.classList.remove('typing-focused');
    document.documentElement.style.overflow = '';
  }, [pathname]);
  return null;
}

function AppShell() {
  const { pathname } = useLocation();

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return (
      <ErrorBoundary>
        <Routes>
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/*" element={<AdminDashboardPage />} />
        </Routes>
      </ErrorBoundary>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#323437] text-[#d1d0c5]">
      <div className="zen-fade-out">
        <Header />
      </div>
      <main className="flex-1">
        <ErrorBoundary>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/test" element={<HomePage isDedicatedTestRoute />} />
            <Route path="/champions" element={<WeeklyChampionsPage />} />
            <Route path="/practice" element={<PracticePage />} />
            <Route path="/practice/:category" element={<PracticePage />} />
            <Route path="/lessons" element={<LessonsPage />} />
            <Route path="/typing-tools" element={<TypingToolsPage />} />
            <Route path="/typing-tools/:tool" element={<TypingToolsPage />} />
            <Route path="/articles" element={<ArticlesPage />} />
            <Route path="/articles/:slug" element={<ArticleDetailPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/support" element={<SupportPage />} />
            <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
            <Route path="/terms-and-conditions" element={<TermsPage />} />
            <Route path="/cookie-policy" element={<CookiePolicyPage />} />
            <Route path="/disclaimer" element={<DisclaimerPage />} />
            <Route path="/faq" element={<FaqPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </ErrorBoundary>
      </main>
      <div className="zen-fade-out">
        <Footer />
      </div>
      <div className="zen-fade-out">
        <CookieConsent />
      </div>
      <AuthModal />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <ScrollToTop />
        <AppShell />
      </AppProvider>
    </BrowserRouter>
  );
}
