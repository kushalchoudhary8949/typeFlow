import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  computeWeeklyStandings,
  DEFAULT_WEEKLY_REWARDS_CONFIG,
  getWeekWindowForDate,
  normalizeTimezone,
  validateAndScoreTypingSubmission,
} from './src/utils/weeklyChampions.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const IS_DEV = process.env.NODE_ENV === 'development';
const CONTACT_EMAIL = process.env.CONTACT_EMAIL || 'support@horsetyping.tech';
const ADSENSE_PUBLISHER_ID = process.env.ADSENSE_PUBLISHER_ID || process.env.VITE_ADSENSE_PUBLISHER_ID || '';
const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');

interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
  dailyGoalWpm: number;
  dailyGoalMinutes: number;
  createdAt: string;
}

interface StoredTestResult {
  id: string;
  userId: string;
  mode: string;
  difficulty: string;
  durationSeconds: number;
  elapsedSeconds: number;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  correctChars: number;
  incorrectChars: number;
  totalChars: number;
  consistency: number;
  createdAt: string;
}

interface StoredSession {
  tokenHash: string;
  userId: string;
  expiresAt: number;
}

interface ContactSubmission {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

interface StoreData {
  users: StoredUser[];
  sessions: StoredSession[];
  testResults: StoredTestResult[];
  contactMessages: ContactSubmission[];
}

function ensureStore(): StoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_FILE)) {
    const initial: StoreData = {
      users: [],
      sessions: [],
      testResults: [],
      contactMessages: [],
    };
    fs.writeFileSync(STORE_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      testResults: Array.isArray(parsed.testResults) ? parsed.testResults : [],
      contactMessages: Array.isArray(parsed.contactMessages) ? parsed.contactMessages : [],
    };
  } catch {
    return { users: [], sessions: [], testResults: [], contactMessages: [] };
  }
}

function writeStore(data: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tempPath = `${STORE_FILE}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tempPath, STORE_FILE);
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(storedHash, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160;
}

function computeStreakDays(results: StoredTestResult[]): number {
  if (results.length === 0) return 0;
  const dayKeys = new Set(results.map((r) => r.createdAt.slice(0, 10)));
  const today = new Date();
  let streak = 0;
  for (let offset = 0; offset < 365; offset++) {
    const d = new Date(today.getTime() - offset * 86400000);
    const key = d.toISOString().slice(0, 10);
    if (dayKeys.has(key)) {
      streak++;
    } else if (offset === 0) {
      // Allow streak to remain active if user practiced yesterday
      continue;
    } else {
      break;
    }
  }
  return streak;
}

function buildUserDashboardPayload(user: StoredUser, allResults: StoredTestResult[]) {
  const userResults = allResults
    .filter((r) => r.userId === user.id)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  const totalTests = userResults.length;
  const bestWpm = totalTests > 0 ? Math.max(...userResults.map((r) => r.wpm)) : 0;
  const avgWpm =
    totalTests > 0
      ? Math.round(userResults.reduce((sum, r) => sum + r.wpm, 0) / totalTests)
      : 0;
  const avgAccuracy =
    totalTests > 0
      ? Math.round((userResults.reduce((sum, r) => sum + r.accuracy, 0) / totalTests) * 10) / 10
      : 0;

  const todayKey = new Date().toISOString().slice(0, 10);
  const todayResults = userResults.filter((r) => r.createdAt.slice(0, 10) === todayKey);
  const dailyMinutesPracticed = Math.round(
    todayResults.reduce((sum, r) => sum + r.elapsedSeconds, 0) / 60
  );

  // Last 7 days rollup
  const weeklyMap = new Map<string, { tests: number; wpmSum: number; accSum: number }>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    weeklyMap.set(d, { tests: 0, wpmSum: 0, accSum: 0 });
  }
  for (const r of userResults) {
    const key = r.createdAt.slice(0, 10);
    const entry = weeklyMap.get(key);
    if (entry) {
      entry.tests++;
      entry.wpmSum += r.wpm;
      entry.accSum += r.accuracy;
    }
  }
  const weeklyPerformance = Array.from(weeklyMap.entries()).map(([date, stats]) => ({
    date,
    tests: stats.tests,
    avgWpm: stats.tests > 0 ? Math.round(stats.wpmSum / stats.tests) : 0,
    avgAccuracy: stats.tests > 0 ? Math.round((stats.accSum / stats.tests) * 10) / 10 : 0,
  }));

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      dailyGoalWpm: user.dailyGoalWpm,
      dailyGoalMinutes: user.dailyGoalMinutes,
      createdAt: user.createdAt,
    },
    stats: {
      totalTests,
      bestWpm,
      avgWpm,
      avgAccuracy,
      streakDays: computeStreakDays(userResults),
      dailyTestsCount: todayResults.length,
      dailyMinutesPracticed,
    },
    weeklyPerformance,
    history: userResults.slice(0, 50),
  };
}

interface AuthedRequest extends Request {
  authUser?: StoredUser;
  authTokenHash?: string;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const rawToken = header.slice(7).trim();
  if (!rawToken) {
    res.status(401).json({ error: 'Invalid session token.' });
    return;
  }
  const tokenHash = hashToken(rawToken);
  const store = ensureStore();
  const now = Date.now();
  const activeSessions = store.sessions.filter((s) => s.expiresAt > now);
  if (activeSessions.length !== store.sessions.length) {
    store.sessions = activeSessions;
    writeStore(store);
  }
  const session = activeSessions.find((s) => s.tokenHash === tokenHash);
  if (!session) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  const user = store.users.find((u) => u.id === session.userId);
  if (!user) {
    res.status(401).json({ error: 'User account not found.' });
    return;
  }
  req.authUser = user;
  req.authTokenHash = tokenHash;
  next();
}

const SITEMAP_ROUTES = [
  '/',
  '/test',
  '/champions',
  '/practice',
  '/practice/beginner',
  '/practice/intermediate',
  '/practice/advanced',
  '/practice/programming',
  '/lessons',
  '/typing-tools',
  '/typing-tools/wpm-calculator',
  '/typing-tools/accuracy-calculator',
  '/typing-tools/speed-comparison',
  '/typing-tools/goal-calculator',
  '/typing-tools/student-test',
  '/typing-tools/paragraph-test',
  '/typing-tools/custom-text',
  '/articles',
  '/articles/how-to-increase-typing-speed',
  '/articles/what-is-wpm',
  '/articles/learn-touch-typing',
  '/articles/finger-placement',
  '/articles/qwerty-keyboard-layout',
  '/articles/common-typing-mistakes',
  '/articles/typing-accuracy',
  '/articles/daily-typing-practice-routine',
  '/articles/typing-skills-for-programmers',
  '/articles/why-typing-speed-matters',
  '/about',
  '/contact',
  '/support',
  '/privacy-policy',
  '/terms-and-conditions',
  '/cookie-policy',
  '/disclaimer',
  '/faq',
];

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  // In-memory replay guard & weekly schedule rollover tracker
  const recentSubmissionHashes = new Map<string, number>();
  let lastObservedWeekByTz = new Map<string, string>();
  let schedulerLastTickIso = new Date().toISOString();

  function runWeeklySchedulerTick(timezoneInput?: string) {
    const tz = normalizeTimezone(timezoneInput || DEFAULT_WEEKLY_REWARDS_CONFIG.timezone);
    const now = new Date();
    schedulerLastTickIso = now.toISOString();
    const currentWin = getWeekWindowForDate(now, tz);
    const prevObserved = lastObservedWeekByTz.get(tz);
    const rolloverDetected = Boolean(prevObserved && prevObserved !== currentWin.weekId);
    lastObservedWeekByTz.set(tz, currentWin.weekId);

    // Prune replay-guard entries older than 60s
    const cutoff = Date.now() - 60_000;
    for (const [hash, ts] of recentSubmissionHashes.entries()) {
      if (ts < cutoff) recentSubmissionHashes.delete(hash);
    }

    return {
      nowIso: schedulerLastTickIso,
      weekWindow: currentWin,
      previousWeekWindow: getWeekWindowForDate(new Date(currentWin.startAtMs - 3600_000), tz),
      schedulerLastTickIso,
      rolloverDetected,
    };
  }

  runWeeklySchedulerTick(DEFAULT_WEEKLY_REWARDS_CONFIG.timezone);
  const schedulerInterval = setInterval(() => {
    runWeeklySchedulerTick(DEFAULT_WEEKLY_REWARDS_CONFIG.timezone);
  }, 60_000);
  schedulerInterval.unref();

  app.get('/api/config/public', (_req, res) => {
    res.json({
      contactEmail: CONTACT_EMAIL,
      adsenseConfigured: Boolean(ADSENSE_PUBLISHER_ID),
    });
  });

  app.get('/api/weekly/schedule-status', (req, res) => {
    const tzParam = typeof req.query.timezone === 'string' ? req.query.timezone : undefined;
    res.json(runWeeklySchedulerTick(tzParam));
  });

  app.post('/api/typing/validate-and-score', (req, res) => {
    const body = req.body || {};
    const targetText = typeof body.targetText === 'string' ? body.targetText : '';
    const typedText = typeof body.typedText === 'string' ? body.typedText : '';
    const elapsedSeconds = Number(body.elapsedSeconds);
    const durationSeconds = Number(body.durationSeconds);
    const keystrokeCorrect = Number(body.keystrokeCorrect);
    const keystrokeTotal = Number(body.keystrokeTotal);
    const mode = typeof body.mode === 'string' ? body.mode.slice(0, 32) : 'words';
    const difficulty = typeof body.difficulty === 'string' ? body.difficulty.slice(0, 32) : 'intermediate';
    const sessionType = body.sessionType === 'practice' ? 'practice' : 'test';
    const uid = typeof body.uid === 'string' ? body.uid.slice(0, 128) : (req.ip || 'anon');
    const timezone = normalizeTimezone(typeof body.timezone === 'string' ? body.timezone : undefined);

    if (!targetText || !typedText || !Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0) {
      res.status(400).json({ error: 'Invalid typing submission telemetry.' });
      return;
    }

    const dedupeKey = crypto
      .createHash('sha256')
      .update(`${uid}|${sessionType}|${elapsedSeconds}|${targetText.slice(0, 200)}|${typedText.slice(0, 200)}`)
      .digest('hex');

    const nowMs = Date.now();
    const prevTs = recentSubmissionHashes.get(dedupeKey);
    const isDuplicate = typeof prevTs === 'number' && nowMs - prevTs < 15_000;
    if (!isDuplicate) {
      recentSubmissionHashes.set(dedupeKey, nowMs);
    }

    const serverNow = new Date(nowMs);
    const result = validateAndScoreTypingSubmission(
      {
        mode,
        difficulty,
        sessionType,
        durationSeconds: Number.isFinite(durationSeconds) ? durationSeconds : elapsedSeconds,
        elapsedSeconds,
        targetText,
        typedText,
        keystrokeCorrect: Number.isFinite(keystrokeCorrect) ? keystrokeCorrect : 0,
        keystrokeTotal: Number.isFinite(keystrokeTotal) ? keystrokeTotal : typedText.length,
        samples: Array.isArray(body.samples) ? body.samples.slice(0, 240) : [],
      },
      serverNow
    );

    const weekWindow = getWeekWindowForDate(serverNow, timezone);

    res.json({
      ...result,
      validForWeekly: isDuplicate ? false : result.validForWeekly,
      rejectionReason: isDuplicate
        ? 'Duplicate rapid submission ignored.'
        : result.rejectionReason,
      duplicateBlocked: isDuplicate,
      weekWindow,
    });
  });

  app.post('/api/weekly/compute-winners', (req, res) => {
    const body = req.body || {};
    const weekId = typeof body.weekId === 'string' ? body.weekId.trim() : '';
    const startAtIso = typeof body.startAtIso === 'string' ? body.startAtIso : '';
    const endAtIso = typeof body.endAtIso === 'string' ? body.endAtIso : '';
    if (!/^\d{4}-W\d{2}$/.test(weekId) || !Number.isFinite(Date.parse(startAtIso)) || !Number.isFinite(Date.parse(endAtIso))) {
      res.status(400).json({ error: 'Valid weekId, startAtIso, and endAtIso are required.' });
      return;
    }

    const minAccuracy = Math.max(50, Math.min(100, Number(body.minAccuracy ?? 90)));
    const minTests = Math.max(1, Math.min(50, Math.round(Number(body.minTests ?? 3))));
    const minWpm = Math.max(0, Math.min(200, Number(body.minWpm ?? 20)));
    const users = Array.isArray(body.users) ? body.users : [];
    const results = Array.isArray(body.results) ? body.results : [];
    const fallbackEntries = Array.isArray(body.fallbackEntries) ? body.fallbackEntries : [];

    const summary = computeWeeklyStandings({
      weekId,
      startAtIso,
      endAtIso,
      config: { minAccuracy, minTests, minWpm },
      users,
      results,
      fallbackEntries,
    });

    res.json(summary);
  });

  app.post('/api/auth/register', (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2 || name.length > 80) {
      res.status(400).json({ error: 'Display name must be between 2 and 80 characters.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }

    const store = ensureStore();
    if (store.users.some((u) => u.email === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const newUser: StoredUser = {
      id: crypto.randomUUID(),
      name,
      email,
      passwordHash: hashPassword(password, salt),
      passwordSalt: salt,
      dailyGoalWpm: 60,
      dailyGoalMinutes: 15,
      createdAt: new Date().toISOString(),
    };

    const rawToken = crypto.randomBytes(32).toString('hex');
    store.users.push(newUser);
    store.sessions.push({
      tokenHash: hashToken(rawToken),
      userId: newUser.id,
      expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });
    writeStore(store);

    res.status(201).json({
      token: rawToken,
      ...buildUserDashboardPayload(newUser, store.testResults),
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const store = ensureStore();
    const user = store.users.find((u) => u.email === email);
    if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    store.sessions.push({
      tokenHash: hashToken(rawToken),
      userId: user.id,
      expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });
    writeStore(store);

    res.json({
      token: rawToken,
      ...buildUserDashboardPayload(user, store.testResults),
    });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res) => {
    const store = ensureStore();
    store.sessions = store.sessions.filter((s) => s.tokenHash !== req.authTokenHash);
    writeStore(store);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const store = ensureStore();
    res.json(buildUserDashboardPayload(req.authUser!, store.testResults));
  });

  app.patch('/api/auth/goal', requireAuth, (req: AuthedRequest, res) => {
    const dailyGoalWpm = Number(req.body?.dailyGoalWpm);
    const dailyGoalMinutes = Number(req.body?.dailyGoalMinutes);

    if (
      !Number.isFinite(dailyGoalWpm) ||
      dailyGoalWpm < 10 ||
      dailyGoalWpm > 250 ||
      !Number.isFinite(dailyGoalMinutes) ||
      dailyGoalMinutes < 5 ||
      dailyGoalMinutes > 240
    ) {
      res.status(400).json({ error: 'Goal WPM (10-250) and daily minutes (5-240) must be valid numbers.' });
      return;
    }

    const store = ensureStore();
    const idx = store.users.findIndex((u) => u.id === req.authUser!.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    store.users[idx].dailyGoalWpm = Math.round(dailyGoalWpm);
    store.users[idx].dailyGoalMinutes = Math.round(dailyGoalMinutes);
    writeStore(store);

    res.json(buildUserDashboardPayload(store.users[idx], store.testResults));
  });

  app.delete('/api/auth/account', requireAuth, (req: AuthedRequest, res) => {
    const userId = req.authUser!.id;
    const store = ensureStore();
    store.users = store.users.filter((u) => u.id !== userId);
    store.sessions = store.sessions.filter((s) => s.userId !== userId);
    store.testResults = store.testResults.filter((r) => r.userId !== userId);
    writeStore(store);
    res.json({ deleted: true });
  });

  app.post('/api/tests', requireAuth, (req: AuthedRequest, res) => {
    const body = req.body || {};
    const wpm = Number(body.wpm);
    const rawWpm = Number(body.rawWpm);
    const accuracy = Number(body.accuracy);
    const durationSeconds = Number(body.durationSeconds);
    const elapsedSeconds = Number(body.elapsedSeconds);
    const correctChars = Number(body.correctChars);
    const incorrectChars = Number(body.incorrectChars);
    const totalChars = Number(body.totalChars);
    const consistency = Number(body.consistency);
    const mode = typeof body.mode === 'string' ? body.mode.slice(0, 32) : 'words';
    const difficulty = typeof body.difficulty === 'string' ? body.difficulty.slice(0, 32) : 'intermediate';

    if (
      !Number.isFinite(wpm) || wpm < 0 || wpm > 350 ||
      !Number.isFinite(rawWpm) || rawWpm < 0 || rawWpm > 400 ||
      !Number.isFinite(accuracy) || accuracy < 0 || accuracy > 100 ||
      !Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0 || elapsedSeconds > 3600
    ) {
      res.status(400).json({ error: 'Invalid test result metrics.' });
      return;
    }

    const store = ensureStore();
    const record: StoredTestResult = {
      id: crypto.randomUUID(),
      userId: req.authUser!.id,
      mode,
      difficulty,
      durationSeconds: Number.isFinite(durationSeconds) ? Math.max(1, Math.round(durationSeconds)) : Math.round(elapsedSeconds),
      elapsedSeconds: Math.round(elapsedSeconds * 10) / 10,
      wpm: Math.round(wpm),
      rawWpm: Math.round(rawWpm),
      accuracy: Math.round(accuracy * 10) / 10,
      correctChars: Math.max(0, Math.round(correctChars || 0)),
      incorrectChars: Math.max(0, Math.round(incorrectChars || 0)),
      totalChars: Math.max(0, Math.round(totalChars || 0)),
      consistency: Number.isFinite(consistency) ? Math.max(0, Math.min(100, Math.round(consistency))) : 0,
      createdAt: new Date().toISOString(),
    };
    store.testResults.push(record);
    writeStore(store);

    res.status(201).json({
      saved: record,
      dashboard: buildUserDashboardPayload(req.authUser!, store.testResults),
    });
  });

  app.post('/api/contact', (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : '';
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';

    if (name.length < 2 || name.length > 100) {
      res.status(400).json({ error: 'Please provide your name (2 to 100 characters).' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (subject.length < 3 || subject.length > 150) {
      res.status(400).json({ error: 'Please enter a subject (3 to 150 characters).' });
      return;
    }
    if (message.length < 10 || message.length > 4000) {
      res.status(400).json({ error: 'Message must be between 10 and 4000 characters.' });
      return;
    }

    const store = ensureStore();
    const submission: ContactSubmission = {
      id: crypto.randomUUID(),
      name,
      email,
      subject,
      message,
      createdAt: new Date().toISOString(),
    };
    store.contactMessages.push(submission);
    writeStore(store);

    res.status(201).json({
      id: submission.id,
      receivedAt: submission.createdAt,
      contactEmail: CONTACT_EMAIL,
      message: 'Your message has been recorded. Thank you for contacting HorseTyping.',
    });
  });

  app.get('/sitemap.xml', (req, res) => {
    const host = req.get('host') || 'localhost:3000';
    const proto = req.get('x-forwarded-proto') || req.protocol || 'https';
    const baseUrl = (process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL')
      ? process.env.APP_URL.replace(/\/$/, '')
      : `${proto}://${host}`;
    const today = new Date().toISOString().slice(0, 10);

    const urls = SITEMAP_ROUTES.map((route) => {
      const priority = route === '/' ? '1.0' : route.startsWith('/articles/') ? '0.8' : '0.7';
      return `  <url>\n    <loc>${baseUrl}${route}</loc>\n    <lastmod>${today}</lastmod>\n    <priority>${priority}</priority>\n  </url>`;
    }).join('\n');

    res.type('application/xml').send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`
    );
  });

  app.get('/robots.txt', (req, res) => {
    const host = req.get('host') || 'localhost:3000';
    const proto = req.get('x-forwarded-proto') || req.protocol || 'https';
    const baseUrl = (process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL')
      ? process.env.APP_URL.replace(/\/$/, '')
      : `${proto}://${host}`;

    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /dashboard\nDisallow: /admin\n\nSitemap: ${baseUrl}/sitemap.xml\n`
    );
  });

  app.get('/ads.txt', (_req, res) => {
    if (ADSENSE_PUBLISHER_ID) {
      const cleanId = ADSENSE_PUBLISHER_ID.replace(/^ca-/, '');
      res.type('text/plain').send(`google.com, ${cleanId}, DIRECT, f08c47fec0942fa0\n`);
      return;
    }
    res.type('text/plain').send(
      `# HorseTyping ads.txt\n# Set ADSENSE_PUBLISHER_ID (e.g. pub-0000000000000000) in environment variables once approved by Google AdSense.\n`
    );
  });

  if (IS_DEV) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    } else {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HorseTyping server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start HorseTyping server:', err);
  process.exit(1);
});
