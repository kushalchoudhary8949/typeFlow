import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  collectionGroup,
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
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { timestampToIso, useApp } from '../context/AppContext';
import {
  DEFAULT_PLATFORM_ADMIN_SETTINGS,
  enrichAdminUsers,
  type AdminActivityEvent,
  type AdminAuditLogEntry,
  type AdminUserRecord,
  type AuditActionType,
  type EnrichedAdminUser,
  type PlatformAdminSettings,
} from '../utils/adminMetrics';
import type { StoredTestRecord } from '../utils/dashboardMetrics';
import {
  buildWinnerDraftsFromStandings,
  computeWeeklyAdminAnalytics,
  computeWeeklyStandings,
  DEFAULT_WEEKLY_REWARDS_CONFIG,
  getWeekWindowForDate,
  getWeekWindowFromWeekId,
  normalizeTimezone,
  sanitizeAvatarUrl,
  type WeeklyAdminAnalyticsStats,
  type WeeklyCompetitionRecord,
  type WeeklyCompetitionStatus,
  type WeeklyComputationSummary,
  type WeeklyRewardsConfig,
  type WeeklyWinnerRecord,
} from '../utils/weeklyChampions';

function makeAdminDocId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export interface AdminRoleEntry {
  uid: string;
  email: string;
  name: string;
  grantedByEmail: string;
  createdAt: string;
}

export function useAdminData() {
  const { authReady, isAdmin, firebaseUser, weeklySettings } = useApp();

  const [rawUsers, setRawUsers] = useState<AdminUserRecord[]>([]);
  const [rawResults, setRawResults] = useState<StoredTestRecord[]>([]);
  const [activityEvents, setActivityEvents] = useState<AdminActivityEvent[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogEntry[]>([]);
  const [adminRoles, setAdminRoles] = useState<AdminRoleEntry[]>([]);
  const [settings, setSettings] = useState<PlatformAdminSettings>(DEFAULT_PLATFORM_ADMIN_SETTINGS);
  const [weeklyCompetitions, setWeeklyCompetitions] = useState<WeeklyCompetitionRecord[]>([]);
  const [weeklyWinners, setWeeklyWinners] = useState<WeeklyWinnerRecord[]>([]);

  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingResults, setLoadingResults] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [mutatingId, setMutatingId] = useState<string | null>(null);

  const autoRolledWeeksRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!authReady || !isAdmin) {
      setRawUsers([]);
      setRawResults([]);
      setActivityEvents([]);
      setAuditLogs([]);
      setAdminRoles([]);
      setWeeklyCompetitions([]);
      setWeeklyWinners([]);
      setLoadingUsers(false);
      setLoadingResults(false);
      return;
    }

    setLoadingUsers(true);
    setLoadingResults(true);
    setErrorMsg(null);

    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snap) => {
        const list: AdminUserRecord[] = snap.docs.map((d) => {
          const data = d.data();
          const createdAt = timestampToIso(data.createdAt);
          const updatedAt = timestampToIso(data.updatedAt, createdAt);
          return {
            uid: d.id,
            name: String(data.name || 'HorseTyping User'),
            email: String(data.email || ''),
            avatarUrl: sanitizeAvatarUrl(data.avatarUrl),
            dailyGoalWpm: Number(data.dailyGoalWpm || 60),
            dailyGoalMinutes: Number(data.dailyGoalMinutes || 15),
            role: data.role === 'admin' ? 'admin' : 'user',
            status:
              data.status === 'suspended'
                ? 'suspended'
                : data.status === 'inactive'
                  ? 'inactive'
                  : 'active',
            createdAt,
            updatedAt,
            lastLoginAt: timestampToIso(data.lastLoginAt, updatedAt),
            lastActiveAt: timestampToIso(data.lastActiveAt, updatedAt),
            totalTests: Number(data.totalTests || 0),
            totalPracticeSessions: Number(data.totalPracticeSessions || 0),
            totalPracticeSeconds: Number(data.totalPracticeSeconds || 0),
            avgWpm: Number(data.avgWpm || 0),
            bestWpm: Number(data.bestWpm || 0),
            avgAccuracy: Number(data.avgAccuracy || 0),
          };
        });
        setRawUsers(list);
        setLoadingUsers(false);
        setLastSyncedAt(new Date());
      },
      (err) => {
        setErrorMsg(
          err instanceof Error
            ? `Failed to sync users: ${err.message}`
            : 'Failed to subscribe to users collection.'
        );
        setLoadingUsers(false);
      }
    );

    const unsubResults = onSnapshot(
      collectionGroup(db, 'testResults'),
      (snap) => {
        const list: StoredTestRecord[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: String(data.userId || d.ref.parent.parent?.id || ''),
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
        setRawResults(list);
        setLoadingResults(false);
        setLastSyncedAt(new Date());
      },
      (err) => {
        setErrorMsg(
          err instanceof Error
            ? `Failed to sync typing results: ${err.message}`
            : 'Failed to subscribe to typing results.'
        );
        setLoadingResults(false);
      }
    );

    const unsubEvents = onSnapshot(
      collection(db, 'activityEvents'),
      (snap) => {
        const list: AdminActivityEvent[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: String(data.userId || ''),
              userName: String(data.userName || 'HorseTyping User'),
              userEmail: String(data.userEmail || ''),
              eventType: (data.eventType || 'login') as AdminActivityEvent['eventType'],
              wpm: typeof data.wpm === 'number' ? data.wpm : undefined,
              accuracy: typeof data.accuracy === 'number' ? data.accuracy : undefined,
              mode: typeof data.mode === 'string' ? data.mode : undefined,
              exerciseTitle:
                typeof data.exerciseTitle === 'string' ? data.exerciseTitle : undefined,
              createdAt: timestampToIso(data.createdAt),
            };
          })
          .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
          .slice(0, 300);
        setActivityEvents(list);
        setLastSyncedAt(new Date());
      },
      () => {
        // Activity stream error handled gracefully
      }
    );

    const unsubAudit = onSnapshot(
      collection(db, 'auditLogs'),
      (snap) => {
        const list: AdminAuditLogEntry[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              adminUid: String(data.adminUid || ''),
              adminEmail: String(data.adminEmail || ''),
              action: data.action as AuditActionType,
              targetUserId:
                typeof data.targetUserId === 'string' ? data.targetUserId : undefined,
              targetEmail: typeof data.targetEmail === 'string' ? data.targetEmail : undefined,
              details: String(data.details || ''),
              createdAt: timestampToIso(data.createdAt),
            };
          })
          .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
          .slice(0, 150);
        setAuditLogs(list);
      },
      () => {
        // Audit stream non-fatal
      }
    );

    const unsubSettings = onSnapshot(
      doc(db, 'adminSettings', 'platform'),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        setSettings({
          inactivityThresholdDays: Number(data.inactivityThresholdDays || 14),
          liveOnlineWindowMinutes: Number(data.liveOnlineWindowMinutes || 15),
          allowNewRegistrations:
            typeof data.allowNewRegistrations === 'boolean' ? data.allowNewRegistrations : true,
          maintenanceBanner: String(data.maintenanceBanner || ''),
          defaultGoalWpm: Number(data.defaultGoalWpm || 60),
          defaultGoalMinutes: Number(data.defaultGoalMinutes || 15),
          updatedByUid: typeof data.updatedByUid === 'string' ? data.updatedByUid : undefined,
          updatedByEmail:
            typeof data.updatedByEmail === 'string' ? data.updatedByEmail : undefined,
          updatedAt: data.updatedAt ? timestampToIso(data.updatedAt) : undefined,
        });
      },
      () => {
        // Default settings remain active
      }
    );

    const unsubAdmins = onSnapshot(
      collection(db, 'admins'),
      (snap) => {
        const list: AdminRoleEntry[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            uid: d.id,
            email: String(data.email || ''),
            name: String(data.name || ''),
            grantedByEmail: String(data.grantedByEmail || ''),
            createdAt: timestampToIso(data.createdAt),
          };
        });
        setAdminRoles(list);
      },
      () => {
        // Non-fatal
      }
    );

    const unsubWeeklyComps = onSnapshot(
      collection(db, 'weeklyCompetitions'),
      (snap) => {
        const list: WeeklyCompetitionRecord[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              weekId: String(data.weekId || d.id),
              weekLabel: String(data.weekLabel || d.id),
              timezone: String(data.timezone || DEFAULT_WEEKLY_REWARDS_CONFIG.timezone),
              startAt: timestampToIso(data.startAt),
              endAt: timestampToIso(data.endAt),
              status: (data.status || 'active') as WeeklyCompetitionStatus,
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
              participantCount: Number(data.participantCount ?? 0),
              qualifiedCount: Number(data.qualifiedCount ?? 0),
              highestWpm: Number(data.highestWpm ?? 0),
              leaderUid: typeof data.leaderUid === 'string' ? data.leaderUid : undefined,
              leaderName: typeof data.leaderName === 'string' ? data.leaderName : undefined,
              rejectionReason:
                typeof data.rejectionReason === 'string' ? data.rejectionReason : undefined,
              approvedByUid:
                typeof data.approvedByUid === 'string' ? data.approvedByUid : undefined,
              publishedByUid:
                typeof data.publishedByUid === 'string' ? data.publishedByUid : undefined,
              publishedAt: data.publishedAt ? timestampToIso(data.publishedAt) : undefined,
              createdAt: timestampToIso(data.createdAt),
              updatedAt: timestampToIso(data.updatedAt),
            };
          })
          .sort((a, b) => (b.weekId > a.weekId ? 1 : b.weekId < a.weekId ? -1 : 0));
        setWeeklyCompetitions(list);
      },
      () => {
        // Non-fatal weekly competitions sync error
      }
    );

    const unsubWeeklyWinners = onSnapshot(
      collection(db, 'weeklyWinners'),
      (snap) => {
        const list: WeeklyWinnerRecord[] = snap.docs
          .map((d) => {
            const data = d.data();
            const rankNum = Number(data.rank || 1);
            return {
              id: d.id,
              weekId: String(data.weekId || ''),
              weekLabel: String(data.weekLabel || ''),
              startAt: timestampToIso(data.startAt),
              endAt: timestampToIso(data.endAt),
              rank: (rankNum === 2 ? 2 : rankNum === 3 ? 3 : 1) as 1 | 2 | 3,
              userId: String(data.userId || ''),
              displayName: String(data.displayName || 'HorseTyping User'),
              avatarUrl: sanitizeAvatarUrl(data.avatarUrl),
              wpm: Number(data.wpm || 0),
              accuracy: Number(data.accuracy || 0),
              totalTests: Number(data.totalTests || 1),
              prizeTitle: String(data.prizeTitle || ''),
              prizeDescription: String(data.prizeDescription || ''),
              achievedAt: timestampToIso(data.achievedAt),
              status: (data.status || 'pending_approval') as WeeklyWinnerRecord['status'],
              publishedAt: data.publishedAt ? timestampToIso(data.publishedAt) : undefined,
              createdAt: timestampToIso(data.createdAt),
              updatedAt: timestampToIso(data.updatedAt),
            };
          })
          .sort((a, b) =>
            b.weekId !== a.weekId ? (b.weekId > a.weekId ? 1 : -1) : a.rank - b.rank
          );
        setWeeklyWinners(list);
      },
      () => {
        // Non-fatal weekly winners sync error
      }
    );

    return () => {
      unsubUsers();
      unsubResults();
      unsubEvents();
      unsubAudit();
      unsubSettings();
      unsubAdmins();
      unsubWeeklyComps();
      unsubWeeklyWinners();
    };
  }, [authReady, isAdmin]);

  const users: EnrichedAdminUser[] = useMemo(
    () => enrichAdminUsers(rawUsers, rawResults, settings),
    [rawUsers, rawResults, settings]
  );

  const writeAuditEntry = useCallback(
    async (
      action: AuditActionType,
      details: string,
      target?: { uid?: string; email?: string }
    ) => {
      const caller = auth.currentUser;
      if (!caller) return;
      const logId = makeAdminDocId('audit');
      const payload: Record<string, unknown> = {
        id: logId,
        adminUid: caller.uid,
        adminEmail: (caller.email || 'admin@horsetyping.tech').slice(0, 160),
        action,
        details: details.slice(0, 320),
        createdAt: serverTimestamp(),
      };
      if (target?.uid) payload.targetUserId = target.uid.slice(0, 128);
      if (target?.email) payload.targetEmail = target.email.slice(0, 160);
      await setDoc(doc(db, 'auditLogs', logId), payload);
    },
    []
  );

  const setUserStatus = useCallback(
    async (user: EnrichedAdminUser, nextStatus: 'active' | 'suspended') => {
      if (!firebaseUser || user.uid === firebaseUser.uid) {
        throw new Error('You cannot suspend your own currently signed-in admin account.');
      }
      setMutatingId(user.uid);
      const userPath = `users/${user.uid}`;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
        await writeAuditEntry(
          nextStatus === 'suspended' ? 'user_suspended' : 'user_reactivated',
          `${nextStatus === 'suspended' ? 'Suspended' : 'Reactivated'} user ${user.name} (${user.email})`,
          { uid: user.uid, email: user.email }
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, userPath);
      } finally {
        setMutatingId(null);
      }
    },
    [firebaseUser, writeAuditEntry]
  );

  const deleteUserRecord = useCallback(
    async (user: EnrichedAdminUser) => {
      if (!firebaseUser || user.uid === firebaseUser.uid) {
        throw new Error('You cannot delete your own currently signed-in admin account.');
      }
      setMutatingId(user.uid);
      const resultsPath = `users/${user.uid}/testResults`;
      try {
        const snap = await getDocs(
          query(collection(db, 'users', user.uid, 'testResults'), where('userId', '==', user.uid))
        );
        // Firestore batch supports up to 500 writes
        const docs = snap.docs;
        for (let i = 0; i < docs.length; i += 400) {
          const batch = writeBatch(db);
          docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
          await batch.commit();
        }
      } catch (err) {
        setMutatingId(null);
        handleFirestoreError(err, OperationType.DELETE, resultsPath);
      }

      try {
        await deleteDoc(doc(db, 'admins', user.uid)).catch(() => {});
        await deleteDoc(doc(db, 'users', user.uid));
        await writeAuditEntry(
          'user_deleted',
          `Deleted user record and test history for ${user.name} (${user.email})`,
          { uid: user.uid, email: user.email }
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}`);
      } finally {
        setMutatingId(null);
      }
    },
    [firebaseUser, writeAuditEntry]
  );

  const setUserAdminRole = useCallback(
    async (user: EnrichedAdminUser, makeAdmin: boolean) => {
      const caller = auth.currentUser;
      if (!caller || user.uid === caller.uid) {
        throw new Error('Cannot alter your own active admin role.');
      }
      setMutatingId(user.uid);
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          role: makeAdmin ? 'admin' : 'user',
          updatedAt: serverTimestamp(),
        });
        if (makeAdmin) {
          await setDoc(doc(db, 'admins', user.uid), {
            uid: user.uid,
            email: user.email,
            name: user.name,
            grantedByUid: caller.uid,
            grantedByEmail: caller.email || 'admin@horsetyping.tech',
            createdAt: serverTimestamp(),
          });
        } else {
          await deleteDoc(doc(db, 'admins', user.uid)).catch(() => {});
        }
        await writeAuditEntry(
          'role_updated',
          `${makeAdmin ? 'Granted' : 'Revoked'} admin access for ${user.name} (${user.email})`,
          { uid: user.uid, email: user.email }
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
      } finally {
        setMutatingId(null);
      }
    },
    [writeAuditEntry]
  );

  const saveSettings = useCallback(
    async (next: PlatformAdminSettings) => {
      const caller = auth.currentUser;
      if (!caller) throw new Error('Not authenticated.');
      setMutatingId('settings');
      try {
        await setDoc(doc(db, 'adminSettings', 'platform'), {
          inactivityThresholdDays: Math.max(1, Math.min(365, Math.round(next.inactivityThresholdDays))),
          liveOnlineWindowMinutes: Math.max(1, Math.min(1440, Math.round(next.liveOnlineWindowMinutes))),
          allowNewRegistrations: Boolean(next.allowNewRegistrations),
          maintenanceBanner: next.maintenanceBanner.trim().slice(0, 240),
          defaultGoalWpm: Math.max(10, Math.min(250, Math.round(next.defaultGoalWpm))),
          defaultGoalMinutes: Math.max(5, Math.min(240, Math.round(next.defaultGoalMinutes))),
          updatedByUid: caller.uid,
          updatedByEmail: (caller.email || 'admin@horsetyping.tech').slice(0, 160),
          updatedAt: serverTimestamp(),
        });
        await writeAuditEntry(
          'settings_updated',
          `Updated platform thresholds (inactive ${next.inactivityThresholdDays}d, online ${next.liveOnlineWindowMinutes}m)`
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'adminSettings/platform');
      } finally {
        setMutatingId(null);
      }
    },
    [writeAuditEntry]
  );

  const logReportExport = useCallback(
    async (reportName: string, rowCount: number) => {
      try {
        await writeAuditEntry(
          'report_exported',
          `Exported ${reportName} CSV (${rowCount} records)`
        );
      } catch {
        // Non-blocking audit log
      }
    },
    [writeAuditEntry]
  );

  const currentWeekWindow = useMemo(
    () => getWeekWindowForDate(new Date(), weeklySettings.timezone),
    [weeklySettings.timezone]
  );

  const activeWeekCompetition = useMemo(
    () => weeklyCompetitions.find((c) => c.weekId === currentWeekWindow.weekId) ?? null,
    [weeklyCompetitions, currentWeekWindow.weekId]
  );

  const activeWeekComputation: WeeklyComputationSummary = useMemo(
    () =>
      computeWeeklyStandings({
        weekId: currentWeekWindow.weekId,
        startAtIso: currentWeekWindow.startAtIso,
        endAtIso: currentWeekWindow.endAtIso,
        config: {
          minAccuracy: weeklySettings.minAccuracy,
          minTests: weeklySettings.minTests,
          minWpm: weeklySettings.minWpm,
        },
        users: rawUsers,
        results: rawResults,
      }),
    [currentWeekWindow, weeklySettings, rawUsers, rawResults]
  );

  const weeklyAnalytics: WeeklyAdminAnalyticsStats = useMemo(
    () =>
      computeWeeklyAdminAnalytics({
        activeComputation: activeWeekComputation,
        activeCompetition: activeWeekCompetition,
        publishedWinners: weeklyWinners,
        config: weeklySettings,
      }),
    [activeWeekComputation, activeWeekCompetition, weeklyWinners, weeklySettings]
  );

  const saveWeeklySettings = useCallback(
    async (next: WeeklyRewardsConfig) => {
      const caller = auth.currentUser;
      if (!caller) throw new Error('Not authenticated.');
      setMutatingId('weekly-settings');
      const tz = normalizeTimezone(next.timezone);
      const minAccuracy = Math.max(50, Math.min(100, Math.round(next.minAccuracy)));
      const minTests = Math.max(1, Math.min(50, Math.round(next.minTests)));
      const minWpm = Math.max(0, Math.min(200, Math.round(next.minWpm)));
      const prize1Title = (next.prize1Title.trim() || '1st Place Prize').slice(0, 100);
      const prize1Description = next.prize1Description.trim().slice(0, 240);
      const prize2Title = (next.prize2Title.trim() || '2nd Place Prize').slice(0, 100);
      const prize2Description = next.prize2Description.trim().slice(0, 240);
      const prize3Title = (next.prize3Title.trim() || '3rd Place Prize').slice(0, 100);
      const prize3Description = next.prize3Description.trim().slice(0, 240);

      try {
        await setDoc(doc(db, 'weeklySettings', 'config'), {
          enabled: Boolean(next.enabled),
          timezone: tz,
          minAccuracy,
          minTests,
          minWpm,
          prize1Title,
          prize1Description,
          prize2Title,
          prize2Description,
          prize3Title,
          prize3Description,
          updatedByUid: caller.uid,
          updatedAt: serverTimestamp(),
        });

        // Keep current active week doc synchronized with latest config
        const curWin = getWeekWindowForDate(new Date(), tz);
        const curRef = doc(db, 'weeklyCompetitions', curWin.weekId);
        const curSnap = await getDoc(curRef);
        const nextStatus: WeeklyCompetitionStatus = next.enabled ? 'active' : 'disabled';

        if (!curSnap.exists()) {
          await setDoc(curRef, {
            weekId: curWin.weekId,
            weekLabel: curWin.weekLabel,
            timezone: curWin.timezone,
            startAt: Timestamp.fromDate(new Date(curWin.startAtMs)),
            endAt: Timestamp.fromDate(new Date(curWin.endAtMs)),
            status: nextStatus,
            minAccuracy,
            minTests,
            minWpm,
            prize1Title,
            prize1Description,
            prize2Title,
            prize2Description,
            prize3Title,
            prize3Description,
            participantCount: activeWeekComputation.totalParticipants,
            qualifiedCount: activeWeekComputation.qualifiedParticipants,
            highestWpm: activeWeekComputation.highestWpm,
            ...(activeWeekComputation.leader
              ? {
                  leaderUid: activeWeekComputation.leader.uid,
                  leaderName: activeWeekComputation.leader.displayName.slice(0, 80),
                }
              : {}),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else if (curSnap.data().status !== 'published') {
          await updateDoc(curRef, {
            timezone: curWin.timezone,
            status: nextStatus,
            minAccuracy,
            minTests,
            minWpm,
            prize1Title,
            prize1Description,
            prize2Title,
            prize2Description,
            prize3Title,
            prize3Description,
            updatedAt: serverTimestamp(),
          });
        }

        await writeAuditEntry(
          'weekly_settings_updated',
          `Updated Weekly Rewards config (enabled=${Boolean(next.enabled)}, tz=${tz}, minAcc=${minAccuracy}%, minTests=${minTests}, minWpm=${minWpm})`
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'weeklySettings/config');
      } finally {
        setMutatingId(null);
      }
    },
    [activeWeekComputation, writeAuditEntry]
  );

  const calculateWeeklyWinners = useCallback(
    async (weekId: string, opts?: { silent?: boolean }) => {
      const caller = auth.currentUser;
      if (!caller) throw new Error('Not authenticated.');
      if (!opts?.silent) setMutatingId(`calc-${weekId}`);

      try {
        const existingComp = weeklyCompetitions.find((c) => c.weekId === weekId);
        if (existingComp?.status === 'published') {
          throw new Error('Published competitions are permanently locked and cannot be recalculated.');
        }

        const tz = normalizeTimezone(existingComp?.timezone || weeklySettings.timezone);
        const win = getWeekWindowFromWeekId(weekId, tz);
        if (!win) throw new Error(`Invalid week identifier: ${weekId}`);

        const minAccuracy = existingComp?.minAccuracy ?? weeklySettings.minAccuracy;
        const minTests = existingComp?.minTests ?? weeklySettings.minTests;
        const minWpm = existingComp?.minWpm ?? weeklySettings.minWpm;

        // Authoritative backend calculation via Express endpoint (with local fallback)
        let summary: WeeklyComputationSummary;
        try {
          const resp = await fetch('/api/weekly/compute-winners', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              weekId: win.weekId,
              startAtIso: win.startAtIso,
              endAtIso: win.endAtIso,
              minAccuracy,
              minTests,
              minWpm,
              users: rawUsers,
              results: rawResults,
            }),
          });
          if (resp.ok) {
            summary = (await resp.json()) as WeeklyComputationSummary;
          } else {
            summary = computeWeeklyStandings({
              weekId: win.weekId,
              startAtIso: win.startAtIso,
              endAtIso: win.endAtIso,
              config: { minAccuracy, minTests, minWpm },
              users: rawUsers,
              results: rawResults,
            });
          }
        } catch {
          summary = computeWeeklyStandings({
            weekId: win.weekId,
            startAtIso: win.startAtIso,
            endAtIso: win.endAtIso,
            config: { minAccuracy, minTests, minWpm },
            users: rawUsers,
            results: rawResults,
          });
        }

        const compRef = doc(db, 'weeklyCompetitions', weekId);
        const compSnap = await getDoc(compRef);

        const prize1Title = existingComp?.prize1Title || weeklySettings.prize1Title;
        const prize1Description = existingComp?.prize1Description || weeklySettings.prize1Description;
        const prize2Title = existingComp?.prize2Title || weeklySettings.prize2Title;
        const prize2Description = existingComp?.prize2Description || weeklySettings.prize2Description;
        const prize3Title = existingComp?.prize3Title || weeklySettings.prize3Title;
        const prize3Description = existingComp?.prize3Description || weeklySettings.prize3Description;

        if (!compSnap.exists()) {
          await setDoc(compRef, {
            weekId: win.weekId,
            weekLabel: win.weekLabel,
            timezone: win.timezone,
            startAt: Timestamp.fromDate(new Date(win.startAtMs)),
            endAt: Timestamp.fromDate(new Date(win.endAtMs)),
            status: 'pending_approval',
            minAccuracy,
            minTests,
            minWpm,
            prize1Title,
            prize1Description,
            prize2Title,
            prize2Description,
            prize3Title,
            prize3Description,
            participantCount: summary.totalParticipants,
            qualifiedCount: summary.qualifiedParticipants,
            highestWpm: summary.highestWpm,
            ...(summary.leader
              ? {
                  leaderUid: summary.leader.uid,
                  leaderName: summary.leader.displayName.slice(0, 80),
                }
              : {}),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(compRef, {
            status: 'pending_approval',
            participantCount: summary.totalParticipants,
            qualifiedCount: summary.qualifiedParticipants,
            highestWpm: summary.highestWpm,
            ...(summary.leader
              ? {
                  leaderUid: summary.leader.uid,
                  leaderName: summary.leader.displayName.slice(0, 80),
                }
              : {}),
            updatedAt: serverTimestamp(),
          });
        }

        // Replace non-published draft winner rows for this week
        const existingDrafts = weeklyWinners.filter(
          (w) => w.weekId === weekId && w.status !== 'published'
        );
        for (const draft of existingDrafts) {
          await deleteDoc(doc(db, 'weeklyWinners', draft.id)).catch(() => {});
        }

        const drafts = buildWinnerDraftsFromStandings({
          competition: {
            weekId: win.weekId,
            weekLabel: win.weekLabel,
            startAt: win.startAtIso,
            endAt: win.endAtIso,
            prize1Title,
            prize1Description,
            prize2Title,
            prize2Description,
            prize3Title,
            prize3Description,
          },
          top3: summary.top3,
          status: 'pending_approval',
        });

        for (const draft of drafts) {
          const winnerPayload: Record<string, unknown> = {
            id: draft.id,
            weekId: draft.weekId,
            weekLabel: draft.weekLabel,
            startAt: Timestamp.fromDate(new Date(win.startAtMs)),
            endAt: Timestamp.fromDate(new Date(win.endAtMs)),
            rank: draft.rank,
            userId: draft.userId,
            displayName: draft.displayName.slice(0, 80),
            wpm: draft.wpm,
            accuracy: draft.accuracy,
            totalTests: draft.totalTests,
            prizeTitle: draft.prizeTitle.slice(0, 100),
            prizeDescription: draft.prizeDescription.slice(0, 240),
            achievedAt: Timestamp.fromDate(new Date(draft.achievedAt)),
            status: 'pending_approval',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          const safeAvatar = sanitizeAvatarUrl(draft.avatarUrl);
          if (safeAvatar) winnerPayload.avatarUrl = safeAvatar;
          await setDoc(doc(db, 'weeklyWinners', draft.id), winnerPayload);
        }

        await writeAuditEntry(
          'weekly_winners_calculated',
          `Calculated Top ${drafts.length} candidates for ${weekId} (${summary.qualifiedParticipants} qualified of ${summary.totalParticipants} participants)`
        );

        return summary;
      } catch (err) {
        if (!opts?.silent) {
          handleFirestoreError(err, OperationType.WRITE, `weeklyCompetitions/${weekId}`);
        }
        throw err;
      } finally {
        if (!opts?.silent) setMutatingId(null);
      }
    },
    [rawUsers, rawResults, weeklyCompetitions, weeklyWinners, weeklySettings, writeAuditEntry]
  );

  const approveWeeklyWinners = useCallback(
    async (
      weekId: string,
      prizeEdits?: Array<{ id: string; prizeTitle: string; prizeDescription: string }>
    ) => {
      const caller = auth.currentUser;
      if (!caller) throw new Error('Not authenticated.');
      setMutatingId(`approve-${weekId}`);

      try {
        const comp = weeklyCompetitions.find((c) => c.weekId === weekId);
        if (!comp) throw new Error('Competition week record not found.');
        if (comp.status === 'published') {
          throw new Error('Published competitions cannot be modified.');
        }

        const weekDrafts = weeklyWinners.filter(
          (w) => w.weekId === weekId && w.status !== 'published'
        );
        if (weekDrafts.length === 0) {
          throw new Error('No calculated winners found for this week. Calculate winners first.');
        }

        for (const w of weekDrafts) {
          const edit = prizeEdits?.find((e) => e.id === w.id);
          const nextTitle = (edit?.prizeTitle ?? w.prizeTitle).trim().slice(0, 100) || w.prizeTitle;
          const nextDesc = (edit?.prizeDescription ?? w.prizeDescription).trim().slice(0, 240);
          await updateDoc(doc(db, 'weeklyWinners', w.id), {
            prizeTitle: nextTitle,
            prizeDescription: nextDesc,
            status: 'approved',
            updatedAt: serverTimestamp(),
          });
        }

        const p1 = prizeEdits?.find((e) => e.id.endsWith('_rank_1'));
        const p2 = prizeEdits?.find((e) => e.id.endsWith('_rank_2'));
        const p3 = prizeEdits?.find((e) => e.id.endsWith('_rank_3'));

        await updateDoc(doc(db, 'weeklyCompetitions', weekId), {
          status: 'approved',
          approvedByUid: caller.uid,
          ...(p1
            ? {
                prize1Title: p1.prizeTitle.trim().slice(0, 100) || comp.prize1Title,
                prize1Description: p1.prizeDescription.trim().slice(0, 240),
              }
            : {}),
          ...(p2
            ? {
                prize2Title: p2.prizeTitle.trim().slice(0, 100) || comp.prize2Title,
                prize2Description: p2.prizeDescription.trim().slice(0, 240),
              }
            : {}),
          ...(p3
            ? {
                prize3Title: p3.prizeTitle.trim().slice(0, 100) || comp.prize3Title,
                prize3Description: p3.prizeDescription.trim().slice(0, 240),
              }
            : {}),
          updatedAt: serverTimestamp(),
        });

        await writeAuditEntry(
          'weekly_winners_approved',
          `Approved ${weekDrafts.length} winner(s) for ${weekId}`
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `weeklyCompetitions/${weekId}`);
      } finally {
        setMutatingId(null);
      }
    },
    [weeklyCompetitions, weeklyWinners, writeAuditEntry]
  );

  const rejectWeeklyWinners = useCallback(
    async (weekId: string, reason: string) => {
      const caller = auth.currentUser;
      if (!caller) throw new Error('Not authenticated.');
      setMutatingId(`reject-${weekId}`);

      try {
        const comp = weeklyCompetitions.find((c) => c.weekId === weekId);
        if (comp?.status === 'published') {
          throw new Error('Published competitions cannot be rejected.');
        }

        const weekDrafts = weeklyWinners.filter(
          (w) => w.weekId === weekId && w.status !== 'published'
        );
        for (const w of weekDrafts) {
          await updateDoc(doc(db, 'weeklyWinners', w.id), {
            status: 'rejected',
            updatedAt: serverTimestamp(),
          });
        }

        await updateDoc(doc(db, 'weeklyCompetitions', weekId), {
          status: 'rejected',
          rejectionReason: (reason.trim() || 'Rejected by administrator during review').slice(0, 240),
          updatedAt: serverTimestamp(),
        });

        await writeAuditEntry(
          'weekly_winners_rejected',
          `Rejected weekly winners for ${weekId}: ${reason.trim() || 'Manual admin rejection'}`
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `weeklyCompetitions/${weekId}`);
      } finally {
        setMutatingId(null);
      }
    },
    [weeklyCompetitions, weeklyWinners, writeAuditEntry]
  );

  const publishWeeklyWinners = useCallback(
    async (
      weekId: string,
      prizeEdits?: Array<{ id: string; prizeTitle: string; prizeDescription: string }>
    ) => {
      const caller = auth.currentUser;
      if (!caller) throw new Error('Not authenticated.');
      setMutatingId(`publish-${weekId}`);

      try {
        const comp = weeklyCompetitions.find((c) => c.weekId === weekId);
        if (!comp) throw new Error('Competition week record not found.');
        if (comp.status === 'published') {
          throw new Error('This competition has already been published.');
        }

        const weekWinners = weeklyWinners.filter((w) => w.weekId === weekId);
        if (weekWinners.length === 0) {
          throw new Error('Calculate and approve winners before publishing.');
        }

        const rankLabelMap: Record<1 | 2 | 3, string> = {
          1: '1st Place – Weekly Champion',
          2: '2nd Place – Runner Up',
          3: '3rd Place – Third Place',
        };

        for (const w of weekWinners) {
          const edit = prizeEdits?.find((e) => e.id === w.id);
          const finalPrizeTitle =
            (edit?.prizeTitle ?? w.prizeTitle).trim().slice(0, 100) || w.prizeTitle;
          const finalPrizeDesc = (edit?.prizeDescription ?? w.prizeDescription)
            .trim()
            .slice(0, 240);

          await updateDoc(doc(db, 'weeklyWinners', w.id), {
            prizeTitle: finalPrizeTitle,
            prizeDescription: finalPrizeDesc,
            status: 'published',
            publishedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          // Idempotent persistent winner notification (one per winner per week)
          const notifId = `notif_${weekId}_${w.userId}`.slice(0, 128);
          const notifRef = doc(db, 'userNotifications', notifId);
          const notifSnap = await getDoc(notifRef);
          if (!notifSnap.exists()) {
            await setDoc(notifRef, {
              id: notifId,
              userId: w.userId,
              weekId,
              weekLabel: w.weekLabel.slice(0, 80),
              rank: w.rank,
              prizeTitle: finalPrizeTitle,
              prizeDescription: finalPrizeDesc,
              wpm: w.wpm,
              accuracy: w.accuracy,
              title: `You placed #${w.rank} in HorseTyping Weekly Champions (${weekId})!`.slice(0, 140),
              message: `Congratulations ${w.displayName}! You earned ${rankLabelMap[w.rank]} with ${w.wpm} WPM (${w.accuracy}% accuracy) and won ${finalPrizeTitle}.`.slice(
                0,
                360
              ),
              linkPath: '/champions',
              read: false,
              createdAt: serverTimestamp(),
            });
          }
        }

        await updateDoc(doc(db, 'weeklyCompetitions', weekId), {
          status: 'published',
          approvedByUid: comp.approvedByUid || caller.uid,
          publishedByUid: caller.uid,
          publishedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        await writeAuditEntry(
          'weekly_winners_published',
          `Published official Weekly Champions for ${weekId} (${weekWinners.length} winners notified)`
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `weeklyCompetitions/${weekId}`);
      } finally {
        setMutatingId(null);
      }
    },
    [weeklyCompetitions, weeklyWinners, writeAuditEntry]
  );

  // Automatic Sunday close rollover & current week initialization (idempotent per session)
  useEffect(() => {
    if (!authReady || !isAdmin || loadingUsers || loadingResults) return;

    const nowMs = Date.now();
    const expiredActive = weeklyCompetitions.filter(
      (c) => c.status === 'active' && Date.parse(c.endAt) < nowMs && !autoRolledWeeksRef.current.has(c.weekId)
    );

    if (expiredActive.length > 0) {
      const target = expiredActive[0];
      autoRolledWeeksRef.current.add(target.weekId);
      void calculateWeeklyWinners(target.weekId, { silent: true }).catch(() => {});
      return;
    }

    // Also auto-close immediate previous week if real typing tests exist in that week and no comp doc exists yet
    const prevId = currentWeekWindow.previousWeekId;
    const prevWin = getWeekWindowFromWeekId(prevId, currentWeekWindow.timezone);
    if (
      prevWin &&
      !weeklyCompetitions.some((c) => c.weekId === prevId) &&
      !autoRolledWeeksRef.current.has(prevId)
    ) {
      const hasPrevTests = rawResults.some((r) => {
        const ts = Date.parse(r.createdAt);
        return Number.isFinite(ts) && ts >= prevWin.startAtMs && ts <= prevWin.endAtMs && r.sessionType !== 'practice';
      });
      if (hasPrevTests) {
        autoRolledWeeksRef.current.add(prevId);
        void calculateWeeklyWinners(prevId, { silent: true }).catch(() => {});
      }
    }
  }, [
    authReady,
    isAdmin,
    loadingUsers,
    loadingResults,
    weeklyCompetitions,
    currentWeekWindow,
    rawResults,
    calculateWeeklyWinners,
  ]);

  return {
    users,
    results: rawResults,
    activityEvents,
    auditLogs,
    adminRoles,
    settings,
    weeklySettings,
    weeklyCompetitions,
    weeklyWinners,
    currentWeekWindow,
    activeWeekComputation,
    weeklyAnalytics,
    loading: loadingUsers || loadingResults,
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
  };
}
