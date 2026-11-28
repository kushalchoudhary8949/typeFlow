import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  BarChart3,
  FileSpreadsheet,
  Keyboard,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Moon,
  Settings,
  ShieldAlert,
  Sun,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { SeoHead } from '../../components/SeoHead';
import { useApp } from '../../context/AppContext';
import { useAdminData } from '../../hooks/useAdminData';
import type { EnrichedAdminUser } from '../../utils/adminMetrics';
import { AdminOverviewSection } from '../../components/admin/AdminOverviewSection';
import { AdminUsersSection } from '../../components/admin/AdminUsersSection';
import { AdminUserProfileModal } from '../../components/admin/AdminUserProfileModal';
import { AdminLiveActivitySection } from '../../components/admin/AdminLiveActivitySection';
import { AdminAnalyticsSection } from '../../components/admin/AdminAnalyticsSection';
import { AdminReportsSection } from '../../components/admin/AdminReportsSection';
import { AdminSettingsSection } from '../../components/admin/AdminSettingsSection';
import { AdminWeeklyRewardsSection } from '../../components/admin/AdminWeeklyRewardsSection';

type AdminTab = 'overview' | 'users' | 'live' | 'analytics' | 'weekly' | 'reports' | 'settings';

const ADMIN_THEME_KEY = 'typeflow_admin_theme_v1';

const NAV_ITEMS: Array<{
  id: AdminTab;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'live', label: 'Live Activity', icon: Activity },
  { id: 'analytics', label: 'Typing Analytics', icon: BarChart3 },
  { id: 'weekly', label: 'Weekly Rewards', icon: Trophy },
  { id: 'reports', label: 'Reports', icon: FileSpreadsheet },
  { id: 'settings', label: 'Admin Settings', icon: Settings },
];

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const {
    authReady,
    firebaseUser,
    isAdmin,
    isBootstrappedAdmin,
    authLoading,
    signInWithGoogle,
    logout,
  } = useApp();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [authError, setAuthError] = useState('');
  const [isDarkTheme, setIsDarkTheme] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(ADMIN_THEME_KEY);
      return saved === null ? true : saved === 'dark';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkTheme);
    try {
      localStorage.setItem(ADMIN_THEME_KEY, isDarkTheme ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
    return () => {
      document.documentElement.classList.add('dark');
    };
  }, [isDarkTheme]);

  const {
    users,
    results,
    activityEvents,
    auditLogs,
    adminRoles,
    settings,
    weeklySettings,
    weeklyCompetitions,
    weeklyWinners,
    currentWeekWindow,
    weeklyAnalytics,
    loading,
    errorMsg,
    lastSyncedAt,
    mutatingId,
    setUserStatus,
    deleteUserRecord,
    setUserAdminRole,
    saveSettings,
    saveWeeklySettings,
    calculateWeeklyWinners,
    approveWeeklyWinners,
    rejectWeeklyWinners,
    publishWeeklyWinners,
    logReportExport,
  } = useAdminData();

  const selectedUser: EnrichedAdminUser | null =
    selectedUserId ? users.find((u) => u.uid === selectedUserId) ?? null : null;

  async function handleAdminSignIn() {
    setAuthError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Could not complete sign-in. Allow popups and try again.'
      );
    }
  }

  async function handleLogout() {
    await logout();
    navigate('/admin');
  }

  const themeWrapperClass = isDarkTheme ? 'dark' : '';

  // Auth Gate (Loading / Unauthenticated / Unauthorized Ordinary User)
  if (!authReady) {
    return (
      <div className={themeWrapperClass}>
        <SeoHead
          title="Admin Console – HorseTyping"
          description="HorseTyping Administrator Dashboard."
          canonicalPath="/admin"
        />
        <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 text-slate-800 dark:bg-[#1e2022] dark:text-[#d1d0c5]">
          <div className="text-sm text-slate-500 dark:text-[#9ea0a6]">
            Verifying administrator session...
          </div>
        </div>
      </div>
    );
  }

  if (!firebaseUser || !isAdmin) {
    return (
      <div className={themeWrapperClass}>
        <SeoHead
          title="Admin Sign In – HorseTyping"
          description="Protected administrator portal for HorseTyping."
          canonicalPath="/admin"
        />
        <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12 text-slate-900 dark:bg-[#1e2022] dark:text-[#d1d0c5]">
          <div className="mb-6 flex items-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900 hover:text-amber-600 dark:text-[#d1d0c5] dark:hover:text-[#e2b714]"
            >
              <Keyboard className="h-5 w-5 text-[#e2b714]" aria-hidden="true" />
              <span>HorseTyping Admin</span>
            </Link>
            <button
              type="button"
              onClick={() => setIsDarkTheme((prev) => !prev)}
              aria-label={isDarkTheme ? 'Switch to light theme' : 'Switch to dark theme'}
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-100 dark:border-[#3d4044] dark:bg-[#26282b] dark:text-[#9ea0a6]"
            >
              {isDarkTheme ? (
                <Sun className="h-4 w-4 text-[#e2b714]" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-[#3d4044] dark:bg-[#26282b]">
            {!firebaseUser ? (
              <>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-[#e2b714]/15 dark:text-[#e2b714]">
                  <Lock className="h-5 w-5" aria-hidden="true" />
                </div>
                <h1 className="mt-4 text-xl font-bold">Administrator Login</h1>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-[#9ea0a6]">
                  Sign in with an authorized HorseTyping administrator Google account to access real-time user management, live typing analytics, and audit controls.
                </p>

                {authError && (
                  <div
                    role="alert"
                    className="mt-4 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-[#ca4754]/50 dark:bg-[#ca4754]/10 dark:text-[#f28b95]"
                  >
                    {authError}
                  </div>
                )}

                <button
                  type="button"
                  disabled={authLoading}
                  onClick={() => void handleAdminSignIn()}
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-[#e2b714] px-4 py-2.5 text-sm font-semibold text-[#1e2022] hover:bg-[#f0c729] disabled:opacity-60"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                    />
                  </svg>
                  <span>{authLoading ? 'Signing in...' : 'Sign In with Google'}</span>
                </button>
              </>
            ) : (
              <>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-100 text-rose-700 dark:bg-[#ca4754]/20 dark:text-[#f28b95]">
                  <ShieldAlert className="h-5 w-5" aria-hidden="true" />
                </div>
                <h1 className="mt-4 text-xl font-bold">Access Denied</h1>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-[#9ea0a6]">
                  The signed-in account (
                  <span className="font-mono font-medium text-slate-800 dark:text-[#d1d0c5]">
                    {firebaseUser.email}
                  </span>
                  ) does not have administrator permissions for HorseTyping.
                </p>

                <div className="mt-6 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="rounded-lg bg-[#e2b714] px-4 py-2 text-xs font-semibold text-[#1e2022] hover:bg-[#f0c729]"
                  >
                    Switch Account
                  </button>
                  <Link
                    to="/"
                    className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-[#3d4044] dark:text-[#d1d0c5] dark:hover:bg-[#323437]"
                  >
                    Return to HorseTyping
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  const activeNavMeta = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-[#3d4044]">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-base font-bold tracking-tight text-slate-900 dark:text-[#d1d0c5]"
          >
            <Keyboard className="h-5 w-5 text-[#e2b714]" aria-hidden="true" />
            <span>HorseTyping</span>
            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-[#e2b714]/15 dark:text-[#e2b714]">
              Admin
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close admin sidebar"
            className="rounded-md p-1 text-slate-500 lg:hidden dark:text-[#9ea0a6]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Admin navigation" className="space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-[#e2b714] font-semibold text-[#1e2022]'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-[#9ea0a6] dark:hover:bg-[#323437] dark:hover:text-[#d1d0c5]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-slate-200 p-3 dark:border-[#3d4044]">
        <div className="px-3 py-1.5">
          <div className="truncate text-xs font-semibold text-slate-800 dark:text-[#d1d0c5]">
            {firebaseUser.displayName || 'Administrator'}
          </div>
          <div className="truncate font-mono text-[11px] text-slate-500 dark:text-[#9ea0a6]">
            {firebaseUser.email}
          </div>
        </div>
        <Link
          to="/"
          className="flex w-full items-center gap-2.5 rounded-lg px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-[#9ea0a6] dark:hover:bg-[#323437] dark:hover:text-[#d1d0c5]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to HorseTyping</span>
        </Link>
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="flex w-full items-center gap-2.5 rounded-lg px-3.5 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-[#f28b95] dark:hover:bg-[#ca4754]/15"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className={themeWrapperClass}>
      <SeoHead
        title={`${activeNavMeta.label} – HorseTyping Admin`}
        description="HorseTyping Administrator Dashboard for user monitoring, typing analytics, and platform moderation."
        canonicalPath="/admin"
      />

      <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-[#1e2022] dark:text-[#d1d0c5]">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block dark:border-[#3d4044] dark:bg-[#26282b]">
          <div className="sticky top-0 h-screen">{renderSidebarContent()}</div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/50"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-50 h-full w-64 border-r border-slate-200 bg-white dark:border-[#3d4044] dark:bg-[#26282b]">
              {renderSidebarContent()}
            </aside>
          </div>
        )}

        {/* Main Workspace */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Bar */}
          <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 py-3.5 backdrop-blur sm:px-6 dark:border-[#3d4044] dark:bg-[#26282b]/95">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open admin navigation"
                className="rounded-lg border border-slate-200 p-2 text-slate-600 lg:hidden dark:border-[#3d4044] dark:text-[#9ea0a6]"
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
              </button>
              <div>
                <h1 className="text-base font-bold sm:text-lg">{activeNavMeta.label}</h1>
                <p className="hidden text-[11px] text-slate-500 sm:block dark:text-[#9ea0a6]">
                  Connected to HorseTyping Cloud Firestore ({users.length} users · {results.length} sessions)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsDarkTheme((prev) => !prev)}
                aria-label={isDarkTheme ? 'Switch to light mode' : 'Switch to dark mode'}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-[#3d4044] dark:bg-[#1e2022] dark:text-[#d1d0c5] dark:hover:bg-[#323437]"
              >
                {isDarkTheme ? (
                  <>
                    <Sun className="h-3.5 w-3.5 text-[#e2b714]" aria-hidden="true" />
                    <span className="hidden sm:inline">Light</span>
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Dark</span>
                  </>
                )}
              </button>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 p-4 sm:p-6">
            {errorMsg && (
              <div
                role="alert"
                className="mb-5 rounded-xl border border-rose-300 bg-rose-50 p-4 text-xs text-rose-700 dark:border-[#ca4754]/50 dark:bg-[#ca4754]/10 dark:text-[#f28b95]"
              >
                {errorMsg}
              </div>
            )}

            {activeTab === 'overview' && (
              <AdminOverviewSection
                users={users}
                results={results}
                events={activityEvents}
                weeklyAnalytics={weeklyAnalytics}
                loading={loading}
                onSelectUser={(u) => setSelectedUserId(u.uid)}
                onNavigateTab={(t) => setActiveTab(t)}
              />
            )}

            {activeTab === 'users' && (
              <AdminUsersSection
                users={users}
                currentAdminUid={firebaseUser.uid}
                mutatingId={mutatingId}
                onSelectUser={(u) => setSelectedUserId(u.uid)}
                onToggleStatus={setUserStatus}
                onDeleteUser={deleteUserRecord}
                onLogExport={logReportExport}
              />
            )}

            {activeTab === 'live' && (
              <AdminLiveActivitySection
                users={users}
                results={results}
                events={activityEvents}
                settings={settings}
                lastSyncedAt={lastSyncedAt}
                onSelectUser={(u) => setSelectedUserId(u.uid)}
              />
            )}

            {activeTab === 'analytics' && (
              <AdminAnalyticsSection
                users={users}
                results={results}
                events={activityEvents}
                onSelectUser={(u) => setSelectedUserId(u.uid)}
              />
            )}

            {activeTab === 'weekly' && (
              <AdminWeeklyRewardsSection
                users={users}
                results={results}
                weeklySettings={weeklySettings}
                weeklyCompetitions={weeklyCompetitions}
                weeklyWinners={weeklyWinners}
                currentWeekWindow={currentWeekWindow}
                weeklyAnalytics={weeklyAnalytics}
                mutatingId={mutatingId}
                onSaveWeeklySettings={saveWeeklySettings}
                onCalculateWinners={calculateWeeklyWinners}
                onApproveWinners={approveWeeklyWinners}
                onRejectWinners={rejectWeeklyWinners}
                onPublishWinners={publishWeeklyWinners}
                onSelectUser={(u) => setSelectedUserId(u.uid)}
              />
            )}

            {activeTab === 'reports' && (
              <AdminReportsSection
                users={users}
                results={results}
                onLogExport={logReportExport}
              />
            )}

            {activeTab === 'settings' && (
              <AdminSettingsSection
                settings={settings}
                adminRoles={adminRoles}
                auditLogs={auditLogs}
                mutatingId={mutatingId}
                onSaveSettings={saveSettings}
              />
            )}
          </main>
        </div>
      </div>

      {selectedUser && (
        <AdminUserProfileModal
          user={selectedUser}
          results={results}
          events={activityEvents}
          currentAdminUid={firebaseUser.uid}
          canManageRoles={isBootstrappedAdmin}
          mutatingId={mutatingId}
          onClose={() => setSelectedUserId(null)}
          onToggleStatus={setUserStatus}
          onToggleRole={setUserAdminRole}
          onDeleteUser={deleteUserRecord}
        />
      )}
    </div>
  );
}
