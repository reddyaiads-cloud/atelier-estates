import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Load Firebase projectId for ID token verification (no IAM required for verifyIdToken)
let firebaseProjectId = '';
try {
  const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as { projectId?: string };
    firebaseProjectId = typeof parsed.projectId === 'string' ? parsed.projectId : '';
  }
} catch {
  firebaseProjectId = '';
}

// Sliding-window in-memory rate limiter
interface RateBucket {
  timestamps: number[];
}
const rateBuckets = new Map<string, RateBucket>();
const duplicateBookingCache = new Map<string, number>();

function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((ts) => now - ts < windowMs);
  if (bucket.timestamps.length >= maxRequests) {
    rateBuckets.set(key, bucket);
    return false;
  }
  bucket.timestamps.push(now);
  rateBuckets.set(key, bucket);
  return true;
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || 'unknown';
}

function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLength);
}

function isValidDateString(val: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
  const parsed = new Date(`${val}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.toISOString().slice(0, 10) === val;
}

// Google public x509 cert cache for Firebase ID token signature verification
let cachedCerts: { certs: Record<string, string>; expiresAt: number } | null = null;

async function fetchGooglePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (cachedCerts && now < cachedCerts.expiresAt) {
    return cachedCerts.certs;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new Error('Failed to fetch Firebase public signing certificates.');
  }
  const certs = (await resp.json()) as Record<string, string>;
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = /max-age=(\d+)/i.exec(cacheControl);
  const ttlMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600 * 1000;
  cachedCerts = { certs, expiresAt: now + ttlMs };
  return certs;
}

interface VerifiedFirebaseClaims {
  sub: string;
  email?: string;
  email_verified?: boolean;
  aud: string;
  iss: string;
  exp: number;
  iat: number;
}

function decodeBase64Url(segment: string): Buffer {
  const pad = segment.length % 4 === 0 ? '' : '='.repeat(4 - (segment.length % 4));
  const base64 = segment.replace(/-/g, '+').replace(/_/g, '/') + pad;
  return Buffer.from(base64, 'base64');
}

async function verifyFirebaseIdToken(token: string): Promise<VerifiedFirebaseClaims> {
  if (!firebaseProjectId) {
    throw new Error('Firebase project configuration is missing on the server.');
  }
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed token.');
  }
  const [headerSeg, payloadSeg, sigSeg] = parts;
  const header = JSON.parse(decodeBase64Url(headerSeg).toString('utf-8')) as {
    alg?: string;
    kid?: string;
  };
  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Unsupported token header.');
  }

  const certs = await fetchGooglePublicCerts();
  const certPem = certs[header.kid];
  if (!certPem) {
    throw new Error('Signing certificate not found.');
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerSeg}.${payloadSeg}`);
  verifier.end();
  const signature = decodeBase64Url(sigSeg);
  const validSig = verifier.verify(certPem, signature);
  if (!validSig) {
    throw new Error('Invalid token signature.');
  }

  const claims = JSON.parse(decodeBase64Url(payloadSeg).toString('utf-8')) as VerifiedFirebaseClaims;
  const nowSec = Math.floor(Date.now() / 1000);
  if (claims.aud !== firebaseProjectId) {
    throw new Error('Invalid token audience.');
  }
  if (claims.iss !== `https://securetoken.google.com/${firebaseProjectId}`) {
    throw new Error('Invalid token issuer.');
  }
  if (typeof claims.exp !== 'number' || claims.exp <= nowSec) {
    throw new Error('Token expired.');
  }
  if (typeof claims.iat !== 'number' || claims.iat > nowSec + 300) {
    throw new Error('Invalid token issued-at timestamp.');
  }
  if (!claims.sub || typeof claims.sub !== 'string') {
    throw new Error('Missing subject.');
  }
  return claims;
}

const BOOTSTRAPPED_ADMIN_EMAIL = 'james.whitmore.ads@gmail.com';
const ADMIN_SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const STORE_DIR = path.resolve(__dirname, '.data');
const STORE_PATH = path.join(STORE_DIR, 'studio-store.json');

interface StoredAdminRecord {
  id: string;
  displayName: string;
  nameNormalized: string;
  salt: string;
  hashHex: string;
  isPrimary: boolean;
  createdAt: string;
  createdBy: string;
}

interface StoredCalendarSlot {
  date: string;
  status: 'available' | 'booked' | 'pending' | 'unavailable';
  bookingId: string;
  updatedAtMs: number;
  updatedBy: string;
}

interface StoredBookingRecord {
  bookingId: string;
  customerName: string;
  customerPhone: string;
  eventDate: string;
  eventCategory: string;
  eventLocation: string;
  guests: number;
  selectedServices: string[];
  estimatedBudget: string;
  additionalRequirements: string;
  status: 'pending' | 'booked' | 'cancelled';
  createdAtMs: number;
  updatedAtMs: number;
}

interface StudioStoreData {
  admins: StoredAdminRecord[];
  calendar: Record<string, StoredCalendarSlot>;
  bookings: StoredBookingRecord[];
}

function loadStudioStore(): StudioStoreData {
  const empty: StudioStoreData = { admins: [], calendar: {}, bookings: [] };
  try {
    if (!fs.existsSync(STORE_PATH)) return empty;
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<StudioStoreData>;
    return {
      admins: Array.isArray(parsed.admins) ? parsed.admins : [],
      calendar:
        parsed.calendar && typeof parsed.calendar === 'object' && !Array.isArray(parsed.calendar)
          ? parsed.calendar
          : {},
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
    };
  } catch {
    return empty;
  }
}

function saveStudioStore(data: StudioStoreData): void {
  if (!fs.existsSync(STORE_DIR)) {
    fs.mkdirSync(STORE_DIR, { recursive: true, mode: 0o700 });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), { encoding: 'utf-8', mode: 0o600 });
  fs.renameSync(tmpPath, STORE_PATH);
}

const studioStore: StudioStoreData = loadStudioStore();

function getEnvAdminName(): string {
  const raw = (process.env.ADMIN_NAME || '').trim();
  if (!raw || raw === 'MY_ADMIN_NAME') return '';
  return raw;
}

function getEnvAdminPasscode(): string {
  const raw = (process.env.ADMIN_PASSCODE || '').trim();
  if (!raw || raw === 'MY_ADMIN_PASSCODE') return '';
  return raw;
}

function timingSafeCompareStrings(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function hashAdminPassword(password: string): { salt: string; hashHex: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hashHex = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hashHex };
}

function verifyAdminHash(password: string, salt: string, hashHex: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

interface AdminSessionClaims {
  role: 'admin';
  adminId: string;
  displayName: string;
  isEnv: boolean;
  iat: number;
  exp: number;
}

function signAdminSessionToken(adminId: string, displayName: string, isEnv: boolean): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'admin',
      adminId,
      displayName,
      isEnv,
      iat: Date.now(),
      exp: Date.now() + 8 * 60 * 60 * 1000,
    }),
    'utf-8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminSessionToken(token: string): AdminSessionClaims | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  if (!timingSafeCompareStrings(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as Partial<AdminSessionClaims>;
    if (
      parsed.role !== 'admin' ||
      typeof parsed.adminId !== 'string' ||
      typeof parsed.displayName !== 'string' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }
    if (parsed.isEnv) {
      if (!getEnvAdminPasscode()) return null;
      return parsed as AdminSessionClaims;
    }
    const stillExists = studioStore.admins.some((a) => a.id === parsed.adminId);
    if (!stillExists) return null;
    return parsed as AdminSessionClaims;
  } catch {
    return null;
  }
}

function signBookingReceiptToken(bookingId: string, sanitized: Omit<StoredBookingRecord, 'bookingId' | 'status' | 'createdAtMs' | 'updatedAtMs'>): string {
  const payload = Buffer.from(
    JSON.stringify({
      bookingId,
      sanitized,
      exp: Date.now() + 10 * 60 * 1000,
    }),
    'utf-8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(`booking:${payload}`)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyBookingReceiptToken(token: string): {
  bookingId: string;
  sanitized: Omit<StoredBookingRecord, 'bookingId' | 'status' | 'createdAtMs' | 'updatedAtMs'>;
} | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(`booking:${payload}`)
    .digest('base64url');
  if (!timingSafeCompareStrings(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      bookingId?: string;
      sanitized?: Omit<StoredBookingRecord, 'bookingId' | 'status' | 'createdAtMs' | 'updatedAtMs'>;
      exp?: number;
    };
    if (!parsed.bookingId || !parsed.sanitized || typeof parsed.exp !== 'number' || parsed.exp <= Date.now()) {
      return null;
    }
    return { bookingId: parsed.bookingId, sanitized: parsed.sanitized };
  } catch {
    return null;
  }
}

interface AuthenticatedAdminRequest extends Request {
  adminClaims?: AdminSessionClaims;
}

function requireAdminAuth(req: AuthenticatedAdminRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  const token =
    authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice('Bearer '.length).trim() : '';
  const claims = token ? verifyAdminSessionToken(token) : null;
  if (!claims) {
    res.status(401).json({ error: 'Admin session expired or unauthorized. Please sign in again.' });
    return;
  }
  req.adminClaims = claims;
  next();
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '512kb' }));

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, timestamp: new Date().toISOString(), firebaseConfigured: Boolean(firebaseProjectId) });
  });

  // Public non-PII calendar slot overrides managed by admins
  app.get('/api/calendar', (_req: Request, res: Response) => {
    const publicSlots: Record<string, { date: string; status: StoredCalendarSlot['status']; updatedAtMs: number }> = {};
    for (const [dateKey, slot] of Object.entries(studioStore.calendar)) {
      publicSlots[dateKey] = {
        date: slot.date,
        status: slot.status,
        updatedAtMs: slot.updatedAtMs,
      };
    }
    res.json({ slots: publicSlots });
  });

  app.get('/api/admin/auth-status', (_req: Request, res: Response) => {
    const envConfigured = Boolean(getEnvAdminPasscode());
    const hasStoredAdmins = studioStore.admins.length > 0;
    res.json({
      passcodeConfigured: envConfigured || hasStoredAdmins,
      envConfigured,
      requiresName: Boolean(getEnvAdminName()) || hasStoredAdmins || !envConfigured,
      adminCount: studioStore.admins.length + (envConfigured ? 1 : 0),
    });
  });

  // One-time inline setup/claim when ADMIN_PASSCODE env secret is not configured and no admin exists yet
  app.post('/api/admin/setup', (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`admin-setup:${ip}`, 10, 10 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many attempts. Please try again shortly.' });
      return;
    }
    if (getEnvAdminPasscode() || studioStore.admins.length > 0) {
      res.status(403).json({
        error: 'Admin credentials are already configured. Please enter your existing name and password.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const adminNameRaw = typeof body.adminName === 'string' ? sanitizeText(body.adminName, 60) : '';
    const adminNameNormalized = adminNameRaw.toLowerCase();
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
    if (adminNameNormalized.length < 2 || !/^[a-zA-Z0-9 ._-]{2,60}$/.test(adminNameRaw)) {
      res.status(400).json({ error: 'Please enter a valid admin name (2-60 letters/numbers).' });
      return;
    }
    if (passcode.length < 4 || passcode.length > 128) {
      res.status(400).json({ error: 'Password must be between 4 and 128 characters.' });
      return;
    }

    const { salt, hashHex } = hashAdminPassword(passcode);
    const id = `adm_${crypto.randomBytes(6).toString('hex')}`;
    const newAdmin: StoredAdminRecord = {
      id,
      displayName: adminNameRaw,
      nameNormalized: adminNameNormalized,
      salt,
      hashHex,
      isPrimary: true,
      createdAt: new Date().toISOString(),
      createdBy: 'Initial Setup',
    };
    studioStore.admins.push(newAdmin);
    saveStudioStore(studioStore);

    res.json({
      ok: true,
      sessionToken: signAdminSessionToken(id, newAdmin.displayName, false),
      admin: {
        id: newAdmin.id,
        displayName: newAdmin.displayName,
        isPrimary: newAdmin.isPrimary,
      },
    });
  });

  // Constant-time server verification for admin name + passcode unlock (supports primary + added admins)
  app.post('/api/admin/unlock', (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`admin-unlock:${ip}`, 15, 10 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many login attempts. Please wait a few minutes.' });
      return;
    }

    const envCode = getEnvAdminPasscode();
    const envNameRaw = getEnvAdminName();
    const envNameNormalized = envNameRaw.toLowerCase();
    if (!envCode && studioStore.admins.length === 0) {
      res.status(400).json({ error: 'No admin account is set yet. Please create your first admin credentials.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const adminNameRaw = typeof body.adminName === 'string' ? sanitizeText(body.adminName, 60) : '';
    const adminNameNormalized = adminNameRaw.toLowerCase();
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
    if (!passcode) {
      res.status(400).json({ error: 'Please enter the admin password.' });
      return;
    }

    if (envCode) {
      const codeOk = timingSafeCompareStrings(passcode, envCode);
      const nameOk = envNameNormalized ? timingSafeCompareStrings(adminNameNormalized, envNameNormalized) : true;
      if (codeOk && nameOk) {
        const displayName = envNameRaw || adminNameRaw || 'Primary Admin';
        res.json({
          ok: true,
          sessionToken: signAdminSessionToken('env-primary', displayName, true),
          admin: { id: 'env-primary', displayName, isPrimary: true },
        });
        return;
      }
    }

    for (const candidate of studioStore.admins) {
      const nameMatch = timingSafeCompareStrings(adminNameNormalized, candidate.nameNormalized);
      if (nameMatch && verifyAdminHash(passcode, candidate.salt, candidate.hashHex)) {
        res.json({
          ok: true,
          sessionToken: signAdminSessionToken(candidate.id, candidate.displayName, false),
          admin: {
            id: candidate.id,
            displayName: candidate.displayName,
            isPrimary: candidate.isPrimary,
          },
        });
        return;
      }
    }

    res.status(403).json({ error: 'Invalid admin name or password. Access denied.' });
  });

  app.post('/api/admin/session-check', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response) => {
    const claims = req.adminClaims!;
    res.json({
      valid: true,
      admin: {
        id: claims.adminId,
        displayName: claims.displayName,
      },
    });
  });

  // List active admin accounts (never exposes password hashes or salts)
  app.get('/api/admin/admins', requireAdminAuth, (_req: AuthenticatedAdminRequest, res: Response) => {
    const envCode = getEnvAdminPasscode();
    const envName = getEnvAdminName() || 'Environment Primary Admin';
    const items: Array<{
      id: string;
      displayName: string;
      isPrimary: boolean;
      isEnv: boolean;
      createdAt: string;
      createdBy: string;
    }> = [];
    if (envCode) {
      items.push({
        id: 'env-primary',
        displayName: envName,
        isPrimary: true,
        isEnv: true,
        createdAt: 'Environment Secret',
        createdBy: 'System',
      });
    }
    for (const adm of studioStore.admins) {
      items.push({
        id: adm.id,
        displayName: adm.displayName,
        isPrimary: adm.isPrimary,
        isEnv: false,
        createdAt: adm.createdAt,
        createdBy: adm.createdBy,
      });
    }
    res.json({ admins: items });
  });

  // Create a new admin account (Name + Password)
  app.post('/api/admin/admins', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const adminNameRaw = typeof body.adminName === 'string' ? sanitizeText(body.adminName, 60) : '';
    const adminNameNormalized = adminNameRaw.toLowerCase();
    const password = typeof body.password === 'string' ? body.password.trim() : '';

    if (adminNameNormalized.length < 2 || !/^[a-zA-Z0-9 ._-]{2,60}$/.test(adminNameRaw)) {
      res.status(400).json({ error: 'Admin name must be 2-60 characters (letters, numbers, spaces, ., _, -).' });
      return;
    }
    if (password.length < 4 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 4 and 128 characters.' });
      return;
    }
    if (studioStore.admins.length >= 25) {
      res.status(400).json({ error: 'Maximum limit of 25 admin accounts reached.' });
      return;
    }

    const envNameNormalized = getEnvAdminName().toLowerCase();
    if (
      (envNameNormalized && envNameNormalized === adminNameNormalized) ||
      studioStore.admins.some((a) => a.nameNormalized === adminNameNormalized)
    ) {
      res.status(409).json({ error: 'An admin with this name already exists.' });
      return;
    }

    const { salt, hashHex } = hashAdminPassword(password);
    const createdBy = req.adminClaims?.displayName || 'Admin';
    const record: StoredAdminRecord = {
      id: `adm_${crypto.randomBytes(6).toString('hex')}`,
      displayName: adminNameRaw,
      nameNormalized: adminNameNormalized,
      salt,
      hashHex,
      isPrimary: studioStore.admins.length === 0 && !getEnvAdminPasscode(),
      createdAt: new Date().toISOString(),
      createdBy,
    };

    studioStore.admins.push(record);
    saveStudioStore(studioStore);

    res.status(201).json({
      admin: {
        id: record.id,
        displayName: record.displayName,
        isPrimary: record.isPrimary,
        isEnv: false,
        createdAt: record.createdAt,
        createdBy: record.createdBy,
      },
    });
  });

  // Remove a secondary admin account
  app.delete('/api/admin/admins/:id', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response) => {
    const targetId = sanitizeText(req.params.id, 64);
    if (!targetId || targetId === 'env-primary') {
      res.status(400).json({ error: 'Primary environment admin cannot be removed.' });
      return;
    }
    if (req.adminClaims?.adminId === targetId) {
      res.status(400).json({ error: 'You cannot remove the currently signed-in admin.' });
      return;
    }
    const target = studioStore.admins.find((a) => a.id === targetId);
    if (!target) {
      res.status(404).json({ error: 'Admin account not found.' });
      return;
    }
    if (target.isPrimary) {
      res.status(403).json({ error: 'Primary admin account cannot be deleted.' });
      return;
    }
    studioStore.admins = studioStore.admins.filter((a) => a.id !== targetId);
    saveStudioStore(studioStore);
    res.json({ ok: true, removedId: targetId });
  });

  // Admin: Read customer bookings stored on server
  app.get('/api/admin/bookings', requireAdminAuth, (_req: AuthenticatedAdminRequest, res: Response) => {
    const sorted = [...studioStore.bookings].sort((a, b) => b.createdAtMs - a.createdAtMs).slice(0, 150);
    res.json({ bookings: sorted });
  });

  // Admin: Update 30-day calendar status (Available / Pending / Already Booked / Unavailable)
  app.post('/api/admin/calendar', requireAdminAuth, (req: AuthenticatedAdminRequest, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const date = sanitizeText(body.date, 10);
    const status = typeof body.status === 'string' ? body.status.trim() : '';
    const bookingId = sanitizeText(body.bookingId, 64);

    if (!isValidDateString(date)) {
      res.status(400).json({ error: 'Please select a valid calendar date.' });
      return;
    }
    if (status !== 'available' && status !== 'booked' && status !== 'pending' && status !== 'unavailable') {
      res.status(400).json({ error: 'Invalid calendar status.' });
      return;
    }

    const nowMs = Date.now();
    const updatedBy = req.adminClaims?.displayName || 'Admin';
    const nextSlot: StoredCalendarSlot = {
      date,
      status,
      bookingId: status === 'available' ? '' : bookingId,
      updatedAtMs: nowMs,
      updatedBy,
    };
    studioStore.calendar[date] = nextSlot;

    let updatedBooking: StoredBookingRecord | null = null;
    if (bookingId) {
      const idx = studioStore.bookings.findIndex((b) => b.bookingId === bookingId);
      if (idx !== -1) {
        const nextBookingStatus =
          status === 'booked' ? 'booked' : status === 'available' ? 'cancelled' : 'pending';
        studioStore.bookings[idx] = {
          ...studioStore.bookings[idx],
          status: nextBookingStatus,
          updatedAtMs: nowMs,
        };
        updatedBooking = studioStore.bookings[idx];
      }
    }

    saveStudioStore(studioStore);
    res.json({
      ok: true,
      slot: {
        date: nextSlot.date,
        status: nextSlot.status,
        bookingId: nextSlot.bookingId,
        updatedAtMs: nextSlot.updatedAtMs,
      },
      booking: updatedBooking,
    });
  });

  // Server-side validation, XSS sanitization, duplicate guard, and booking ID generation
  app.post('/api/bookings/prepare', (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`booking:${ip}`, 8, 10 * 60 * 1000)) {
      res.status(429).json({
        error: 'Too many booking requests from this network. Please wait a few minutes or call +91 95919 62821 directly.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const customerName = sanitizeText(body.customerName, 120);
    const customerPhone = sanitizeText(body.customerPhone, 24);
    const eventDate = sanitizeText(body.eventDate, 10);
    const eventCategory = sanitizeText(body.eventCategory, 80);
    const eventLocation = sanitizeText(body.eventLocation, 200);
    const estimatedBudget = sanitizeText(body.estimatedBudget, 80);
    const additionalRequirements = sanitizeText(body.additionalRequirements, 1500);
    const guestsRaw = Number(body.guests);
    const confirmed = body.confirmed === true;
    const rawServices = Array.isArray(body.selectedServices) ? body.selectedServices : [];
    const selectedServices = rawServices
      .map((s) => sanitizeText(s, 120))
      .filter((s) => s.length > 0)
      .slice(0, 20);

    if (!confirmed) {
      res.status(400).json({ error: 'Please confirm that your event details are correct.' });
      return;
    }
    if (customerName.length < 2) {
      res.status(400).json({ error: 'Please provide your full name (minimum 2 characters).' });
      return;
    }
    if (!/^[0-9+\-\s()]{7,24}$/.test(customerPhone) || customerPhone.replace(/\D/g, '').length < 7) {
      res.status(400).json({ error: 'Please enter a valid WhatsApp / contact phone number.' });
      return;
    }
    if (!isValidDateString(eventDate)) {
      res.status(400).json({ error: 'Please select a valid event date.' });
      return;
    }
    const todayStr = new Date().toISOString().slice(0, 10);
    if (eventDate < todayStr) {
      res.status(400).json({ error: 'Past dates cannot be booked. Please select an upcoming available date.' });
      return;
    }
    const serverSlot = studioStore.calendar[eventDate];
    if (serverSlot && serverSlot.status !== 'available') {
      res.status(409).json({
        error: 'This date is already booked or unavailable. Please choose an available green date.',
      });
      return;
    }
    if (eventCategory.length < 2 || eventLocation.length < 2 || estimatedBudget.length < 1) {
      res.status(400).json({ error: 'Event category, location, and estimated budget are required.' });
      return;
    }
    if (!Number.isInteger(guestsRaw) || guestsRaw < 1 || guestsRaw > 50000) {
      res.status(400).json({ error: 'Guest count must be between 1 and 50,000.' });
      return;
    }
    if (selectedServices.length < 1) {
      res.status(400).json({ error: 'Please select at least one required service.' });
      return;
    }

    // Duplicate booking guard per phone + date within 10 minutes
    const normalizedPhone = customerPhone.replace(/\D/g, '');
    const dupKey = `${normalizedPhone}:${eventDate}`;
    const lastAttempt = duplicateBookingCache.get(dupKey);
    const now = Date.now();
    if (lastAttempt && now - lastAttempt < 10 * 60 * 1000) {
      res.status(409).json({
        error: 'A booking request for this date and WhatsApp number was recently submitted. Please contact us via WhatsApp or Call Now to follow up.',
      });
      return;
    }
    duplicateBookingCache.set(dupKey, now);

    const dateCompact = eventDate.replace(/-/g, '');
    const randomSuffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    const bookingId = `AUR-${dateCompact}-${randomSuffix}`;
    const sanitized = {
      customerName,
      customerPhone,
      eventDate,
      eventCategory,
      eventLocation,
      guests: guestsRaw,
      selectedServices,
      estimatedBudget,
      additionalRequirements,
    };

    res.json({
      bookingId,
      sanitized,
      receiptToken: signBookingReceiptToken(bookingId, sanitized),
    });
  });

  // Sync confirmed customer booking into server calendar + admin bookings view
  app.post('/api/bookings/confirm', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const receiptToken = typeof body.receiptToken === 'string' ? body.receiptToken.trim() : '';
    const verified = receiptToken ? verifyBookingReceiptToken(receiptToken) : null;
    if (!verified) {
      res.status(403).json({ error: 'Invalid or expired booking verification receipt.' });
      return;
    }

    const { bookingId, sanitized } = verified;
    const nowMs = Date.now();
    if (!studioStore.bookings.some((b) => b.bookingId === bookingId)) {
      studioStore.bookings.unshift({
        bookingId,
        ...sanitized,
        status: 'pending',
        createdAtMs: nowMs,
        updatedAtMs: nowMs,
      });
    }
    studioStore.calendar[sanitized.eventDate] = {
      date: sanitized.eventDate,
      status: 'pending',
      bookingId,
      updatedAtMs: nowMs,
      updatedBy: 'Customer Request',
    };
    saveStudioStore(studioStore);
    res.json({ ok: true, date: sanitized.eventDate, status: 'pending' });
  });

  // Server-side validation & rate limiting for contact inquiries
  app.post('/api/contact/prepare', (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`contact:${ip}`, 10, 10 * 60 * 1000)) {
      res.status(429).json({
        error: 'Too many contact inquiries submitted. Please reach us directly on +91 95919 62821.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const name = sanitizeText(body.name, 120);
    const phone = sanitizeText(body.phone, 24);
    const email = sanitizeText(body.email, 160);
    const eventDate = sanitizeText(body.eventDate, 20);
    const message = sanitizeText(body.message, 1500);

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter your name.' });
      return;
    }
    if (!/^[0-9+\-\s()]{7,24}$/.test(phone)) {
      res.status(400).json({ error: 'Please enter a valid contact phone number.' });
      return;
    }
    if (message.length < 5) {
      res.status(400).json({ error: 'Please provide a brief message about your event.' });
      return;
    }

    const inquiryId = `INQ-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    res.json({
      inquiryId,
      sanitized: { name, phone, email, eventDate, message },
    });
  });

  // Server-side Firebase ID token verification (kept for optional Firebase tools)
  app.post('/api/admin/verify', async (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`admin-verify:${ip}`, 25, 10 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many verification attempts. Please try again shortly.' });
      return;
    }

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Missing authorization token.' });
      return;
    }
    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      res.status(401).json({ error: 'Empty authorization token.' });
      return;
    }

    try {
      const claims = await verifyFirebaseIdToken(token);
      const isBootstrappedEmail =
        claims.email_verified === true && claims.email === BOOTSTRAPPED_ADMIN_EMAIL;
      res.json({
        verified: true,
        uid: claims.sub,
        email: claims.email ?? null,
        emailVerified: Boolean(claims.email_verified),
        isBootstrappedAdmin: isBootstrappedEmail,
      });
    } catch (err) {
      res.status(403).json({
        verified: false,
        error: err instanceof Error ? err.message : 'Token verification failed.',
      });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Aurum & Atelier server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
