import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  deleteUser,
  onAuthStateChanged,
  reauthenticateWithPopup,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  computeDashboardMetrics,
  type ComputedDashboardStats,
  type StoredTestRecord,
  type WeeklyDayStat,
} from '../utils/dashboardMetrics';
import type { TestResultSummary } from '../utils/typingEngine';
import { isPracticeResult, type UserRole, type UserStatus } from '../utils/adminMetrics';
import {
  DEFAULT_WEEKLY_REWARDS_CONFIG,
  getWeekWindowForDate,
  isTestResultValidForCompetition,
  sanitizeAvatarUrl,
  type UserNotificationRecord,
  type WeeklyRewardsConfig,
} from '../utils/weeklyChampions';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'kushal.choudhary8949@gmail.com';

export interface CookiePreferences {
  essential: true;
  analytics: boolean;
  advertising: boolean;
  decided: boolean;
  updatedAt?: string;
}

export interface ShortcutConfig {
  restartCombo: 'tab-enter' | 'alt-r' | 'ctrl-enter';
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  avatarUrl?: string;
  dailyGoalWpm: number;
  dailyGoalMinutes: number;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
  lastLoginAt: string;
  lastActiveAt: string;
}

export interface DashboardPayload {
  user: UserProfile;
  stats: ComputedDashboardStats;
  weeklyPerformance: WeeklyDayStat[];
  history: StoredTestRecord[];
}

export interface RecordedTestOutcome {
  wpm: number;
  rawWpm: number;
  accuracy: number;
  consistency: number;
  validForWeekly: boolean;
  weekId: string;
  rejectionReason?: string;
}

interface AppContextValue {
  cookiePrefs: CookiePreferences;
  isCookieModalOpen: boolean;
  openCookieModal: () => void;
  closeCookieModal: () => void;
  acceptAllCookies: () => void;
  rejectNonEssentialCookies: () => void;
  saveCustomCookies: (analytics: boolean, advertising: boolean) => void;
  shortcuts: ShortcutConfig;
  setShortcuts: (next: ShortcutConfig) => void;
  guestHistory: TestResultSummary[];
  recordCompletedTest: (result: TestResultSummary) => Promise<RecordedTestOutcome | void>;
  clearGuestHistory: () => void;
  contactEmail: string;
  adsenseConfigured: boolean;
  authReady: boolean;
  firebaseUser: User | null;
  dashboard: DashboardPayload | null;
  weeklySettings: WeeklyRewardsConfig;
  notifications: UserNotificationRecord[];
  unreadNotificationCount: number;
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  isAdmin: boolean;
  isBootstrappedAdmin: boolean;
  isSuspended: boolean;
  authLoading: boolean;
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  updateGoal: (dailyGoalWpm: number, dailyGoalMinutes: number, displayName?: string) => Promise<void>;
  deleteAccount: () => Promise<void>;
  isTypingFocused: boolean;
  setIsTypingFocused: (active: boolean) => void;
}

const COOKIE_STORAGE_KEY = 'typeflow_cookie_consent_v1';
const SHORTCUT_STORAGE_KEY = 'typeflow_shortcuts_v1';
const GUEST_HISTORY_STORAGE_KEY = 'typeflow_guest_history_v1';

const VALID_MODES = new Set(['words', 'sentences', 'paragraphs', 'punctuation', 'numbers', 'custom']);
const VALID_DIFFICULTIES = new Set(['beginner', 'intermediate', 'advanced', 'expert']);

const DEFAULT_COOKIE_PREFS: CookiePreferences = {
  essential: true,
  analytics: false,
  advertising: false,
  decided: false,
};

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function timestampToIso(value: unknown, fallback?: string): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string' && value.length > 0) return value;
  return fallback ?? new Date().toISOString();
}

function makeDocId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

async function emitActivityEvent(params: {
  userId: string;
  userName: string;
  userEmail: string;
  eventType: 'register' | 'login' | 'test_completed' | 'practice_completed' | 'profile_updated';
  wpm?: number;
  accuracy?: number;
  mode?: string;
  exerciseTitle?: string;
}): Promise<void> {
  const eventId = makeDocId('ev');
  const payload: Record<string, unknown> = {
    id: eventId,
    userId: params.userId,
    userName: (params.userName || 'HorseTyping User').slice(0, 80),
    userEmail: (params.userEmail || 'user@horsetyping.tech').slice(0, 160),
    eventType: params.eventType,
    createdAt: serverTimestamp(),
  };
  if (typeof params.wpm === 'number' && Number.isFinite(params.wpm)) {
    payload.wpm = Math.max(0, Math.min(350, Math.round(params.wpm)));
  }
  if (typeof params.accuracy === 'number' && Number.isFinite(params.accuracy)) {
    payload.accuracy = Math.max(0, Math.min(100, Math.round(params.accuracy * 10) / 10));
  }
  if (params.mode) {
    payload.mode = params.mode.slice(0, 32);
  }
  if (params.exerciseTitle) {
    payload.exerciseTitle = params.exerciseTitle.slice(0, 120);
  }
  try {
    await setDoc(doc(db, 'activityEvents', eventId), payload);
  } catch {
    // Non-blocking activity telemetry
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [cookiePrefs, setCookiePrefs] = useState<CookiePreferences>(() => {
    try {
      const raw = localStorage.getItem(COOKIE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<CookiePreferences>;
        return {
          essential: true,
          analytics: Boolean(parsed.analytics),
          advertising: Boolean(parsed.advertising),
          decided: Boolean(parsed.decided),
          updatedAt: parsed.updatedAt,
        };
      }
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_COOKIE_PREFS;
  });

  const [isCookieModalOpen, setIsCookieModalOpen] = useState(false);

  const [shortcuts, setShortcutsState] = useState<ShortcutConfig>(() => {
    try {
      const raw = localStorage.getItem(SHORTCUT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ShortcutConfig>;
        if (
          parsed.restartCombo === 'tab-enter' ||
          parsed.restartCombo === 'alt-r' ||
          parsed.restartCombo === 'ctrl-enter'
        ) {
          return { restartCombo: parsed.restartCombo };
        }
      }
    } catch {
      // Ignore
    }
    return { restartCombo: 'tab-enter' };
  });

  const [guestHistory, setGuestHistory] = useState<TestResultSummary[]>(() => {
    try {
      const raw = localStorage.getItem(GUEST_HISTORY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.slice(0, 30);
      }
    } catch {
      // Ignore
    }
    return [];
  });

  const [contactEmail, setContactEmail] = useState('support@horsetyping.tech');
  const [adsenseConfigured, setAdsenseConfigured] = useState(
    Boolean(import.meta.env.VITE_ADSENSE_PUBLISHER_ID)
  );

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [hasAdminGrant, setHasAdminGrant] = useState(false);
  const [firestoreResults, setFirestoreResults] = useState<StoredTestRecord[]>([]);
  const [weeklySettings, setWeeklySettings] = useState<WeeklyRewardsConfig>(DEFAULT_WEEKLY_REWARDS_CONFIG);
  const [notifications, setNotifications] = useState<UserNotificationRecord[]>([]);
  const [authLoading, setAuthLoading] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isTypingFocused, setIsTypingFocused] = useState(false);

  const firestoreResultsRef = useRef<StoredTestRecord[]>([]);
  firestoreResultsRef.current = firestoreResults;

  const userProfileRef = useRef<UserProfile | null>(null);
  userProfileRef.current = userProfile;

  const weeklySettingsRef = useRef<WeeklyRewardsConfig>(weeklySettings);
  weeklySettingsRef.current = weeklySettings;

  const loggedSessionUidRef = useRef<string | null>(null);

  useEffect(() => {
    const unsubWeeklySettings = onSnapshot(
      doc(db, 'weeklySettings', 'config'),
      (snap) => {
        if (!snap.exists()) {
          setWeeklySettings(DEFAULT_WEEKLY_REWARDS_CONFIG);
          return;
        }
        const data = snap.data();
        setWeeklySettings({
          enabled: typeof data.enabled === 'boolean' ? data.enabled : true,
          timezone: String(data.timezone || DEFAULT_WEEKLY_REWARDS_CONFIG.timezone),
          minAccuracy: Number(data.minAccuracy ?? 90),
          minTests: Number(data.minTests ?? 3),
          minWpm: Number(data.minWpm ?? 20),
          prize1Title: String(data.prize1Title || DEFAULT_WEEKLY_REWARDS_CONFIG.prize1Title),
          prize1Description: String(
            data.prize1Description || DEFAULT_WEEKLY_REWARDS_CONFIG.prize1Description
          ),
          prize2Title: String(data.prize2Title || DEFAULT_WEEKLY_REWARDS_CONFIG.prize2Title),
          prize2Description: String(
            data.prize2Description || DEFAULT_WEEKLY_REWARDS_CONFIG.prize2Description
          ),
          prize3Title: String(data.prize3Title || DEFAULT_WEEKLY_REWARDS_CONFIG.prize3Title),
          prize3Description: String(
            data.prize3Description || DEFAULT_WEEKLY_REWARDS_CONFIG.prize3Description
          ),
          updatedByUid: typeof data.updatedByUid === 'string' ? data.updatedByUid : undefined,
          updatedAt: data.updatedAt ? timestampToIso(data.updatedAt) : undefined,
        });
      },
      () => {
        // Fallback to defaults if config doc hasn't been created yet
      }
    );
    return () => unsubWeeklySettings();
  }, []);

  useEffect(() => {
    fetch('/api/config/public')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.contactEmail) setContactEmail(data.contactEmail);
        if (typeof data?.adsenseConfigured === 'boolean') {
          setAdsenseConfigured(
            data.adsenseConfigured || Boolean(import.meta.env.VITE_ADSENSE_PUBLISHER_ID)
          );
        }
      })
      .catch(() => {
        // Keep defaults
      });
  }, []);

  // Listen to Firebase Auth state changes and synchronize Firestore profile + testResults + notifications
  useEffect(() => {
    let unsubscribeResults: (() => void) | undefined;
    let unsubscribeProfile: (() => void) | undefined;
    let unsubscribeNotifications: (() => void) | undefined;

    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      if (unsubscribeResults) {
        unsubscribeResults();
        unsubscribeResults = undefined;
      }
      if (unsubscribeProfile) {
        unsubscribeProfile();
        unsubscribeProfile = undefined;
      }
      if (unsubscribeNotifications) {
        unsubscribeNotifications();
        unsubscribeNotifications = undefined;
      }

      setFirebaseUser(user);

      if (!user) {
        loggedSessionUidRef.current = null;
        setUserProfile(null);
        setHasAdminGrant(false);
        setFirestoreResults([]);
        setNotifications([]);
        setAuthReady(true);
        return;
      }

      const isPrimaryAdmin =
        user.emailVerified && user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL;
      const safeAvatar = sanitizeAvatarUrl(user.photoURL);

      try {
        const adminGrantSnap = await getDoc(doc(db, 'admins', user.uid));
        setHasAdminGrant(adminGrantSnap.exists());
      } catch {
        setHasAdminGrant(false);
      }

      const userPath = `users/${user.uid}`;
      const userDocRef = doc(db, 'users', user.uid);

      try {
        const snap = await getDoc(userDocRef);
        const nowIso = new Date().toISOString();

        if (snap.exists()) {
          const data = snap.data();
          const currentStatus: UserStatus =
            data.status === 'suspended'
              ? 'suspended'
              : data.status === 'inactive'
                ? 'inactive'
                : 'active';
          const currentRole: UserRole =
            data.role === 'admin' || isPrimaryAdmin ? 'admin' : 'user';

          const profileObj: UserProfile = {
            uid: user.uid,
            name: String(data.name || user.displayName || 'HorseTyping User').slice(0, 80),
            email: String(data.email || user.email || '').slice(0, 160),
            avatarUrl: sanitizeAvatarUrl(data.avatarUrl) || safeAvatar,
            dailyGoalWpm: Number(data.dailyGoalWpm || 60),
            dailyGoalMinutes: Number(data.dailyGoalMinutes || 15),
            role: currentRole,
            status: currentStatus,
            createdAt: timestampToIso(data.createdAt, nowIso),
            lastLoginAt: timestampToIso(data.lastLoginAt, nowIso),
            lastActiveAt: timestampToIso(data.lastActiveAt, nowIso),
          };
          setUserProfile(profileObj);

          if (currentStatus !== 'suspended' && loggedSessionUidRef.current !== user.uid) {
            loggedSessionUidRef.current = user.uid;
            const loginUpdate: Record<string, unknown> = {
              lastLoginAt: serverTimestamp(),
              lastActiveAt: serverTimestamp(),
              status: 'active',
              updatedAt: serverTimestamp(),
            };
            if (safeAvatar) {
              loginUpdate.avatarUrl = safeAvatar;
            }
            if (isPrimaryAdmin && data.role !== 'admin') {
              loginUpdate.role = 'admin';
            }
            try {
              await updateDoc(userDocRef, loginUpdate);
              void emitActivityEvent({
                userId: user.uid,
                userName: profileObj.name,
                userEmail: profileObj.email,
                eventType: 'login',
              });
            } catch {
              // Non-fatal login timestamp sync
            }
          }
        } else {
          const initialName = (user.displayName || user.email?.split('@')[0] || 'HorseTyping User')
            .trim()
            .slice(0, 80);
          const initialEmail = (user.email || 'user@horsetyping.tech').trim().slice(0, 160);
          const initialRole: UserRole = isPrimaryAdmin ? 'admin' : 'user';
          const newProfileDoc: Record<string, unknown> = {
            uid: user.uid,
            name: initialName,
            email: initialEmail,
            dailyGoalWpm: 60,
            dailyGoalMinutes: 15,
            role: initialRole,
            status: 'active',
            lastLoginAt: serverTimestamp(),
            lastActiveAt: serverTimestamp(),
            totalTests: 0,
            totalPracticeSessions: 0,
            totalPracticeSeconds: 0,
            avgWpm: 0,
            bestWpm: 0,
            avgAccuracy: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (safeAvatar) {
            newProfileDoc.avatarUrl = safeAvatar;
          }
          try {
            await setDoc(userDocRef, newProfileDoc);
            loggedSessionUidRef.current = user.uid;
            void emitActivityEvent({
              userId: user.uid,
              userName: initialName,
              userEmail: initialEmail,
              eventType: 'register',
            });
          } catch (writeErr) {
            handleFirestoreError(writeErr, OperationType.CREATE, userPath);
          }
          setUserProfile({
            uid: user.uid,
            name: initialName,
            email: initialEmail,
            avatarUrl: safeAvatar,
            dailyGoalWpm: 60,
            dailyGoalMinutes: 15,
            role: initialRole,
            status: 'active',
            createdAt: nowIso,
            lastLoginAt: nowIso,
            lastActiveAt: nowIso,
          });
        }
      } catch (readErr) {
        handleFirestoreError(readErr, OperationType.GET, userPath);
      }

      unsubscribeProfile = onSnapshot(
        userDocRef,
        (docSnap) => {
          if (!docSnap.exists()) return;
          const data = docSnap.data();
          const nowIso = new Date().toISOString();
          setUserProfile({
            uid: user.uid,
            name: String(data.name || user.displayName || 'HorseTyping User').slice(0, 80),
            email: String(data.email || user.email || '').slice(0, 160),
            avatarUrl: sanitizeAvatarUrl(data.avatarUrl) || safeAvatar,
            dailyGoalWpm: Number(data.dailyGoalWpm || 60),
            dailyGoalMinutes: Number(data.dailyGoalMinutes || 15),
            role: data.role === 'admin' || isPrimaryAdmin ? 'admin' : 'user',
            status:
              data.status === 'suspended'
                ? 'suspended'
                : data.status === 'inactive'
                  ? 'inactive'
                  : 'active',
            createdAt: timestampToIso(data.createdAt, nowIso),
            lastLoginAt: timestampToIso(data.lastLoginAt, nowIso),
            lastActiveAt: timestampToIso(data.lastActiveAt, nowIso),
          });
        },
        () => {
          // Ignore snapshot listener error during account deletion
        }
      );

      const resultsPath = `users/${user.uid}/testResults`;
      const resultsQuery = query(
        collection(db, 'users', user.uid, 'testResults'),
        where('userId', '==', user.uid)
      );

      unsubscribeResults = onSnapshot(
        resultsQuery,
        (snapshot) => {
          const items: StoredTestRecord[] = snapshot.docs
            .map((d) => {
              const data = d.data();
              return {
                id: d.id,
                userId: String(data.userId || user.uid),
                mode: String(data.mode || 'words'),
                difficulty: String(data.difficulty || 'intermediate'),
                sessionType: (data.sessionType === 'practice'
                  ? 'practice'
                  : data.sessionType === 'test'
                    ? 'test'
                    : d.id.startsWith('practice-')
                      ? 'practice'
                      : 'test') as 'test' | 'practice',
                exerciseTitle:
                  typeof data.exerciseTitle === 'string' ? data.exerciseTitle : undefined,
                durationSeconds: Number(data.durationSeconds || 30),
                elapsedSeconds: Number(data.elapsedSeconds || 30),
                wpm: Number(data.wpm || 0),
                rawWpm: Number(data.rawWpm || 0),
                accuracy: Number(data.accuracy || 100),
                correctChars: Number(data.correctChars || 0),
                incorrectChars: Number(data.incorrectChars || 0),
                totalChars: Number(data.totalChars || 0),
                consistency: Number(data.consistency || 0),
                createdAt: timestampToIso(data.createdAt),
              };
            })
            .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
          setFirestoreResults(items);
        },
        (error) => {
          handleFirestoreError(error, OperationType.LIST, resultsPath);
        }
      );

      const notifQuery = query(
        collection(db, 'userNotifications'),
        where('userId', '==', user.uid)
      );
      unsubscribeNotifications = onSnapshot(
        notifQuery,
        (snap) => {
          const items: UserNotificationRecord[] = snap.docs
            .map((d) => {
              const data = d.data();
              const rankNum = Number(data.rank || 1);
              return {
                id: d.id,
                userId: String(data.userId || user.uid),
                weekId: String(data.weekId || ''),
                weekLabel: String(data.weekLabel || ''),
                rank: (rankNum === 2 ? 2 : rankNum === 3 ? 3 : 1) as 1 | 2 | 3,
                prizeTitle: String(data.prizeTitle || ''),
                prizeDescription: String(data.prizeDescription || ''),
                wpm: Number(data.wpm || 0),
                accuracy: Number(data.accuracy || 0),
                title: String(data.title || 'Weekly Champions Winner'),
                message: String(data.message || ''),
                linkPath: String(data.linkPath || '/champions'),
                read: Boolean(data.read),
                createdAt: timestampToIso(data.createdAt),
                readAt: data.readAt ? timestampToIso(data.readAt) : undefined,
              };
            })
            .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
          setNotifications(items);
        },
        () => {
          // Graceful fallback if notification index or rules fail
        }
      );

      setAuthReady(true);
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeResults) unsubscribeResults();
      if (unsubscribeProfile) unsubscribeProfile();
      if (unsubscribeNotifications) unsubscribeNotifications();
    };
  }, []);

  const isBootstrappedAdmin = Boolean(
    firebaseUser?.emailVerified &&
      firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL
  );

  const isAdmin = Boolean(
    firebaseUser?.emailVerified && (isBootstrappedAdmin || hasAdminGrant || userProfile?.role === 'admin')
  );

  const isSuspended = userProfile?.status === 'suspended';

  const dashboard: DashboardPayload | null = React.useMemo(() => {
    if (!firebaseUser || !userProfile) return null;
    const { stats, weeklyPerformance } = computeDashboardMetrics(firestoreResults);
    return {
      user: userProfile,
      stats,
      weeklyPerformance,
      history: firestoreResults,
    };
  }, [firebaseUser, userProfile, firestoreResults]);

  const persistCookiePrefs = useCallback((next: CookiePreferences) => {
    setCookiePrefs(next);
    try {
      localStorage.setItem(COOKIE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  }, []);

  const acceptAllCookies = useCallback(() => {
    persistCookiePrefs({
      essential: true,
      analytics: true,
      advertising: true,
      decided: true,
      updatedAt: new Date().toISOString(),
    });
    setIsCookieModalOpen(false);
  }, [persistCookiePrefs]);

  const rejectNonEssentialCookies = useCallback(() => {
    persistCookiePrefs({
      essential: true,
      analytics: false,
      advertising: false,
      decided: true,
      updatedAt: new Date().toISOString(),
    });
    setIsCookieModalOpen(false);
  }, [persistCookiePrefs]);

  const saveCustomCookies = useCallback(
    (analytics: boolean, advertising: boolean) => {
      persistCookiePrefs({
        essential: true,
        analytics,
        advertising,
        decided: true,
        updatedAt: new Date().toISOString(),
      });
      setIsCookieModalOpen(false);
    },
    [persistCookiePrefs]
  );

  const setShortcuts = useCallback((next: ShortcutConfig) => {
    setShortcutsState(next);
    try {
      localStorage.setItem(SHORTCUT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  }, []);

  const clearGuestHistory = useCallback(() => {
    setGuestHistory([]);
    try {
      localStorage.removeItem(GUEST_HISTORY_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      setIsAuthModalOpen(false);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    loggedSessionUidRef.current = null;
    await signOut(auth);
  }, []);

  const recordCompletedTest = useCallback(
    async (result: TestResultSummary): Promise<RecordedTestOutcome | void> => {
      const currentUser = auth.currentUser;
      const activeSettings = weeklySettingsRef.current;
      let weekWindow = getWeekWindowForDate(new Date(), activeSettings.timezone);

      let cleanWpm = Math.max(0, Math.min(350, Math.round(result.wpm || 0)));
      let cleanRawWpm = Math.max(0, Math.min(400, Math.round(result.rawWpm || 0)));
      let cleanAcc = Math.max(0, Math.min(100, Math.round((result.accuracy ?? 100) * 10) / 10));
      let cleanCorrect = Math.max(0, Math.min(50000, Math.round(result.correctChars || 0)));
      let cleanIncorrect = Math.max(0, Math.min(50000, Math.round(result.incorrectChars || 0)));
      let cleanTotal = Math.max(0, Math.min(50000, Math.round(result.totalChars || 0)));
      let cleanConsistency = Math.max(0, Math.min(100, Math.round(result.consistency || 0)));
      let cleanElapsed = Math.max(
        0.1,
        Math.min(3600, Math.round((result.elapsedSeconds || 1) * 10) / 10)
      );
      let serverValidForWeekly = false;
      let rejectionReason: string | undefined;

      // Authoritative server-side calculation & validation when raw telemetry is available
      if (result.targetText && result.typedText) {
        try {
          const resp = await fetch('/api/typing/validate-and-score', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              uid: currentUser?.uid || 'guest',
              mode: result.mode,
              difficulty: result.difficulty,
              sessionType: result.sessionType || 'test',
              durationSeconds: result.durationSeconds,
              elapsedSeconds: result.elapsedSeconds,
              targetText: result.targetText,
              typedText: result.typedText,
              keystrokeCorrect: result.keystrokeCorrect ?? result.correctChars,
              keystrokeTotal: result.keystrokeTotal ?? result.totalChars,
              samples: result.samples,
              timezone: activeSettings.timezone,
            }),
          });
          if (resp.ok) {
            const serverData = await resp.json();
            cleanWpm = Number(serverData.wpm ?? cleanWpm);
            cleanRawWpm = Number(serverData.rawWpm ?? cleanRawWpm);
            cleanAcc = Number(serverData.accuracy ?? cleanAcc);
            cleanCorrect = Number(serverData.correctChars ?? cleanCorrect);
            cleanIncorrect = Number(serverData.incorrectChars ?? cleanIncorrect);
            cleanTotal = Number(serverData.totalChars ?? cleanTotal);
            cleanConsistency = Number(serverData.consistency ?? cleanConsistency);
            cleanElapsed = Number(serverData.elapsedSeconds ?? cleanElapsed);
            serverValidForWeekly = Boolean(serverData.validForWeekly);
            rejectionReason = serverData.rejectionReason;
            if (serverData.weekWindow?.weekId) {
              weekWindow = serverData.weekWindow;
            }
          }
        } catch {
          // Graceful offline fallback keeps local result accurate without faking server weekly validation
          serverValidForWeekly = false;
          rejectionReason = 'Server verification unavailable while offline.';
        }
      }

      if (serverValidForWeekly) {
        if (!activeSettings.enabled) {
          serverValidForWeekly = false;
          rejectionReason = 'Weekly competition is currently paused by an administrator.';
        } else if (cleanAcc < activeSettings.minAccuracy) {
          serverValidForWeekly = false;
          rejectionReason = `Accuracy ${cleanAcc}% is below the ${activeSettings.minAccuracy}% weekly minimum.`;
        } else if (cleanWpm < activeSettings.minWpm) {
          serverValidForWeekly = false;
          rejectionReason = `Speed ${cleanWpm} WPM is below the ${activeSettings.minWpm} WPM minimum.`;
        }
      }

      const sanitizedLocalResult: TestResultSummary = {
        ...result,
        wpm: cleanWpm,
        rawWpm: cleanRawWpm,
        accuracy: cleanAcc,
        correctChars: cleanCorrect,
        incorrectChars: cleanIncorrect,
        totalChars: cleanTotal,
        consistency: cleanConsistency,
        elapsedSeconds: cleanElapsed,
        weekId: weekWindow.weekId,
        validated: serverValidForWeekly,
        weeklyRejectionReason: rejectionReason,
      };

      setGuestHistory((prev) => {
        const next = [sanitizedLocalResult, ...prev].slice(0, 30);
        try {
          localStorage.setItem(GUEST_HISTORY_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }
        return next;
      });

      if (!currentUser || userProfileRef.current?.status === 'suspended') {
        return {
          wpm: cleanWpm,
          rawWpm: cleanRawWpm,
          accuracy: cleanAcc,
          consistency: cleanConsistency,
          validForWeekly: false,
          weekId: weekWindow.weekId,
          rejectionReason: currentUser
            ? 'Suspended accounts cannot submit to weekly competitions.'
            : 'Sign in with Google to participate in Weekly Champions.',
        };
      }

      const docId =
        result.sessionType === 'practice' ? makeDocId('practice') : makeDocId('res');
      const resultPath = `users/${currentUser.uid}/testResults/${docId}`;

      const safeMode = VALID_MODES.has(result.mode) ? result.mode : 'custom';
      const safeDifficulty = VALID_DIFFICULTIES.has(result.difficulty)
        ? result.difficulty
        : 'intermediate';
      const safeSessionType: 'test' | 'practice' =
        result.sessionType === 'practice' ? 'practice' : 'test';

      const payload: Record<string, unknown> = {
        id: docId,
        userId: currentUser.uid,
        mode: safeMode,
        difficulty: safeDifficulty,
        sessionType: safeSessionType,
        weekId: weekWindow.weekId,
        validated: serverValidForWeekly,
        durationSeconds: Math.max(1, Math.min(3600, Math.round(result.durationSeconds || 1))),
        elapsedSeconds: cleanElapsed,
        wpm: cleanWpm,
        rawWpm: cleanRawWpm,
        accuracy: cleanAcc,
        correctChars: cleanCorrect,
        incorrectChars: cleanIncorrect,
        totalChars: cleanTotal,
        consistency: cleanConsistency,
        createdAt: serverTimestamp(),
      };
      if (result.exerciseTitle) {
        payload.exerciseTitle = result.exerciseTitle.slice(0, 120);
      }

      try {
        await setDoc(doc(db, 'users', currentUser.uid, 'testResults', docId), payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, resultPath);
      }

      const newRecord: StoredTestRecord = {
        id: docId,
        userId: currentUser.uid,
        mode: safeMode,
        difficulty: safeDifficulty,
        sessionType: safeSessionType,
        exerciseTitle: result.exerciseTitle,
        durationSeconds: Number(payload.durationSeconds),
        elapsedSeconds: cleanElapsed,
        wpm: cleanWpm,
        rawWpm: cleanRawWpm,
        accuracy: cleanAcc,
        correctChars: cleanCorrect,
        incorrectChars: cleanIncorrect,
        totalChars: cleanTotal,
        consistency: cleanConsistency,
        createdAt: new Date().toISOString(),
      };

      const allWithNew = [newRecord, ...firestoreResultsRef.current];
      const totalTests = allWithNew.filter((r) => !isPracticeResult(r)).length;
      const totalPracticeSessions = allWithNew.filter((r) => isPracticeResult(r)).length;
      const totalPracticeSeconds = Math.round(
        allWithNew.reduce((s, r) => s + Number(r.elapsedSeconds || 0), 0)
      );
      const avgWpm = Math.round(
        allWithNew.reduce((s, r) => s + Number(r.wpm || 0), 0) / allWithNew.length
      );
      const bestWpm = Math.max(...allWithNew.map((r) => Number(r.wpm || 0)));
      const avgAccuracy =
        Math.round(
          (allWithNew.reduce((s, r) => s + Number(r.accuracy || 0), 0) / allWithNew.length) * 10
        ) / 10;

      try {
        await updateDoc(doc(db, 'users', currentUser.uid), {
          status: 'active',
          lastActiveAt: serverTimestamp(),
          totalTests,
          totalPracticeSessions,
          totalPracticeSeconds,
          avgWpm,
          bestWpm,
          avgAccuracy,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking aggregate sync
      }

      const profile = userProfileRef.current;

      // Sync into active Weekly Competition public zero-PII entry if validated & qualifying
      if (serverValidForWeekly && safeSessionType === 'test') {
        try {
          const compRef = doc(db, 'weeklyCompetitions', weekWindow.weekId);
          const compSnap = await getDoc(compRef);
          let compIsActive = true;
          if (!compSnap.exists()) {
            await setDoc(compRef, {
              weekId: weekWindow.weekId,
              weekLabel: weekWindow.weekLabel,
              timezone: weekWindow.timezone,
              startAt: Timestamp.fromDate(new Date(weekWindow.startAtMs)),
              endAt: Timestamp.fromDate(new Date(weekWindow.endAtMs)),
              status: 'active',
              minAccuracy: activeSettings.minAccuracy,
              minTests: activeSettings.minTests,
              minWpm: activeSettings.minWpm,
              prize1Title: activeSettings.prize1Title,
              prize1Description: activeSettings.prize1Description,
              prize2Title: activeSettings.prize2Title,
              prize2Description: activeSettings.prize2Description,
              prize3Title: activeSettings.prize3Title,
              prize3Description: activeSettings.prize3Description,
              participantCount: 0,
              qualifiedCount: 0,
              highestWpm: 0,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            compIsActive = compSnap.data().status === 'active';
          }

          if (compIsActive) {
            const qualifyingWeekResults = allWithNew.filter((r) => {
              const ts = Date.parse(r.createdAt);
              if (!Number.isFinite(ts) || ts < weekWindow.startAtMs || ts > weekWindow.endAtMs) {
                return false;
              }
              return (
                isTestResultValidForCompetition(r).valid &&
                r.accuracy >= activeSettings.minAccuracy &&
                r.wpm >= activeSettings.minWpm
              );
            });

            if (qualifyingWeekResults.length > 0) {
              const bestEntry = [...qualifyingWeekResults].sort((a, b) => {
                if (b.wpm !== a.wpm) return b.wpm - a.wpm;
                if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
                return Date.parse(a.createdAt) - Date.parse(b.createdAt);
              })[0];

              const entryPayload: Record<string, unknown> = {
                uid: currentUser.uid,
                weekId: weekWindow.weekId,
                displayName: (
                  profile?.name ||
                  currentUser.displayName ||
                  'HorseTyping User'
                ).slice(0, 80),
                bestWpm: bestEntry.wpm,
                bestAccuracy: bestEntry.accuracy,
                bestRawWpm: bestEntry.rawWpm,
                bestConsistency: bestEntry.consistency,
                bestResultId: bestEntry.id,
                achievedAt: Timestamp.fromDate(new Date(bestEntry.createdAt)),
                validTestsCount: qualifyingWeekResults.length,
                updatedAt: serverTimestamp(),
              };
              const safeAv = profile?.avatarUrl || sanitizeAvatarUrl(currentUser.photoURL);
              if (safeAv) entryPayload.avatarUrl = safeAv;

              await setDoc(
                doc(db, 'weeklyCompetitions', weekWindow.weekId, 'entries', currentUser.uid),
                entryPayload
              );
            }
          }
        } catch {
          // Weekly leaderboard sync errors do not block saving user's personal test
        }
      }

      void emitActivityEvent({
        userId: currentUser.uid,
        userName: profile?.name || currentUser.displayName || 'HorseTyping User',
        userEmail: profile?.email || currentUser.email || 'user@horsetyping.tech',
        eventType: safeSessionType === 'practice' ? 'practice_completed' : 'test_completed',
        wpm: cleanWpm,
        accuracy: cleanAcc,
        mode: safeMode,
        exerciseTitle: result.exerciseTitle,
      });

      return {
        wpm: cleanWpm,
        rawWpm: cleanRawWpm,
        accuracy: cleanAcc,
        consistency: cleanConsistency,
        validForWeekly: serverValidForWeekly,
        weekId: weekWindow.weekId,
        rejectionReason,
      };
    },
    []
  );

  const updateGoal = useCallback(
    async (dailyGoalWpm: number, dailyGoalMinutes: number, displayName?: string) => {
      const currentUser = auth.currentUser;
      if (!currentUser || !userProfile) throw new Error('Not signed in.');
      if (userProfile.status === 'suspended') {
        throw new Error('Your account is currently suspended.');
      }

      const boundedWpm = Math.max(10, Math.min(250, Math.round(dailyGoalWpm)));
      const boundedMinutes = Math.max(5, Math.min(240, Math.round(dailyGoalMinutes)));
      const safeName = (displayName ?? userProfile.name).trim().slice(0, 80) || 'HorseTyping User';

      const userPath = `users/${currentUser.uid}`;
      try {
        await updateDoc(doc(db, 'users', currentUser.uid), {
          name: safeName,
          dailyGoalWpm: boundedWpm,
          dailyGoalMinutes: boundedMinutes,
          lastActiveAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setUserProfile((prev) =>
          prev
            ? {
                ...prev,
                name: safeName,
                dailyGoalWpm: boundedWpm,
                dailyGoalMinutes: boundedMinutes,
              }
            : prev
        );
        void emitActivityEvent({
          userId: currentUser.uid,
          userName: safeName,
          userEmail: userProfile.email,
          eventType: 'profile_updated',
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, userPath);
      }
    },
    [userProfile]
  );

  const deleteAccount = useCallback(async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error('Not signed in.');

    const uid = currentUser.uid;
    const resultsPath = `users/${uid}/testResults`;
    try {
      const snap = await getDocs(
        query(collection(db, 'users', uid, 'testResults'), where('userId', '==', uid))
      );
      const batch = writeBatch(db);
      snap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, resultsPath);
    }

    const userPath = `users/${uid}`;
    try {
      await deleteDoc(doc(db, 'users', uid));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, userPath);
    }

    try {
      await deleteUser(currentUser);
    } catch (err: unknown) {
      if (
        err &&
        typeof err === 'object' &&
        'code' in err &&
        err.code === 'auth/requires-recent-login'
      ) {
        await reauthenticateWithPopup(currentUser, googleProvider);
        await deleteUser(currentUser);
      } else {
        throw err;
      }
    }
  }, []);

  const markNotificationRead = useCallback(async (notificationId: string) => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;
    try {
      await updateDoc(doc(db, 'userNotifications', notificationId), {
        read: true,
        readAt: serverTimestamp(),
      });
    } catch {
      // Non-fatal
    }
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;
    try {
      const batch = writeBatch(db);
      unread.forEach((n) => {
        batch.update(doc(db, 'userNotifications', n.id), {
          read: true,
          readAt: serverTimestamp(),
        });
      });
      await batch.commit();
    } catch {
      // Non-fatal
    }
  }, [notifications]);

  const unreadNotificationCount = notifications.filter((n) => !n.read).length;

  return (
    <AppContext.Provider
      value={{
        cookiePrefs,
        isCookieModalOpen,
        openCookieModal: () => setIsCookieModalOpen(true),
        closeCookieModal: () => setIsCookieModalOpen(false),
        acceptAllCookies,
        rejectNonEssentialCookies,
        saveCustomCookies,
        shortcuts,
        setShortcuts,
        guestHistory,
        recordCompletedTest,
        clearGuestHistory,
        contactEmail,
        adsenseConfigured,
        authReady,
        firebaseUser,
        dashboard,
        weeklySettings,
        notifications,
        unreadNotificationCount,
        markNotificationRead,
        markAllNotificationsRead,
        isAdmin,
        isBootstrappedAdmin,
        isSuspended,
        authLoading,
        isAuthModalOpen,
        openAuthModal: () => setIsAuthModalOpen(true),
        closeAuthModal: () => setIsAuthModalOpen(false),
        signInWithGoogle,
        logout,
        updateGoal,
        deleteAccount,
        isTypingFocused,
        setIsTypingFocused,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
