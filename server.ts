import 'dotenv/config';
import express, { Request, Response } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import { z } from 'zod';
import {
  DB_TABLES,
  LEGACY_TABLES,
  STORAGE_BUCKETS,
  isTableMissingError,
} from './src/lib/dbContracts.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use((_req: Request, res: Response, next: express.NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'microphone=(self), geolocation=(self), camera=(self)');
  next();
});
app.use(express.json({ limit: '8mb' }));

// Bounded sliding-window rate limiter to protect backend endpoints while distinguishing
// app-level 429s (code: APP_RATE_LIMITED) from Supabase Auth 429 responses.
const MAX_RATE_LIMIT_KEYS = 5000;
function createRateLimiter(options: {
  scope: string;
  windowMs: number;
  max: number;
  message: string;
}) {
  const hits = new Map<string, number[]>();

  return (req: Request, res: Response, next: express.NextFunction) => {
    const now = Date.now();
    const cutoff = now - options.windowMs;
    const ip = (req.ip || req.socket.remoteAddress || 'unknown').trim();
    const key = `${options.scope}:${ip}`;

    if (hits.size >= MAX_RATE_LIMIT_KEYS) {
      for (const [k, timestamps] of hits) {
        const recent = timestamps.filter((t) => t > cutoff);
        if (recent.length === 0) hits.delete(k);
        else hits.set(k, recent);
      }
      if (hits.size >= MAX_RATE_LIMIT_KEYS) {
        const firstKey = hits.keys().next().value;
        if (firstKey) hits.delete(firstKey);
      }
    }

    const recent = (hits.get(key) ?? []).filter((t) => t > cutoff);
    if (recent.length >= options.max) {
      const oldest = recent[0];
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((oldest + options.windowMs - now) / 1000)
      );
      res.setHeader('Retry-After', String(retryAfterSeconds));
      res.setHeader('X-RateLimit-Limit', String(options.max));
      res.setHeader('X-RateLimit-Remaining', '0');
      res.status(429).json({
        code: 'APP_RATE_LIMITED',
        scope: options.scope,
        retryAfterSeconds,
        error: options.message,
      });
      return;
    }

    recent.push(now);
    hits.set(key, recent);
    res.setHeader('X-RateLimit-Limit', String(options.max));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, options.max - recent.length)));
    next();
  };
}

const authConfigLimiter = createRateLimiter({
  scope: 'auth_config',
  windowMs: 60_000,
  max: 120,
  message: 'Too many configuration requests. Please wait a moment and try again.',
});
const authMeLimiter = createRateLimiter({
  scope: 'auth_session',
  windowMs: 60_000,
  max: 30,
  message: 'Too many session verification requests. Please wait a moment and try again.',
});
const diagnosisWriteLimiter = createRateLimiter({
  scope: 'diagnosis_write',
  windowMs: 60_000,
  max: 20,
  message: 'Too many crop diagnosis requests. Please wait a moment and try again.',
});
const diagnosisReadLimiter = createRateLimiter({
  scope: 'diagnosis_read',
  windowMs: 60_000,
  max: 60,
  message: 'Too many diagnosis history requests. Please wait a moment and try again.',
});

// Shared server-side Gemini client (API key stays strictly on the server)
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// Bounded in-memory caches for Module 05 Weather Intelligence (10 min TTL; stale warning > 15 min)
interface NormalizedWeatherPayload {
  latitude: number;
  longitude: number;
  timezone: string;
  fetchedAt: string;
  source: 'open-meteo';
  current: {
    temperatureC: number;
    feelsLikeC: number;
    humidityPercent: number;
    precipitationMm: number;
    precipitationProbability: number | null;
    windSpeedKmh: number;
    weatherCode: number;
    isDay: boolean;
    observedAt: string;
  };
  daily: Array<{
    date: string;
    weatherCode: number;
    tempMaxC: number;
    tempMinC: number;
    precipitationSumMm: number;
    precipitationProbMax: number;
    windSpeedMaxKmh: number;
    uvIndexMax: number;
  }>;
  hourlyNext24h: Array<{
    time: string;
    temperatureC: number | null;
    humidityPercent: number | null;
    precipitationMm: number;
    precipitationProbability: number | null;
  }>;
}

interface CachedWeather {
  storedAt: number;
  expiresAt: number;
  payload: NormalizedWeatherPayload;
}
interface WeatherAiExplanationPayload {
  available: boolean;
  model: string | null;
  overview: string;
  cropImplications: string[];
  precautions: string[];
  uncertaintyNote: string;
  generatedAt: string | null;
  error?: string | null;
}
interface CachedWeatherAdvisory {
  expiresAt: number;
  payload: WeatherAiExplanationPayload;
}

const weatherCache = new Map<string, CachedWeather>();
const weatherAiCache = new Map<string, CachedWeatherAdvisory>();
const inFlightWeatherFetches = new Map<string, Promise<NormalizedWeatherPayload>>();
const WEATHER_CACHE_TTL_MS = 10 * 60 * 1000;
const WEATHER_STALE_MS = 15 * 60 * 1000;
const MAX_CACHE_ENTRIES = 100;

const weatherReadLimiter = createRateLimiter({
  scope: 'weather_read',
  windowMs: 60_000,
  max: 60,
  message: 'Too many weather requests. Please wait a moment and try again.',
});
const weatherAdvisoryLimiter = createRateLimiter({
  scope: 'weather_advisory',
  windowMs: 60_000,
  max: 20,
  message: 'Too many weather advisory requests. Please wait a moment and try again.',
});
const recommendationsWriteLimiter = createRateLimiter({
  scope: 'recommendations_write',
  windowMs: 60_000,
  max: 15,
  message: 'Too many recommendation requests. Please wait a moment and try again.',
});
const recommendationsReadLimiter = createRateLimiter({
  scope: 'recommendations_read',
  windowMs: 60_000,
  max: 45,
  message: 'Too many recommendation history requests. Please wait a moment and try again.',
});
const marketReadLimiter = createRateLimiter({
  scope: 'market_read',
  windowMs: 60_000,
  max: 30,
  message: 'Too many market price requests. Please wait a moment and try again.',
});

const DATA_GOV_AGMARKNET_RESOURCE_ID = '9ef84268-d588-465a-a308-a864a43d0070';
const DATA_GOV_AGMARKNET_URL = `https://api.data.gov.in/resource/${DATA_GOV_AGMARKNET_RESOURCE_ID}`;
const MARKET_CACHE_TTL_MS = 15 * 60 * 1000;
const MARKET_STALE_MAX_MS = 6 * 60 * 60 * 1000;

interface NormalizedMarketRecord {
  state: string;
  district: string;
  market: string;
  commodity: string;
  variety: string;
  grade: string;
  arrivalDate: string;
  minPrice: number | null;
  maxPrice: number | null;
  modalPrice: number | null;
  unit: 'INR/quintal';
}

interface CachedMarketData {
  storedAt: number;
  expiresAt: number;
  fetchedAt: string;
  datasetTitle: string;
  total: number;
  records: NormalizedMarketRecord[];
}

const marketCache = new Map<string, CachedMarketData>();
const inFlightMarketFetches = new Map<string, Promise<CachedMarketData>>();

const marketQuerySchema = z.object({
  state: z.string().trim().max(80).optional(),
  district: z.string().trim().max(80).optional(),
  commodity: z.string().trim().max(80).optional(),
  market: z.string().trim().max(80).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).max(5000).default(0),
  refresh: z.enum(['0', '1', 'true', 'false']).optional(),
});

function parsePriceNumber(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0) return raw;
  if (typeof raw === 'string') {
    const cleaned = raw.replace(/,/g, '').trim();
    if (!cleaned) return null;
    const parsed = Number.parseFloat(cleaned);
    if (Number.isFinite(parsed) && parsed >= 0) return parsed;
  }
  return null;
}

function getDataGovApiKey(): string | null {
  const key = (process.env.DATA_GOV_IN_API_KEY || '').trim();
  return key.length >= 16 ? key : null;
}
const assistantChatLimiter = createRateLimiter({
  scope: 'assistant_chat',
  windowMs: 60_000,
  max: 20,
  message: 'Too many assistant messages. Please wait a moment and try again.',
});
const assistantReadLimiter = createRateLimiter({
  scope: 'assistant_read',
  windowMs: 60_000,
  max: 60,
  message: 'Too many conversation history requests. Please wait a moment and try again.',
});

const weatherQuerySchema = z.object({
  lat: z.coerce.number().finite().min(-90).max(90),
  lon: z.coerce.number().finite().min(-180).max(180),
  refresh: z.enum(['1', 'true', '0', 'false']).optional(),
});

const weatherAdvisoryQuerySchema = weatherQuerySchema.extend({
  lang: z.enum(['en', 'te']).default('en'),
  crop: z.string().trim().max(120).optional(),
  stage: z.string().trim().max(120).optional(),
  location: z.string().trim().max(160).optional(),
  includeAi: z.enum(['1', 'true', '0', 'false']).optional(),
});

const weatherAiOutputSchema = z.object({
  overview: z.string().trim().min(1).max(600),
  cropImplications: z.array(z.string().trim().min(1).max(280)).max(6),
  precautions: z.array(z.string().trim().min(1).max(280)).max(6),
  uncertaintyNote: z.string().trim().min(1).max(320),
});

const inspectSchema = z.object({
  imageBase64: z.string().min(64).max(7_500_000),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  language: z.enum(['en', 'te']),
  cropName: z.string().trim().max(120).optional(),
  locationLabel: z.string().trim().max(160).optional(),
  soilType: z.string().trim().max(120).optional(),
  growthStage: z.string().trim().max(120).optional(),
  farmerNotes: z.string().trim().max(800).optional(),
  weatherSummary: z.string().trim().max(600).optional(),
});

const cropGuidanceSchema = z.object({
  language: z.enum(['en', 'te']),
  districtLabel: z.string().trim().min(2).max(160),
  soilType: z.string().trim().min(2).max(120),
  season: z.enum(['kharif', 'rabi', 'zaid']),
  waterSource: z.enum(['rainfed', 'canal_borewell', 'drip_limited']),
  farmSizeAcres: z.string().trim().max(40).optional(),
  weatherSummary: z.string().trim().max(600).optional(),
});

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const LOW_CONFIDENCE_THRESHOLD = 0.6;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const diagnosisAnalyzeSchema = z.object({
  imageBase64: z.string().min(32).max(7_500_000),
  mimeType: z.enum(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']),
  language: z.enum(['en', 'te']),
  cropName: z.string().trim().min(1).max(120),
  fieldId: z.string().trim().regex(UUID_REGEX).nullable().optional(),
  soilType: z.string().trim().max(120).optional(),
  growthStage: z.string().trim().max(120).optional(),
  locationLabel: z.string().trim().max(160).optional(),
  symptomWhen: z.string().trim().max(120).optional(),
  symptomSigns: z.array(z.string().trim().max(120)).max(12).optional(),
  symptomNotes: z.string().trim().max(1000).optional(),
  weatherSummary: z.string().trim().max(600).optional(),
  saveToHistory: z.boolean().optional(),
});

const geminiDiagnosisOutputSchema = z.object({
  crop: z.string().trim().min(1).max(120),
  likely_problem: z.string().trim().min(1).max(260),
  confidence: z.number().finite().min(0).max(1),
  confidence_type: z.literal('model_estimate').default('model_estimate'),
  severity: z.enum(['low', 'moderate', 'high', 'uncertain']).nullable(),
  visible_symptoms: z.array(z.string().trim().max(240)).max(12),
  alternative_causes: z.array(z.string().trim().max(240)).max(10),
  weather_note: z.string().trim().max(400).nullable(),
  next_steps: z.array(z.string().trim().max(300)).max(10),
  additional_questions: z.array(z.string().trim().max(260)).max(8),
  expert_review_required: z.boolean(),
  language: z.enum(['en', 'te']),
  image_is_clear: z.boolean().optional(),
});

const diagnosisSaveSchema = z.object({
  imageBase64: z.string().min(32).max(7_500_000),
  mimeType: z.enum(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']),
  fieldId: z.string().trim().regex(UUID_REGEX).nullable().optional(),
  cropName: z.string().trim().min(1).max(120),
  language: z.enum(['en', 'te']),
  result: z.object({
    crop: z.string().trim().min(1).max(120),
    likely_problem: z.string().trim().min(1).max(260),
    confidence: z.number().finite().min(0).max(1),
    confidence_type: z.literal('model_estimate'),
    severity: z.enum(['low', 'moderate', 'high', 'uncertain']).nullable(),
    visible_symptoms: z.array(z.string().trim().max(240)).max(12),
    alternative_causes: z.array(z.string().trim().max(240)).max(10),
    weather_note: z.string().trim().max(400).nullable(),
    next_steps: z.array(z.string().trim().max(300)).max(10),
    additional_questions: z.array(z.string().trim().max(260)).max(8),
    expert_review_required: z.boolean(),
    language: z.enum(['en', 'te']),
    low_confidence: z.boolean(),
    confidence_threshold: z.number().finite().min(0).max(1),
    safety_note: z.string().trim().max(500),
    analyzed_at: z.string().trim().max(64),
  }),
});

function normalizeMimeType(rawMime: string): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  const lower = rawMime.toLowerCase();
  if (lower === 'image/jpg' || lower === 'image/jpeg') return 'image/jpeg';
  if (lower === 'image/png') return 'image/png';
  if (lower === 'image/webp') return 'image/webp';
  return null;
}

function extensionForMime(mime: 'image/jpeg' | 'image/png' | 'image/webp'): string {
  if (mime === 'image/png') return 'png';
  if (mime === 'image/webp') return 'webp';
  return 'jpg';
}

async function requireAuthenticatedFarmer(
  req: Request,
  res: Response
): Promise<{ user: User; supabase: SupabaseClient; token: string } | null> {
  const sb = getPublicSupabaseConfig();
  if (!sb.configured) {
    res.status(503).json({
      error: 'Supabase authentication is not configured on this server.',
    });
    return null;
  }

  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return null;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({ error: 'Invalid authorization token.' });
    return null;
  }

  const supabaseClient = createClient(sb.supabaseUrl, sb.supabaseAnonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await supabaseClient.auth.getUser(token);
  if (error || !data?.user) {
    res.status(401).json({ error: 'Your session is invalid or expired. Please sign in again.' });
    return null;
  }

  return { user: data.user, supabase: supabaseClient, token };
}

async function persistDiagnosisToSupabase(opts: {
  supabase: SupabaseClient;
  userId: string;
  imageBuffer: Buffer;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  fieldId: string | null;
  cropName: string;
  language: 'en' | 'te';
  result: z.infer<typeof diagnosisSaveSchema>['result'];
}): Promise<{
  record?: Record<string, unknown>;
  errorStatus?: number;
  errorCode?: string;
  errorMessage?: string;
}> {
  const ext = extensionForMime(opts.mimeType);
  // Server-generated UUID filename scoped inside the authenticated farmer's folder
  const objectPath = `${opts.userId}/${crypto.randomUUID()}.${ext}`;

  // Upload to canonical private 'farmer-crop-images' bucket (falls back to legacy 'crop-images' if bucket is not yet created)
  const uploaded = await uploadPrivateCropImage(
    opts.supabase,
    objectPath,
    opts.imageBuffer,
    opts.mimeType
  );
  const savedImagePath = uploaded.path;
  const savedBucket = uploaded.bucket;

  const derivedSeverity =
    opts.result.severity === 'low' ||
    opts.result.severity === 'moderate' ||
    opts.result.severity === 'high' ||
    opts.result.severity === 'uncertain'
      ? opts.result.severity
      : 'uncertain';

  let insertRes = await opts.supabase
    .from(DB_TABLES.diagnoses)
    .insert({
      farmer_id: opts.userId,
      field_id: opts.fieldId,
      crop_name: opts.cropName,
      image_path: savedImagePath,
      severity: derivedSeverity,
      result_json: opts.result,
      confidence: opts.result.confidence,
      language: opts.language,
    })
    .select('*')
    .single();

  if (isTableMissingError(insertRes.error)) {
    insertRes = await opts.supabase
      .from(LEGACY_TABLES.cropDiagnoses)
      .insert({
        farmer_id: opts.userId,
        field_id: opts.fieldId,
        crop_name: opts.cropName,
        image_path: savedImagePath,
        result_json: opts.result,
        confidence: opts.result.confidence,
        language: opts.language,
      })
      .select('*')
      .single();
  }

  const { data, error } = insertRes;

  if (error) {
    if (savedImagePath && savedBucket) {
      await opts.supabase.storage.from(savedBucket).remove([savedImagePath]);
    }
    if (isTableMissingError(error)) {
      return {
        errorStatus: 503,
        errorCode: 'SCHEMA_MISSING',
        errorMessage:
          'The diagnoses table has not been created in Supabase yet. Run supabase/migrations/ (or supabase/schema.sql) in your SQL Editor.',
      };
    }
    return {
      errorStatus: 400,
      errorCode: error.code,
      errorMessage: 'Unable to save diagnosis record. Please verify your field selection and retry.',
    };
  }

  const signedImageUrl = savedImagePath
    ? await createPrivateCropSignedUrl(opts.supabase, savedImagePath, savedBucket)
    : null;

  return {
    record: {
      ...(data as Record<string, unknown>),
      signed_image_url: signedImageUrl,
    },
  };
}

async function uploadPrivateCropImage(
  supabase: SupabaseClient,
  objectPath: string,
  buffer: Buffer,
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp'
): Promise<{ path: string | null; bucket: string | null }> {
  const primary = await supabase.storage
    .from(STORAGE_BUCKETS.farmerCropImages)
    .upload(objectPath, buffer, { contentType: mimeType, upsert: false });

  if (!primary.error && primary.data?.path) {
    return { path: primary.data.path, bucket: STORAGE_BUCKETS.farmerCropImages };
  }

  const errMsg = (primary.error?.message || '').toLowerCase();
  if (errMsg.includes('bucket') && errMsg.includes('not found')) {
    const legacy = await supabase.storage
      .from(STORAGE_BUCKETS.legacyCropImages)
      .upload(objectPath, buffer, { contentType: mimeType, upsert: false });
    if (!legacy.error && legacy.data?.path) {
      return { path: legacy.data.path, bucket: STORAGE_BUCKETS.legacyCropImages };
    }
    if (legacy.error) {
      console.warn('Legacy private image upload skipped or failed:', legacy.error.message);
    }
    return { path: null, bucket: null };
  }

  if (primary.error) {
    console.warn('Private image upload skipped or failed:', primary.error.message);
  }
  return { path: null, bucket: null };
}

async function createPrivateCropSignedUrl(
  supabase: SupabaseClient,
  imagePath: string,
  preferredBucket?: string | null
): Promise<string | null> {
  const buckets = preferredBucket
    ? [
        preferredBucket,
        preferredBucket === STORAGE_BUCKETS.farmerCropImages
          ? STORAGE_BUCKETS.legacyCropImages
          : STORAGE_BUCKETS.farmerCropImages,
      ]
    : [STORAGE_BUCKETS.farmerCropImages, STORAGE_BUCKETS.legacyCropImages];

  for (const bucket of buckets) {
    const signed = await supabase.storage.from(bucket).createSignedUrl(imagePath, 3600);
    if (!signed.error && signed.data?.signedUrl) {
      return signed.data.signedUrl;
    }
  }
  return null;
}

const weatherPersistTracker = new Map<string, number>();
const WEATHER_PERSIST_INTERVAL_MS = 15 * 60 * 1000;

async function persistWeatherRecordIfAuthenticated(
  req: Request,
  payload: NormalizedWeatherPayload,
  stale: boolean
): Promise<void> {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) return;
    const token = authHeader.slice(7).trim();
    if (!token) return;
    const sb = getPublicSupabaseConfig();
    if (!sb.configured) return;

    const client = createClient(sb.supabaseUrl, sb.supabaseAnonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: userData, error: userErr } = await client.auth.getUser(token);
    if (userErr || !userData?.user) return;

    const key = `${userData.user.id}:${payload.latitude.toFixed(2)},${payload.longitude.toFixed(2)}`;
    const now = Date.now();
    const last = weatherPersistTracker.get(key) ?? 0;
    if (now - last < WEATHER_PERSIST_INTERVAL_MS) return;

    weatherPersistTracker.set(key, now);
    if (weatherPersistTracker.size > 1000) {
      const oldest = weatherPersistTracker.keys().next().value;
      if (oldest) weatherPersistTracker.delete(oldest);
    }

    const today = payload.daily[0] ?? null;
    await client.from(DB_TABLES.weatherRecords).insert({
      farmer_id: userData.user.id,
      source: 'open-meteo',
      latitude: payload.latitude,
      longitude: payload.longitude,
      timezone: payload.timezone,
      observed_at: payload.fetchedAt,
      expires_at: new Date(now + WEATHER_CACHE_TTL_MS).toISOString(),
      is_stale: stale,
      temperature_c: payload.current.temperatureC,
      apparent_temperature_c: payload.current.feelsLikeC,
      relative_humidity_pct: payload.current.humidityPercent,
      rainfall_mm: payload.current.precipitationMm,
      precipitation_prob_pct: payload.current.precipitationProbability ?? today?.precipitationProbMax ?? null,
      wind_speed_kmh: payload.current.windSpeedKmh,
      weather_code: payload.current.weatherCode,
      current_json: payload.current,
      forecast_json: payload.daily,
    });
  } catch {
    // Non-blocking best-effort snapshot persistence
  }
}

function verifyImageMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

function getUpstreamErrorMessage(err: unknown): { status: number; message: string } {
  const e = err as { status?: number; message?: string };
  const status = typeof e?.status === 'number' ? e.status : 502;
  const raw = e?.message || 'Upstream service request failed';
  if (status === 400 || status === 403) {
    return {
      status: 503,
      message: 'The AI advisory service could not authenticate. Please verify server configuration.',
    };
  }
  if (status === 429) {
    return {
      status: 429,
      message: 'The AI advisory service is temporarily busy. Please wait a moment and try again.',
    };
  }
  return { status: 502, message: raw.slice(0, 220) };
}

function getPublicSupabaseConfig() {
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const supabaseAnonKey = (
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();
  const configured = Boolean(supabaseUrl && supabaseAnonKey);
  return {
    configured,
    supabaseUrl: configured ? supabaseUrl : '',
    supabaseAnonKey: configured ? supabaseAnonKey : '',
    googleEnabled: configured && process.env.SUPABASE_GOOGLE_AUTH_ENABLED === 'true',
    phoneAuthEnabled: configured && process.env.SUPABASE_PHONE_AUTH_ENABLED === 'true',
  };
}

// Dedicated health-check endpoint for deployment monitors & load balancers
app.get('/api/health', (_req: Request, res: Response) => {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const geminiConfigured = Boolean(geminiKey && geminiKey !== 'MY_GEMINI_API_KEY');
  const sb = getPublicSupabaseConfig();
  const marketConfigured = Boolean(getDataGovApiKey());

  res.status(200).json({
    status: 'ok',
    service: 'pantamitra-ai',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    freeTierOnly: true,
    checks: {
      gemini: geminiConfigured ? 'configured' : 'missing',
      supabase: sb.configured ? 'configured' : 'missing',
      openMeteo: 'available',
      marketPrices: marketConfigured ? 'configured' : 'missing',
    },
  });
});

// Health & real integration readiness (never returns keys or secret values)
app.get('/api/status', (_req: Request, res: Response) => {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const geminiConfigured = Boolean(geminiKey && geminiKey !== 'MY_GEMINI_API_KEY');
  const sb = getPublicSupabaseConfig();

  res.json({
    geminiConfigured,
    openMeteoAvailable: true,
    marketDataConfigured: Boolean(getDataGovApiKey()),
    supabaseConfigured: sb.configured,
    supabaseUrlSet: Boolean(sb.supabaseUrl),
    authMode: sb.configured ? 'supabase_ready' : 'setup_required',
  });
});

// Live Mandi Market Prices proxy (data.gov.in AGMARKNET — API key strictly server-side)
app.get('/api/v1/market/prices', marketReadLimiter, async (req: Request, res: Response) => {
  const apiKey = getDataGovApiKey();
  if (!apiKey) {
    res.status(503).json({
      code: 'MARKET_API_KEY_MISSING',
      error:
        'DATA_GOV_IN_API_KEY is not configured on the server yet. Add it in Settings → Secrets to load live mandi prices.',
      records: [],
    });
    return;
  }

  const parsed = marketQuerySchema.safeParse({
    state: typeof req.query.state === 'string' ? req.query.state : undefined,
    district: typeof req.query.district === 'string' ? req.query.district : undefined,
    commodity: typeof req.query.commodity === 'string' ? req.query.commodity : undefined,
    market: typeof req.query.market === 'string' ? req.query.market : undefined,
    limit: req.query.limit ?? 50,
    offset: req.query.offset ?? 0,
    refresh: typeof req.query.refresh === 'string' ? req.query.refresh : undefined,
  });

  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid market filter parameters.' });
    return;
  }

  const { state, district, commodity, market, limit, offset } = parsed.data;
  const forceRefresh = parsed.data.refresh === '1' || parsed.data.refresh === 'true';

  const normalizedFilters = {
    state: state || null,
    district: district || null,
    commodity: commodity || null,
    market: market || null,
  };
  const cacheKey = JSON.stringify({ ...normalizedFilters, limit, offset }).toLowerCase();
  const now = Date.now();
  const cachedEntry = marketCache.get(cacheKey);

  if (!forceRefresh && cachedEntry && cachedEntry.expiresAt > now) {
    res.json({
      source: 'data.gov.in',
      datasetTitle: cachedEntry.datasetTitle,
      resourceId: DATA_GOV_AGMARKNET_RESOURCE_ID,
      fetchedAt: cachedEntry.fetchedAt,
      cached: true,
      stale: false,
      cacheAgeSeconds: Math.round((now - cachedEntry.storedAt) / 1000),
      total: cachedEntry.total,
      count: cachedEntry.records.length,
      limit,
      offset,
      filters: normalizedFilters,
      records: cachedEntry.records,
    });
    return;
  }

  const upstreamUrl = new URL(DATA_GOV_AGMARKNET_URL);
  upstreamUrl.searchParams.set('api-key', apiKey);
  upstreamUrl.searchParams.set('format', 'json');
  upstreamUrl.searchParams.set('limit', String(limit));
  upstreamUrl.searchParams.set('offset', String(offset));
  if (state) upstreamUrl.searchParams.set('filters[state]', state);
  if (district) upstreamUrl.searchParams.set('filters[district]', district);
  if (commodity) upstreamUrl.searchParams.set('filters[commodity]', commodity);
  if (market) upstreamUrl.searchParams.set('filters[market]', market);

  try {
    let fetchPromise = inFlightMarketFetches.get(cacheKey);
    if (!fetchPromise) {
      fetchPromise = (async () => {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 12_000);
        try {
          const upstream = await fetch(upstreamUrl.toString(), {
            signal: controller.signal,
            headers: { Accept: 'application/json' },
          });

          if (upstream.status === 401 || upstream.status === 403) {
            const err = new Error('MARKET_AUTH_FAILED');
            (err as Error & { status?: number }).status = 502;
            throw err;
          }
          if (upstream.status === 429) {
            const err = new Error('MARKET_RATE_LIMITED');
            (err as Error & { status?: number }).status = 429;
            throw err;
          }
          if (!upstream.ok) {
            throw new Error(`data.gov.in returned HTTP ${upstream.status}`);
          }

          const body = (await upstream.json()) as {
            title?: string;
            total?: number;
            records?: Array<Record<string, unknown>>;
          };

          const rawRecords = Array.isArray(body.records) ? body.records : [];
          const normalizedRecords: NormalizedMarketRecord[] = rawRecords.map((r) => ({
            state: String(r.state ?? '').trim(),
            district: String(r.district ?? '').trim(),
            market: String(r.market ?? '').trim(),
            commodity: String(r.commodity ?? '').trim(),
            variety: String(r.variety ?? '').trim(),
            grade: String(r.grade ?? '').trim(),
            arrivalDate: String(r.arrival_date ?? '').trim(),
            minPrice: parsePriceNumber(r.min_price),
            maxPrice: parsePriceNumber(r.max_price),
            modalPrice: parsePriceNumber(r.modal_price),
            unit: 'INR/quintal',
          }));

          const entry: CachedMarketData = {
            storedAt: Date.now(),
            expiresAt: Date.now() + MARKET_CACHE_TTL_MS,
            fetchedAt: new Date().toISOString(),
            datasetTitle:
              typeof body.title === 'string' && body.title.trim()
                ? body.title.trim()
                : 'Current Daily Price of Various Commodities from Various Markets (Mandi)',
            total:
              typeof body.total === 'number' && Number.isFinite(body.total)
                ? body.total
                : normalizedRecords.length,
            records: normalizedRecords,
          };

          if (marketCache.size >= MAX_CACHE_ENTRIES) {
            const oldestKey = marketCache.keys().next().value;
            if (oldestKey) marketCache.delete(oldestKey);
          }
          marketCache.set(cacheKey, entry);
          return entry;
        } finally {
          clearTimeout(timeoutId);
        }
      })();
      inFlightMarketFetches.set(cacheKey, fetchPromise);
    }

    const fresh = await fetchPromise;
    res.json({
      source: 'data.gov.in',
      datasetTitle: fresh.datasetTitle,
      resourceId: DATA_GOV_AGMARKNET_RESOURCE_ID,
      fetchedAt: fresh.fetchedAt,
      cached: false,
      stale: false,
      cacheAgeSeconds: 0,
      total: fresh.total,
      count: fresh.records.length,
      limit,
      offset,
      filters: normalizedFilters,
      records: fresh.records,
    });
  } catch (err) {
    const statusErr = (err as Error & { status?: number })?.status;
    const msg = (err as Error)?.message || '';

    // Serve recent cached records honestly flagged as stale if upstream fails transiently
    if (
      cachedEntry &&
      now - cachedEntry.storedAt <= MARKET_STALE_MAX_MS &&
      msg !== 'MARKET_AUTH_FAILED'
    ) {
      res.json({
        source: 'data.gov.in',
        datasetTitle: cachedEntry.datasetTitle,
        resourceId: DATA_GOV_AGMARKNET_RESOURCE_ID,
        fetchedAt: cachedEntry.fetchedAt,
        cached: true,
        stale: true,
        cacheAgeSeconds: Math.round((now - cachedEntry.storedAt) / 1000),
        total: cachedEntry.total,
        count: cachedEntry.records.length,
        limit,
        offset,
        filters: normalizedFilters,
        records: cachedEntry.records,
      });
      return;
    }

    if (msg === 'MARKET_AUTH_FAILED') {
      res.status(502).json({
        code: 'MARKET_AUTH_FAILED',
        error: 'The configured DATA_GOV_IN_API_KEY was rejected by data.gov.in. Please verify your key.',
      });
      return;
    }
    if (statusErr === 429 || msg === 'MARKET_RATE_LIMITED') {
      res.status(429).json({
        code: 'MARKET_RATE_LIMITED',
        error: 'data.gov.in rate limit reached temporarily. Please wait a moment and try again.',
      });
      return;
    }

    console.error('data.gov.in market prices fetch failed:', msg);
    res.status(502).json({
      error: 'Unable to reach data.gov.in market price service right now. Please retry shortly.',
    });
  } finally {
    inFlightMarketFetches.delete(cacheKey);
  }
});

// Public Supabase Auth configuration (anon key only; service-role key NEVER leaves the server)
app.get('/api/auth/config', authConfigLimiter, (_req: Request, res: Response) => {
  res.json(getPublicSupabaseConfig());
});

// Protected farmer verification route — verifies Bearer JWT with Supabase Auth, never trusts client user IDs
app.get('/api/auth/me', authMeLimiter, async (req: Request, res: Response) => {
  const sb = getPublicSupabaseConfig();
  if (!sb.configured) {
    res.status(503).json({ error: 'Supabase authentication is not configured on this server.' });
    return;
  }

  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing Bearer authorization token.' });
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({ error: 'Invalid authorization token.' });
    return;
  }

  try {
    const supabaseClient = createClient(sb.supabaseUrl, sb.supabaseAnonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    if (userError || !userData?.user) {
      res.status(401).json({ error: 'Session is invalid or expired.' });
      return;
    }

    const { data: profile, error: profileError } = await supabaseClient
      .from('farmer_profiles')
      .select(
        'id, full_name, email, phone, preferred_language, village, district, state, pin_code, farming_experience_years, onboarding_completed, onboarding_completed_at, created_at, updated_at'
      )
      .eq('id', userData.user.id)
      .maybeSingle();

    if (profileError) {
      console.error('Failed loading farmer profile:', profileError.code, profileError.message);
    }

    const meta = userData.user.user_metadata ?? {};
    res.json({
      user: {
        id: userData.user.id,
        email: userData.user.email,
        phone: userData.user.phone ?? null,
        emailConfirmed: Boolean(userData.user.email_confirmed_at),
        metadata: {
          full_name: typeof meta.full_name === 'string' ? meta.full_name : '',
          phone: typeof meta.phone === 'string' ? meta.phone : '',
          preferred_language:
            meta.preferred_language === 'en' || meta.preferred_language === 'te'
              ? meta.preferred_language
              : 'te',
        },
      },
      profile: profile ?? null,
      profileErrorCode: profileError?.code ?? null,
      profileErrorMessage: profileError?.message ?? null,
      schemaMissing: profileError?.code === 'PGRST205',
    });
  } catch (err) {
    console.error('Protected /api/auth/me error:', err);
    res.status(500).json({ error: 'Could not verify farmer session.' });
  }
});

// Shared Open-Meteo fetcher with responsible caching & zero invented fallback data
async function fetchNormalizedOpenMeteoWeather(
  lat: number,
  lon: number,
  forceRefresh = false
): Promise<{
  payload: NormalizedWeatherPayload;
  cached: boolean;
  cacheAgeSeconds: number;
  stale: boolean;
}> {
  const cacheKey = `${lat.toFixed(2)},${lon.toFixed(2)}`;
  const now = Date.now();
  const cachedEntry = weatherCache.get(cacheKey);
  if (!forceRefresh && cachedEntry && cachedEntry.expiresAt > now) {
    const ageMs = Math.max(0, now - cachedEntry.storedAt);
    return {
      payload: cachedEntry.payload,
      cached: true,
      cacheAgeSeconds: Math.round(ageMs / 1000),
      stale: ageMs > WEATHER_STALE_MS,
    };
  }

  // Coalesce concurrent identical upstream fetches into a single Open-Meteo request
  let pending = inFlightWeatherFetches.get(cacheKey);
  if (!pending) {
    pending = (async () => {
      const url = new URL('https://api.open-meteo.com/v1/forecast');
      url.searchParams.set('latitude', lat.toFixed(4));
      url.searchParams.set('longitude', lon.toFixed(4));
      url.searchParams.set(
        'current',
        'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,is_day'
      );
      url.searchParams.set(
        'hourly',
        'temperature_2m,relative_humidity_2m,precipitation_probability,precipitation'
      );
      url.searchParams.set(
        'daily',
        'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,uv_index_max'
      );
      url.searchParams.set('timezone', 'auto');
      url.searchParams.set('forecast_days', '7');

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 9000);
      const upstream = await fetch(url.toString(), {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      }).finally(() => clearTimeout(timeout));

      if (!upstream.ok) {
        throw new Error(`Open-Meteo returned HTTP ${upstream.status}.`);
      }

      const data = (await upstream.json()) as {
        latitude: number;
        longitude: number;
        timezone: string;
        current: {
          time: string;
          temperature_2m: number;
          relative_humidity_2m: number;
          apparent_temperature: number;
          precipitation: number;
          weather_code: number;
          wind_speed_10m: number;
          is_day: number;
        };
        hourly?: {
          time?: string[];
          temperature_2m?: Array<number | null>;
          relative_humidity_2m?: Array<number | null>;
          precipitation?: Array<number | null>;
          precipitation_probability?: Array<number | null>;
        };
        daily: {
          time: string[];
          weather_code: number[];
          temperature_2m_max: number[];
          temperature_2m_min: number[];
          precipitation_sum: number[];
          precipitation_probability_max: number[];
          wind_speed_10m_max: number[];
          uv_index_max: number[];
        };
      };

      const hourlyTimes = data.hourly?.time ?? [];
      const currentHourPrefix = (data.current.time || '').slice(0, 13);
      let startIdx = hourlyTimes.findIndex((t) => t.startsWith(currentHourPrefix));
      if (startIdx < 0) startIdx = 0;

      const hourlyNext24h = hourlyTimes.slice(startIdx, startIdx + 24).map((time, offset) => {
        const idx = startIdx + offset;
        const probRaw = data.hourly?.precipitation_probability?.[idx];
        const tempRaw = data.hourly?.temperature_2m?.[idx];
        const humRaw = data.hourly?.relative_humidity_2m?.[idx];
        const precipRaw = data.hourly?.precipitation?.[idx];
        return {
          time,
          temperatureC: typeof tempRaw === 'number' ? tempRaw : null,
          humidityPercent: typeof humRaw === 'number' ? humRaw : null,
          precipitationMm: typeof precipRaw === 'number' ? precipRaw : 0,
          precipitationProbability: typeof probRaw === 'number' ? probRaw : null,
        };
      });

      const currentHourProb =
        hourlyNext24h[0]?.precipitationProbability ??
        (typeof data.daily.precipitation_probability_max?.[0] === 'number'
          ? data.daily.precipitation_probability_max[0]
          : null);

      const built: NormalizedWeatherPayload = {
        latitude: data.latitude,
        longitude: data.longitude,
        timezone: data.timezone || 'Asia/Kolkata',
        fetchedAt: new Date().toISOString(),
        source: 'open-meteo',
        current: {
          temperatureC: data.current.temperature_2m,
          feelsLikeC: data.current.apparent_temperature,
          humidityPercent: data.current.relative_humidity_2m,
          precipitationMm: data.current.precipitation,
          precipitationProbability: currentHourProb,
          windSpeedKmh: data.current.wind_speed_10m,
          weatherCode: data.current.weather_code,
          isDay: data.current.is_day === 1,
          observedAt: data.current.time,
        },
        daily: data.daily.time.map((date, idx) => ({
          date,
          weatherCode: data.daily.weather_code[idx] ?? 0,
          tempMaxC: data.daily.temperature_2m_max[idx] ?? 0,
          tempMinC: data.daily.temperature_2m_min[idx] ?? 0,
          precipitationSumMm: data.daily.precipitation_sum[idx] ?? 0,
          precipitationProbMax: data.daily.precipitation_probability_max[idx] ?? 0,
          windSpeedMaxKmh: data.daily.wind_speed_10m_max[idx] ?? 0,
          uvIndexMax: data.daily.uv_index_max[idx] ?? 0,
        })),
        hourlyNext24h,
      };

      if (weatherCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = weatherCache.keys().next().value;
        if (oldestKey) weatherCache.delete(oldestKey);
      }
      weatherCache.set(cacheKey, {
        storedAt: Date.now(),
        expiresAt: Date.now() + WEATHER_CACHE_TTL_MS,
        payload: built,
      });

      return built;
    })().finally(() => {
      inFlightWeatherFetches.delete(cacheKey);
    });
    inFlightWeatherFetches.set(cacheKey, pending);
  }

  try {
    const payload = await pending;
    return { payload, cached: false, cacheAgeSeconds: 0, stale: false };
  } catch (err) {
    // If Open-Meteo is unreachable and an older cached reading exists, return it honestly as stale
    // so the UI warns the farmer and skips proactive action directives.
    if (cachedEntry) {
      const ageMs = Math.max(0, Date.now() - cachedEntry.storedAt);
      return {
        payload: cachedEntry.payload,
        cached: true,
        cacheAgeSeconds: Math.round(ageMs / 1000),
        stale: true,
      };
    }
    throw err;
  }
}



function buildWeatherIntelligence(
  weather: NormalizedWeatherPayload,
  lang: 'en' | 'te',
  cropName: string | null,
  growthStage: string | null,
  stale: boolean
) {
  const alerts: Array<{
    id: string;
    severity: 'info' | 'watch' | 'warning';
    category: 'rain' | 'drainage' | 'heat' | 'humidity' | 'wind' | 'thunderstorm';
    title: string;
    message: string;
    forecastPeriod: string;
  }> = [];

  const advisories: Array<{
    id: string;
    category:
      | 'rain_preparation'
      | 'drainage'
      | 'irrigation'
      | 'heat_stress'
      | 'humidity_monitoring'
      | 'wind_safety'
      | 'field_scouting';
    priority: 'high' | 'moderate' | 'low';
    title: string;
    summary: string;
    actionWindow: string;
  }> = [];

  const te = lang === 'te';
  const cropCtxEn = cropName
    ? ` for ${cropName}${growthStage ? ` (${growthStage} stage)` : ''}`
    : '';
  const cropCtxTe = cropName
    ? ` ${cropName}${growthStage ? ` (${growthStage} దశ)` : ''} పంటకు`
    : '';

  // Do not recommend actions based on stale weather data
  if (stale) {
    return { alerts, advisories };
  }

  const today = weather.daily[0];
  const next3Days = weather.daily.slice(0, 3);
  const next7RainyDays = weather.daily.filter(
    (d) => d.precipitationProbMax >= 50 || d.precipitationSumMm >= 5
  );
  const thunderstormDay = weather.daily.find((d) => d.weatherCode >= 95);
  const maxRainProb24h = weather.hourlyNext24h.reduce(
    (m, h) => Math.max(m, h.precipitationProbability ?? 0),
    today?.precipitationProbMax ?? 0
  );
  const maxRainMmNext3 = next3Days.reduce((m, d) => Math.max(m, d.precipitationSumMm), 0);
  const totalRainMm7d = weather.daily.reduce((s, d) => s + d.precipitationSumMm, 0);
  const peakTemp3d = next3Days.reduce((m, d) => Math.max(m, d.tempMaxC), weather.current.temperatureC);
  const peakWindToday = Math.max(weather.current.windSpeedKmh, today?.windSpeedMaxKmh ?? 0);

  // 1. Thunderstorm alert
  if (thunderstormDay) {
    alerts.push({
      id: 'thunderstorm',
      severity: 'warning',
      category: 'thunderstorm',
      title: te ? 'ఉరుములతో కూడిన వర్ష హెచ్చరిక' : 'Thunderstorm risk forecasted',
      message: te
        ? `${thunderstormDay.date} నాడు ఉరుములతో కూడిన వర్షం సూచించబడింది. బహిరంగ పొలం పనులను మరియు పిచికారీని వాయిదా వేయండి.`
        : `Open-Meteo forecasts thunderstorm conditions on ${thunderstormDay.date}. Pause open-field work and spraying during storm hours.`,
      forecastPeriod: thunderstormDay.date,
    });
  }

  // 2. Rain preparation & drainage
  if (weather.current.precipitationMm > 0 || maxRainProb24h >= 50 || maxRainMmNext3 >= 5) {
    const rainWindow =
      weather.current.precipitationMm > 0
        ? te ? 'ప్రస్తుతం' : 'Currently active'
        : maxRainProb24h >= 50
        ? te ? 'రాబోయే 24 గంటలు' : 'Next 24 hours'
        : next7RainyDays[0]?.date ?? (te ? 'రాబోయే 3 రోజులు' : 'Next 3 days');

    alerts.push({
      id: 'rain-watch',
      severity: maxRainMmNext3 >= 20 ? 'warning' : 'watch',
      category: 'rain',
      title: te ? 'వర్ష సూచన గమనిక' : 'Expected rainfall window',
      message: te
        ? `${rainWindow} లో వర్ష అవకాశం గరిష్టంగా ${maxRainProb24h}% మరియు 3 రోజులలో గరిష్టంగా ${maxRainMmNext3.toFixed(1)} మి.మీ వర్షం నమోదయ్యే సూచన ఉంది.`
        : `Forecast shows up to ${maxRainProb24h}% rain probability (${rainWindow}) and up to ${maxRainMmNext3.toFixed(1)} mm in a day over the next 3 days.`,
      forecastPeriod: rainWindow,
    });

    advisories.push({
      id: 'rain-prep',
      category: 'rain_preparation',
      priority: 'high',
      title: te ? 'వర్షం ముందు జాగ్రత్తలు' : 'Rain preparation',
      summary: te
        ? `${cropCtxTe} వర్షం వచ్చే సమయంలో ఎటువంటి పిచికారీ లేదా పైపాటు ఎరువులు వేయకండి. కోతకు సిద్ధంగా ఉన్న పంటను సురక్షితంగా నిల్వ చేయండి.`
        : `Avoid foliar spraying and top-dressing fertilizer ahead of the forecasted rain${cropCtxEn}. Protect harvested produce from moisture.`,
      actionWindow: rainWindow,
    });

    advisories.push({
      id: 'drainage',
      category: 'drainage',
      priority: maxRainMmNext3 >= 15 ? 'high' : 'moderate',
      title: te ? 'ఫీల్డ్ డ్రైనేజీ తనిఖీ' : 'Field drainage inspection',
      summary: te
        ? `నీరు నిల్వ ఉండకుండా${cropCtxTe} కాలువలు మరియు బోదెలను ముందే శుభ్రం చేసి తెరిచి ఉంచండి.`
        : `Clear field bunds and drainage outlets before rainfall arrives so standing water does not stress roots${cropCtxEn}.`,
      actionWindow: te ? 'వర్షానికి ముందు' : 'Before expected rain',
    });
  } else if (next7RainyDays.length > 0) {
    const firstRain = next7RainyDays[0];
    advisories.push({
      id: 'upcoming-rain-plan',
      category: 'rain_preparation',
      priority: 'moderate',
      title: te ? 'రాబోయే వర్షానికి ప్రణాళిక' : 'Upcoming rain window',
      summary: te
        ? `${firstRain.date} నాడు ${firstRain.precipitationProbMax}% వర్ష అవకాశం (${firstRain.precipitationSumMm.toFixed(1)} మి.మీ) ఉంది. ఆ తేదీకి ముందు పొలం పనులను ప్రణాళిక చేయండి.`
        : `Rain is forecasted on ${firstRain.date} (${firstRain.precipitationProbMax}% chance, ${firstRain.precipitationSumMm.toFixed(1)} mm). Schedule spraying and harvest prep around that date.`,
      actionWindow: firstRain.date,
    });
  }

  // 3. Irrigation consideration
  if (maxRainProb24h >= 60 || totalRainMm7d >= 15) {
    advisories.push({
      id: 'irrigation-hold',
      category: 'irrigation',
      priority: 'moderate',
      title: te ? 'నీటిపారుదల సలహా — వేచి చూడండి' : 'Irrigation consideration',
      summary: te
        ? `వచ్చే 7 రోజులలో మొత్తం ~${totalRainMm7d.toFixed(1)} మి.మీ వర్షం సూచించబడింది. మట్టి తేమను తనిఖీ చేసిన తర్వాత మాత్రమే అదనపు నీరు పెట్టండి.`
        : `Roughly ${totalRainMm7d.toFixed(1)} mm of rainfall is forecasted across the next 7 days. Check soil moisture before irrigating to prevent overwatering${cropCtxEn}.`,
      actionWindow: te ? 'నేడు / రేపు' : 'Today / Tomorrow',
    });
  } else {
    advisories.push({
      id: 'irrigation-check',
      category: 'irrigation',
      priority: peakTemp3d >= 35 ? 'high' : 'low',
      title: te ? 'నీటిపారుదల సమయం' : 'Irrigation consideration',
      summary: te
        ? `రాబోయే 7 రోజులలో వర్షపాతం తక్కువ (${totalRainMm7d.toFixed(1)} మి.మీ). ఆవిరి నష్టాన్ని తగ్గించడానికి తెల్లవారుజామున లేదా సాయంత్రం మట్టి తేమ ఆధారంగా నీరు పెట్టండి.`
        : `Low rainfall (${totalRainMm7d.toFixed(1)} mm) is forecasted over the next 7 days. Check root-zone moisture and prefer early morning or evening irrigation${cropCtxEn}.`,
      actionWindow: te ? 'ఉదయం / సాయంత్రం' : 'Early morning / Evening',
    });
  }

  // 4. Heat stress precautions
  if (peakTemp3d >= 35) {
    alerts.push({
      id: 'heat-watch',
      severity: peakTemp3d >= 40 ? 'warning' : 'watch',
      category: 'heat',
      title: te ? 'అధిక ఉష్ణోగ్రత గమనిక' : 'Elevated heat forecasted',
      message: te
        ? `రాబోయే 3 రోజులలో గరిష్ట ఉష్ణోగ్రత ${Math.round(peakTemp3d)}°C చేరే అవకాశం ఉంది (ప్రస్తుతం ${Math.round(weather.current.temperatureC)}°C).`
        : `Temperatures are forecasted to reach ${Math.round(peakTemp3d)}°C within the next 3 days (currently ${Math.round(weather.current.temperatureC)}°C).`,
      forecastPeriod: te ? 'రాబోయే 3 రోజులు' : 'Next 3 days',
    });

    advisories.push({
      id: 'heat-stress',
      category: 'heat_stress',
      priority: 'high',
      title: te ? 'వేడి ఒత్తిడి నివారణ చర్యలు' : 'Heat stress precautions',
      summary: te
        ? `${cropCtxTe} మధ్యాహ్నం సమయంలో పిచికారీ చేయకండి. తేమ నిల్వ కోసం మల్చింగ్ మరియు సాయంత్రం తేలికపాటి నీటిపారుదల సహాయపడతాయి.`
        : `Avoid midday spraying${cropCtxEn}. Light mulch cover and early morning/evening watering help reduce heat stress and evaporation.`,
      actionWindow: te ? 'మధ్యాహ్నం వేడి సమయాలు' : 'Peak afternoon hours',
    });
  }

  // 5. High humidity monitoring (explicitly does NOT diagnose disease)
  if (weather.current.humidityPercent >= 78) {
    alerts.push({
      id: 'humidity-watch',
      severity: 'info',
      category: 'humidity',
      title: te ? 'అధిక తేమ నమోదైంది' : 'High relative humidity',
      message: te
        ? `ప్రస్తుతం గాలిలో తేమ ${Math.round(weather.current.humidityPercent)}% ఉంది. ఇది పంట ఆకులపై తేమను ఎక్కువసేపు నిలుపుతుంది (ఇది వ్యాధి నిర్ధారణ కాదు).`
        : `Current relative humidity is ${Math.round(weather.current.humidityPercent)}%. Dampness can linger on leaves (this is not a disease diagnosis).`,
      forecastPeriod: te ? 'ప్రస్తుతం' : 'Current reading',
    });

    advisories.push({
      id: 'humidity-monitor',
      category: 'humidity_monitoring',
      priority: 'moderate',
      title: te ? 'తేమ సంబంధిత పంట పరిశీలన' : 'Humidity-related crop monitoring',
      summary: te
        ? `అధిక తేమ వల్ల ఆకుల కింది భాగాన్ని మరియు దట్టమైన మొక్కల మధ్య గాలి ప్రసరణను పరిశీలించండి. అనుమానాస్పద మచ్చలు కనిపిస్తే ఫోటో స్కాన్ లేదా వ్యవసాయ అధికారిని సంప్రదించండి.`
        : `Inspect lower leaves and inner canopy for visible spots or dampness${cropCtxEn}. Weather alone does not confirm a disease — use direct field scouting if symptoms appear.`,
      actionWindow: te ? 'ఉదయం ఆకులు ఆరిన తర్వాత' : 'Morning after dew dries',
    });
  }

  // 6. Wind safety
  if (peakWindToday >= 18) {
    alerts.push({
      id: 'wind-watch',
      severity: peakWindToday >= 30 ? 'warning' : 'watch',
      category: 'wind',
      title: te ? 'అధిక గాలి వేగం' : 'Elevated wind speeds',
      message: te
        ? `నేటి గాలి వేగం గరిష్టంగా ${Math.round(peakWindToday)} కి.మీ/గం వరకు వెళ్లే అవకాశం ఉంది.`
        : `Wind speeds may reach ${Math.round(peakWindToday)} km/h today (currently ${Math.round(weather.current.windSpeedKmh)} km/h).`,
      forecastPeriod: te ? 'నేడు' : 'Today',
    });

    advisories.push({
      id: 'wind-safety',
      category: 'wind_safety',
      priority: 'moderate',
      title: te ? 'గాలి సమయంలో పిచికారీ జాగ్రత్త' : 'Wind & spraying safety',
      summary: te
        ? `గాలి వేగం ఎక్కువగా ఉన్నప్పుడు మందుల పిచికారీ చేయడం వల్ల పక్క పొలాలకు వెళ్లే ప్రమాదం ఉంది. గాలి తక్కువగా ఉన్న సమయాన్ని ఎంచుకోండి.`
        : `Strong wind increases spray drift and can bend young or tall stems${cropCtxEn}. Delay spraying until calmer hours.`,
      actionWindow: te ? 'గాలి తగ్గే వరకు' : 'Wait for calmer hours',
    });
  }

  // Ensure at least one calm routine advisory
  if (advisories.length === 0) {
    advisories.push({
      id: 'routine-scouting',
      category: 'field_scouting',
      priority: 'low',
      title: te ? 'సాధారణ పొలం పరిశీలన' : 'Routine field scouting',
      summary: te
        ? `ప్రస్తుతం ఉష్ణోగ్రత ${Math.round(weather.current.temperatureC)}°C, తేమ ${Math.round(weather.current.humidityPercent)}% గా ఉన్నాయి.${cropCtxTe} సాధారణ తనిఖీ మరియు కలుపు నివారణకు అనుకూలం.`
        : `Current conditions (${Math.round(weather.current.temperatureC)}°C, ${Math.round(weather.current.humidityPercent)}% humidity) are steady for routine field scouting${cropCtxEn}.`,
      actionWindow: te ? 'నేడు' : 'Today',
    });
  }

  return { alerts, advisories };
}

async function explainWeatherWithGemini(opts: {
  weather: NormalizedWeatherPayload;
  lang: 'en' | 'te';
  cropName: string | null;
  growthStage: string | null;
  locationLabel: string;
}): Promise<WeatherAiExplanationPayload> {
  const ai = getGeminiClient();
  if (!ai) {
    return {
      available: false,
      model: null,
      overview: '',
      cropImplications: [],
      precautions: [],
      uncertaintyNote:
        opts.lang === 'te'
          ? 'AI విశ్లేషణ సేవ ప్రస్తుతం కాన్ఫిగర్ చేయబడలేదు.'
          : 'AI explanation service is not configured on this server.',
      generatedAt: null,
      error: 'GEMINI_NOT_CONFIGURED',
    };
  }

  const cacheKey = `${opts.weather.latitude.toFixed(2)},${opts.weather.longitude.toFixed(2)}|${opts.lang}|${(opts.cropName || '').toLowerCase()}|${(opts.growthStage || '').toLowerCase()}|${opts.weather.current.observedAt}`;
  const now = Date.now();
  const cached = weatherAiCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return cached.payload;
  }

  const targetLanguage = opts.lang === 'te' ? 'Telugu (తెలుగు)' : 'English';
  const verifiedFacts = {
    source: 'open-meteo',
    location: opts.locationLabel,
    observedAt: opts.weather.current.observedAt,
    timezone: opts.weather.timezone,
    current: opts.weather.current,
    next7Days: opts.weather.daily,
    next24HoursRainSummary: {
      maxProbabilityPercent: opts.weather.hourlyNext24h.reduce(
        (m, h) => Math.max(m, h.precipitationProbability ?? 0),
        0
      ),
      totalPrecipitationMm: Number(
        opts.weather.hourlyNext24h.reduce((s, h) => s + h.precipitationMm, 0).toFixed(1)
      ),
    },
    cropContext: {
      crop: opts.cropName || 'Not specified (provide general Indian farming implications)',
      growthStage: opts.growthStage || 'Not specified',
    },
  };

  try {
    const response = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction: `You are PantaMitra AI, an agricultural weather advisor for Indian farmers.
STRICT RULES:
1. Respond ONLY in ${targetLanguage}.
2. Use ONLY the verified Open-Meteo weather readings provided in the prompt. NEVER invent, guess, or estimate missing readings (if a value is null, say it is unavailable).
3. NEVER declare or diagnose that a crop disease is present based on weather alone. You may only say weather conditions warrant closer leaf inspection.
4. Do NOT prescribe specific chemical pesticide brands or dosages.
5. Reflect exact forecast periods (today, next 24h, specific dates) whenever rain, heat, or wind is mentioned.
6. Return valid JSON matching the requested schema.`,
      input: `Explain practical farming implications for this verified Open-Meteo snapshot:\n${JSON.stringify(verifiedFacts)}`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            overview: { type: 'string' },
            cropImplications: { type: 'array', items: { type: 'string' } },
            precautions: { type: 'array', items: { type: 'string' } },
            uncertaintyNote: { type: 'string' },
          },
          required: ['overview', 'cropImplications', 'precautions', 'uncertaintyNote'],
        },
      },
      generation_config: {
        thinking_level: 'low',
      },
    });

    const rawText = response.output_text?.trim() || '';
    if (!rawText) {
      throw new Error('Empty response from Gemini weather advisory.');
    }

    const parsedJson = JSON.parse(rawText);
    const validated = weatherAiOutputSchema.safeParse(parsedJson);
    if (!validated.success) {
      throw new Error('Unexpected Gemini weather JSON structure.');
    }

    const payload: WeatherAiExplanationPayload = {
      available: true,
      model: 'gemini-helium',
      overview: validated.data.overview,
      cropImplications: validated.data.cropImplications,
      precautions: validated.data.precautions,
      uncertaintyNote: validated.data.uncertaintyNote,
      generatedAt: new Date().toISOString(),
      error: null,
    };

    if (weatherAiCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = weatherAiCache.keys().next().value;
      if (oldestKey) weatherAiCache.delete(oldestKey);
    }
    weatherAiCache.set(cacheKey, {
      expiresAt: now + WEATHER_CACHE_TTL_MS,
      payload,
    });

    return payload;
  } catch (err) {
    console.error('Gemini weather explanation error:', err);
    const e = err as { status?: number; message?: string };
    const msg = (e?.message || '').toLowerCase();
    const isQuota =
      e?.status === 429 || msg.includes('429') || msg.includes('resource_exhausted') || msg.includes('quota');
    return {
      available: false,
      model: null,
      overview: '',
      cropImplications: [],
      precautions: [],
      uncertaintyNote: isQuota
        ? opts.lang === 'te'
          ? 'ఉచిత AI కోటా తాత్కాలికంగా పూర్తయింది. పై Open-Meteo వాతావరణ సలహాలు అందుబాటులో ఉన్నాయి; కొద్దిసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.'
          : 'Free-tier AI quota is temporarily reached. Verified Open-Meteo alerts and advisories above remain available; please retry later.'
        : opts.lang === 'te'
        ? 'AI వివరణ ప్రస్తుతం అందుబాటులో లేదు.'
        : 'AI explanation is temporarily unavailable. Deterministic Open-Meteo advisories remain valid.',
      generatedAt: null,
      error: isQuota ? 'GEMINI_QUOTA_EXHAUSTED' : 'GEMINI_WEATHER_FAILED',
    };
  }
}

// Existing lightweight endpoint (kept for backward compatibility)
app.get('/api/weather', weatherReadLimiter, async (req: Request, res: Response) => {
  const parsed = weatherQuerySchema.safeParse({
    lat: req.query.lat,
    lon: req.query.lon,
    refresh: req.query.refresh,
  });

  if (!parsed.success) {
    res.status(400).json({ error: 'Valid latitude and longitude coordinates are required.' });
    return;
  }

  try {
    const result = await fetchNormalizedOpenMeteoWeather(
      parsed.data.lat,
      parsed.data.lon,
      parsed.data.refresh === '1' || parsed.data.refresh === 'true'
    );
    res.json({
      ...result.payload,
      cached: result.cached,
      cacheAgeSeconds: result.cacheAgeSeconds,
      stale: result.stale,
    });
  } catch (err) {
    console.error('Open-Meteo weather fetch failed:', err);
    res.status(502).json({
      error: 'Unable to reach Open-Meteo weather service right now. Please retry shortly.',
    });
  }
});

// Module 05 — GET /api/v1/weather/current
app.get('/api/v1/weather/current', weatherReadLimiter, async (req: Request, res: Response) => {
  const parsed = weatherQuerySchema.safeParse({
    lat: req.query.lat,
    lon: req.query.lon,
    refresh: req.query.refresh,
  });
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid latitude and longitude coordinates are required.' });
    return;
  }

  try {
    const result = await fetchNormalizedOpenMeteoWeather(
      parsed.data.lat,
      parsed.data.lon,
      parsed.data.refresh === '1' || parsed.data.refresh === 'true'
    );
    void persistWeatherRecordIfAuthenticated(req, result.payload, result.stale);
    const today = result.payload.daily[0] ?? null;
    res.json({
      source: result.payload.source,
      latitude: result.payload.latitude,
      longitude: result.payload.longitude,
      timezone: result.payload.timezone,
      fetchedAt: result.payload.fetchedAt,
      cached: result.cached,
      cacheAgeSeconds: result.cacheAgeSeconds,
      stale: result.stale,
      current: result.payload.current,
      today: today
        ? {
            date: today.date,
            tempMaxC: today.tempMaxC,
            tempMinC: today.tempMinC,
            precipitationSumMm: today.precipitationSumMm,
            precipitationProbMax: today.precipitationProbMax,
          }
        : null,
    });
  } catch (err) {
    console.error('Module 05 /current failed:', err);
    res.status(502).json({
      error: 'Unable to reach Open-Meteo weather service right now. Please retry shortly.',
    });
  }
});

// Module 05 — GET /api/v1/weather/forecast
app.get('/api/v1/weather/forecast', weatherReadLimiter, async (req: Request, res: Response) => {
  const parsed = weatherQuerySchema.safeParse({
    lat: req.query.lat,
    lon: req.query.lon,
    refresh: req.query.refresh,
  });
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid latitude and longitude coordinates are required.' });
    return;
  }

  try {
    const result = await fetchNormalizedOpenMeteoWeather(
      parsed.data.lat,
      parsed.data.lon,
      parsed.data.refresh === '1' || parsed.data.refresh === 'true'
    );
    res.json({
      source: result.payload.source,
      latitude: result.payload.latitude,
      longitude: result.payload.longitude,
      timezone: result.payload.timezone,
      fetchedAt: result.payload.fetchedAt,
      cached: result.cached,
      cacheAgeSeconds: result.cacheAgeSeconds,
      stale: result.stale,
      daily: result.payload.daily,
      hourlyNext24h: result.payload.hourlyNext24h,
    });
  } catch (err) {
    console.error('Module 05 /forecast failed:', err);
    res.status(502).json({
      error: 'Unable to reach Open-Meteo weather service right now. Please retry shortly.',
    });
  }
});

// Module 05 — GET /api/v1/weather/advisory
app.get('/api/v1/weather/advisory', weatherAdvisoryLimiter, async (req: Request, res: Response) => {
  const parsed = weatherAdvisoryQuerySchema.safeParse({
    lat: req.query.lat,
    lon: req.query.lon,
    refresh: req.query.refresh,
    lang: req.query.lang,
    crop: req.query.crop,
    stage: req.query.stage,
    location: req.query.location,
    includeAi: req.query.includeAi,
  });
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid weather advisory parameters are required.' });
    return;
  }

  const { lat, lon, refresh, lang, crop, stage, location, includeAi } = parsed.data;
  const forceRefresh = refresh === '1' || refresh === 'true';
  const wantsAi = includeAi === '1' || includeAi === 'true';
  const cropName = crop && crop.trim() ? crop.trim() : null;
  const growthStage = stage && stage.trim() ? stage.trim() : null;

  try {
    const result = await fetchNormalizedOpenMeteoWeather(lat, lon, forceRefresh);
    const { alerts, advisories } = buildWeatherIntelligence(
      result.payload,
      lang,
      cropName,
      growthStage,
      result.stale
    );

    const locationLabel =
      location && location.trim()
        ? location.trim()
        : `${result.payload.latitude.toFixed(2)}°N, ${result.payload.longitude.toFixed(2)}°E`;

    let aiExplanation: WeatherAiExplanationPayload | null = null;
    if (wantsAi && !result.stale) {
      aiExplanation = await explainWeatherWithGemini({
        weather: result.payload,
        lang,
        cropName,
        growthStage,
        locationLabel,
      });
    }

    res.json({
      locationLabel,
      latitude: result.payload.latitude,
      longitude: result.payload.longitude,
      timezone: result.payload.timezone,
      cropName,
      growthStage,
      language: lang,
      source: result.payload.source,
      observedAt: result.payload.current.observedAt,
      fetchedAt: result.payload.fetchedAt,
      cached: result.cached,
      cacheAgeSeconds: result.cacheAgeSeconds,
      stale: result.stale,
      current: result.payload.current,
      daily: result.payload.daily,
      hourlyNext24h: result.payload.hourlyNext24h,
      alerts,
      advisories,
      aiExplanation,
    });
  } catch (err) {
    console.error('Module 05 /advisory failed:', err);
    res.status(502).json({
      error: 'Unable to reach Open-Meteo weather service right now. Please retry shortly.',
    });
  }
});

// Multimodal crop leaf inspection powered by Gemini Interactions API
app.post('/api/inspect-crop', diagnosisWriteLimiter, async (req: Request, res: Response) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini advisory service is not configured on this server yet.',
    });
    return;
  }

  const parsed = inspectSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Invalid inspection request. Provide a supported image (JPEG/PNG/WebP) and valid fields.',
    });
    return;
  }

  const {
    imageBase64,
    mimeType,
    language,
    cropName,
    locationLabel,
    soilType,
    growthStage,
    farmerNotes,
    weatherSummary,
  } = parsed.data;

  // Strip optional data URL prefix and validate raw bytes
  const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
  const buffer = Buffer.from(cleanBase64, 'base64');
  if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
    res.status(413).json({
      error: 'Image size must be between 1 byte and 5 MB.',
    });
    return;
  }
  if (!verifyImageMagicBytes(buffer, mimeType)) {
    res.status(400).json({
      error: 'The uploaded file content does not match its declared image format.',
    });
    return;
  }

  const targetLanguage = language === 'te' ? 'Telugu (తెలుగు)' : 'English';

  const systemInstruction = `You are PantaMitra AI, an agricultural advisory assistant supporting Indian farmers.
CRITICAL AGRICULTURAL SAFETY RULES (MUST FOLLOW WITHOUT EXCEPTION):
1. Never present a visual observation from a photograph as a confirmed diagnosis. Always frame findings as "possible" observations that require field confirmation.
2. Explicitly explain uncertainty (lighting, angle, look-alike nutrient deficiencies, insect damage, or fungal/bacterial overlap).
3. Ask practical follow-up questions that a farmer can check in the field (underside of leaves, stem base, pattern across field, irrigation/rain timing).
4. NEVER prescribe pesticide dosages, quantities, dilution amounts, spray volumes per acre/tank, or chemical mixing ratios.
5. For any chemical product discussion, strictly direct the farmer to read the registered product label and consult a qualified local Agriculture Officer or Krishi Vigyan Kendra (KVK).
6. Recommend prompt in-person inspection by a local Agriculture Officer / KVK when symptoms appear severe, widespread, or uncertain.
7. Never invent weather information. Only reference the weather details explicitly provided in the prompt, or state that live weather was not supplied.
8. If the image is blurry, dark, or does not clearly show a plant/leaf, set imageQuality to "unclear", set severityEstimate to "uncertain", and kindly ask for a clearer daylight photo.
9. Write ALL user-facing text values naturally, respectfully, and plainly in ${targetLanguage}. Keep Telugu wording simple and clear for farmers.`;

  const contextLines = [
    `Response language: ${targetLanguage}`,
    `Crop name provided: ${cropName || 'Not specified'}`,
    `Location provided: ${locationLabel || 'Not specified'}`,
    `Soil type: ${soilType || 'Not specified'}`,
    `Growth stage: ${growthStage || 'Not specified'}`,
    `Farmer observations: ${farmerNotes || 'None provided'}`,
    `Weather context (live from Open-Meteo if supplied): ${weatherSummary || 'Not supplied'}`,
  ].join('\n');

  const responseSchema = {
    type: 'object',
    properties: {
      imageQuality: { type: 'string', enum: ['clear', 'fair', 'unclear'] },
      imageQualityNote: { type: 'string' },
      diagnosisStatus: { type: 'string', enum: ['possible_observation_only'] },
      overallSummary: { type: 'string' },
      severityEstimate: { type: 'string', enum: ['low', 'moderate', 'high', 'uncertain'] },
      uncertaintyExplanation: { type: 'string' },
      possibleConditions: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            likelihood: { type: 'string', enum: ['low', 'moderate', 'possible_higher'] },
            visibleSigns: { type: 'string' },
            reasoning: { type: 'string' },
          },
          required: ['name', 'likelihood', 'visibleSigns', 'reasoning'],
        },
      },
      followUpQuestions: { type: 'array', items: { type: 'string' } },
      immediateSafeActions: { type: 'array', items: { type: 'string' } },
      culturalAndPreventiveCare: { type: 'array', items: { type: 'string' } },
      chemicalSafetyGuidance: { type: 'string' },
      whenToContactOfficer: { type: 'string' },
      recommendedSpecialist: { type: 'string' },
      weatherContextNote: { type: 'string' },
    },
    required: [
      'imageQuality',
      'imageQualityNote',
      'diagnosisStatus',
      'overallSummary',
      'severityEstimate',
      'uncertaintyExplanation',
      'possibleConditions',
      'followUpQuestions',
      'immediateSafeActions',
      'culturalAndPreventiveCare',
      'chemicalSafetyGuidance',
      'whenToContactOfficer',
      'recommendedSpecialist',
      'weatherContextNote',
    ],
  };

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: [
        {
          type: 'image',
          mime_type: mimeType,
          data: cleanBase64,
        },
        {
          type: 'text',
          text: `Inspect this crop photo carefully and return structured agricultural guidance.\n\n${contextLines}`,
        },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: responseSchema,
      },
      generation_config: {
        thinking_level: 'low',
      },
      store: false,
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'Received an empty response from the advisory service.' });
      return;
    }

    const result = JSON.parse(rawText);
    res.json({
      ...result,
      diagnosisStatus: 'possible_observation_only',
      analyzedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Gemini crop inspection error:', err);
    const mapped = getUpstreamErrorMessage(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// Seasonal crop guidance powered by Gemini Interactions API
app.post('/api/crop-guidance', recommendationsWriteLimiter, async (req: Request, res: Response) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini advisory service is not configured on this server yet.',
    });
    return;
  }

  const parsed = cropGuidanceSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide valid district, soil, season, and water inputs.' });
    return;
  }

  const { language, districtLabel, soilType, season, waterSource, farmSizeAcres, weatherSummary } =
    parsed.data;

  const targetLanguage = language === 'te' ? 'Telugu (తెలుగు)' : 'English';

  const systemInstruction = `You are PantaMitra AI, helping Indian farmers evaluate seasonal crop choices.
Follow these safety and clarity rules:
1. Recommend 4 practical crops suited to the specified Indian district, soil, season, and water source.
2. Never invent weather facts. Only reference the weather summary if explicitly provided.
3. Never prescribe chemical fertilizer dosages or pesticide quantities/mixing ratios. Refer soil nutrient plans to soil testing labs / local Agriculture Officer.
4. Keep advice grounded, respectful, and easy for farmers to act on.
5. Output ALL text values strictly in ${targetLanguage}.`;

  const responseSchema = {
    type: 'object',
    properties: {
      seasonalOverview: { type: 'string' },
      weatherNote: { type: 'string' },
      recommendedCrops: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            cropName: { type: 'string' },
            localSuitability: { type: 'string' },
            whyItFits: { type: 'string' },
            durationRange: { type: 'string' },
            waterNeed: { type: 'string', enum: ['low', 'moderate', 'high'] },
            keyWatchouts: { type: 'string' },
            soilPrepNote: { type: 'string' },
          },
          required: [
            'cropName',
            'localSuitability',
            'whyItFits',
            'durationRange',
            'waterNeed',
            'keyWatchouts',
            'soilPrepNote',
          ],
        },
      },
      soilHealthTips: { type: 'array', items: { type: 'string' } },
      nextSteps: { type: 'array', items: { type: 'string' } },
      safetyReminder: { type: 'string' },
    },
    required: [
      'seasonalOverview',
      'weatherNote',
      'recommendedCrops',
      'soilHealthTips',
      'nextSteps',
      'safetyReminder',
    ],
  };

  try {
    const prompt = [
      `Response language: ${targetLanguage}`,
      `District / Region: ${districtLabel}`,
      `Soil type: ${soilType}`,
      `Season: ${season}`,
      `Water availability: ${waterSource}`,
      `Plot size (acres): ${farmSizeAcres || 'Not specified'}`,
      `Live weather context: ${weatherSummary || 'Not supplied'}`,
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: prompt,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: responseSchema,
      },
      generation_config: {
        thinking_level: 'low',
      },
      store: false,
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'Received an empty response from the crop guidance service.' });
      return;
    }

    const result = JSON.parse(rawText);
    res.json({
      ...result,
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Gemini crop guidance error:', err);
    const mapped = getUpstreamErrorMessage(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// ============================================================================
// Module 04 — Authenticated Gemini AI Crop Disease Detection API (/api/v1/diagnosis/*)
// ============================================================================

app.post('/api/v1/diagnosis/analyze', diagnosisWriteLimiter, async (req: Request, res: Response) => {
  const auth = await requireAuthenticatedFarmer(req, res);
  if (!auth) return;

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini advisory service is not configured on this server yet.',
    });
    return;
  }

  const parsed = diagnosisAnalyzeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Invalid request. Please upload a JPG, PNG, or WEBP leaf photo and confirm the crop name.',
    });
    return;
  }

  const normalizedMime = normalizeMimeType(parsed.data.mimeType);
  if (!normalizedMime) {
    res.status(400).json({
      error: 'Unsupported image format. Only JPG, JPEG, PNG, and WEBP are accepted.',
    });
    return;
  }

  const cleanBase64 = parsed.data.imageBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
  let buffer: Buffer;
  try {
    buffer = Buffer.from(cleanBase64, 'base64');
  } catch {
    res.status(400).json({ error: 'Uploaded image data could not be decoded.' });
    return;
  }

  if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
    res.status(413).json({
      error: 'Image size must be between 1 byte and 5 MB.',
    });
    return;
  }

  if (!verifyImageMagicBytes(buffer, normalizedMime)) {
    res.status(400).json({
      error: 'Invalid image file: content bytes do not match the declared image format.',
    });
    return;
  }

  const {
    language,
    cropName,
    fieldId,
    soilType,
    growthStage,
    locationLabel,
    symptomWhen,
    symptomSigns,
    symptomNotes,
    weatherSummary,
    saveToHistory,
  } = parsed.data;

  const targetLanguage = language === 'te' ? 'Telugu (తెలుగు)' : 'English';

  const systemInstruction = `You are PantaMitra AI, an agricultural advisory assistant supporting Indian farmers.
Analyze the uploaded crop photograph carefully and respond strictly with the requested JSON object.

CRITICAL SAFETY & HONESTY RULES:
1. NEVER force a disease identification when the image is blurry, dark, distant, partially obstructed, or does not clearly show a plant/leaf. In such cases set "image_is_clear": false, set "confidence" below 0.45, set "severity": "uncertain", set "expert_review_required": true, and write a polite request for a clearer daylight photo in "likely_problem" and "next_steps".
2. Frame findings strictly as possible visual observations (e.g., "Possible leaf curl symptoms"), NEVER as a confirmed laboratory diagnosis.
3. Always provide alternative possible explanations (nutrient stress, environmental/water stress, insect feeding, look-alike conditions).
4. Set "confidence_type" to "model_estimate". Your numeric "confidence" (0.0 to 1.0) is an honest rough visual estimate, NOT a calibrated scientific probability. Be conservative when lighting or angle is imperfect.
5. Set "severity" only when clearly supported by visible tissue symptoms; otherwise set "uncertain" or null.
6. NEVER provide pesticide quantities, chemical dosages, dilution rates, spray volumes per acre/tank, or unsupported treatment prescriptions.
7. Only include safe, non-chemical field checks and preventive next steps (e.g., inspect leaf underside, check nearby plants, record recent weather/irrigation, improve drainage, remove heavily damaged debris safely if appropriate).
8. Direct any regulated chemical product selection strictly to the registered product label and a qualified local Agriculture Officer or Krishi Vigyan Kendra (KVK).
9. NEVER invent weather information. If "Live weather context" is "Not supplied", set "weather_note": null.
10. Write ALL user-facing string fields naturally and simply in ${targetLanguage}. Keep "language" equal to "${language}".`;

  const userPrompt = [
    `Response language: ${targetLanguage} (language code: "${language}")`,
    `Farmer-confirmed crop: ${cropName}`,
    `Location: ${locationLabel || 'Not specified'}`,
    `Soil type: ${soilType || 'Not specified'}`,
    `Growth stage: ${growthStage || 'Not specified'}`,
    `When symptoms were first noticed: ${symptomWhen || 'Not specified'}`,
    `Visible signs reported by farmer: ${symptomSigns && symptomSigns.length > 0 ? symptomSigns.join(', ') : 'None selected'}`,
    `Additional farmer notes: ${symptomNotes || 'None provided'}`,
    `Live weather context (Open-Meteo): ${weatherSummary || 'Not supplied'}`,
  ].join('\n');

  const jsonSchema = {
    type: 'object',
    properties: {
      crop: { type: 'string' },
      likely_problem: { type: 'string' },
      confidence: { type: 'number', minimum: 0, maximum: 1 },
      confidence_type: { type: 'string', enum: ['model_estimate'] },
      severity: {
        anyOf: [
          { type: 'string', enum: ['low', 'moderate', 'high', 'uncertain'] },
          { type: 'null' },
        ],
      },
      visible_symptoms: { type: 'array', items: { type: 'string' } },
      alternative_causes: { type: 'array', items: { type: 'string' } },
      weather_note: {
        anyOf: [{ type: 'string' }, { type: 'null' }],
      },
      next_steps: { type: 'array', items: { type: 'string' } },
      additional_questions: { type: 'array', items: { type: 'string' } },
      expert_review_required: { type: 'boolean' },
      language: { type: 'string', enum: ['en', 'te'] },
      image_is_clear: { type: 'boolean' },
    },
    required: [
      'crop',
      'likely_problem',
      'confidence',
      'confidence_type',
      'severity',
      'visible_symptoms',
      'alternative_causes',
      'weather_note',
      'next_steps',
      'additional_questions',
      'expert_review_required',
      'language',
      'image_is_clear',
    ],
  };

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: [
        {
          type: 'image',
          mime_type: normalizedMime,
          data: cleanBase64,
        },
        {
          type: 'text',
          text: `Inspect this leaf photograph and return the validated structured JSON assessment.\n\n${userPrompt}`,
        },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: jsonSchema,
      },
      generation_config: {
        thinking_level: 'low',
      },
      store: false,
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'Received an empty response from Gemini.' });
      return;
    }

    let rawJson: unknown;
    try {
      rawJson = JSON.parse(rawText);
    } catch {
      res.status(502).json({ error: 'Gemini returned an unexpected format. Please retry.' });
      return;
    }

    const validated = geminiDiagnosisOutputSchema.safeParse(rawJson);
    if (!validated.success) {
      console.error('Gemini diagnosis schema validation failed:', validated.error.flatten());
      res.status(502).json({
        error: 'The AI response did not pass validation checks. Please try again with a clearer photo.',
      });
      return;
    }

    const data = validated.data;
    const clampedConfidence = Math.max(0, Math.min(1, Number(data.confidence.toFixed(2))));
    const lowConfidence =
      clampedConfidence < LOW_CONFIDENCE_THRESHOLD || data.image_is_clear === false;

    const safeProblem = lowConfidence
      ? language === 'te'
        ? 'అస్పష్టమైన పరిశీలన — స్పష్టమైన ఫోటో అవసరం'
        : 'Uncertain observation — clearer image needed'
      : data.likely_problem;

    const safetyNote =
      language === 'te'
        ? 'ఇది AI ప్రాథమిక పరిశీలన మాత్రమే. పురుగుమందుల పరిమాణాలు లేదా రసాయన కలపడం నిష్పత్తులు అందించబడవు. ఎల్లప్పుడూ ఉత్పత్తి లేబుల్‌ను చదివి స్థానిక వ్యవసాయ అధికారి / KVK ను సంప్రదించండి.'
        : 'Preliminary AI observation only — never a confirmed diagnosis. No pesticide quantities or mixing ratios are provided. Always follow the registered product label and consult a qualified local Agriculture Officer or KVK.';

    const normalizedResult = {
      crop: data.crop || cropName,
      likely_problem: safeProblem,
      confidence: clampedConfidence,
      confidence_type: 'model_estimate' as const,
      severity: lowConfidence ? 'uncertain' as const : data.severity,
      visible_symptoms: data.visible_symptoms,
      alternative_causes: data.alternative_causes,
      weather_note: weatherSummary ? data.weather_note : null,
      next_steps: data.next_steps,
      additional_questions:
        lowConfidence && data.additional_questions.length === 0
          ? language === 'te'
            ? [
                'ఈ లక్షణాలను మీరు ఎప్పుడు మొదట గమనించారు?',
                'పగటి వెలుతురులో ప్రభావిత ఆకు యొక్క స్పష్టమైన ఫోటోను మళ్లీ తీయగలరా?',
                'ఆకు అడుగు భాగాన పురుగులు లేదా మచ్చలు కనిపిస్తున్నాయా?',
              ]
            : [
                'When did you first notice these symptoms?',
                'Can you upload another clear photo taken in natural daylight?',
                'Are there visible insects, spots, or webbing underneath the leaf?',
              ]
          : data.additional_questions,
      expert_review_required: lowConfidence ? true : data.expert_review_required,
      language,
      low_confidence: lowConfidence,
      confidence_threshold: LOW_CONFIDENCE_THRESHOLD,
      safety_note: safetyNote,
      analyzed_at: new Date().toISOString(),
    };

    let savedRecord: Record<string, unknown> | null = null;
    if (saveToHistory) {
      const saved = await persistDiagnosisToSupabase({
        supabase: auth.supabase,
        userId: auth.user.id,
        imageBuffer: buffer,
        mimeType: normalizedMime,
        fieldId: fieldId ?? null,
        cropName,
        language,
        result: normalizedResult,
      });
      if (saved.record) {
        savedRecord = saved.record;
      }
    }

    res.json({
      result: normalizedResult,
      saved: Boolean(savedRecord),
      record: savedRecord,
    });
  } catch (err) {
    console.error('Module 04 Gemini diagnosis error:', err);
    const mapped = getUpstreamErrorMessage(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/v1/diagnosis/save', diagnosisWriteLimiter, async (req: Request, res: Response) => {
  const auth = await requireAuthenticatedFarmer(req, res);
  if (!auth) return;

  const parsed = diagnosisSaveSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid diagnosis record payload.' });
    return;
  }

  const normalizedMime = normalizeMimeType(parsed.data.mimeType);
  if (!normalizedMime) {
    res.status(400).json({ error: 'Unsupported image format.' });
    return;
  }

  const cleanBase64 = parsed.data.imageBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
  const buffer = Buffer.from(cleanBase64, 'base64');
  if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
    res.status(413).json({ error: 'Image size must be between 1 byte and 5 MB.' });
    return;
  }
  if (!verifyImageMagicBytes(buffer, normalizedMime)) {
    res.status(400).json({ error: 'Uploaded file content does not match its declared format.' });
    return;
  }

  // Enforce low-confidence server invariant on save as well
  const safeConfidence = Math.max(0, Math.min(1, Number(parsed.data.result.confidence.toFixed(2))));
  const safeResult = {
    ...parsed.data.result,
    confidence: safeConfidence,
    confidence_type: 'model_estimate' as const,
    low_confidence:
      parsed.data.result.low_confidence || safeConfidence < LOW_CONFIDENCE_THRESHOLD,
    confidence_threshold: LOW_CONFIDENCE_THRESHOLD,
  };

  const saved = await persistDiagnosisToSupabase({
    supabase: auth.supabase,
    userId: auth.user.id,
    imageBuffer: buffer,
    mimeType: normalizedMime,
    fieldId: parsed.data.fieldId ?? null,
    cropName: parsed.data.cropName,
    language: parsed.data.language,
    result: safeResult,
  });

  if (saved.errorStatus) {
    res.status(saved.errorStatus).json({
      code: saved.errorCode,
      error: saved.errorMessage,
    });
    return;
  }

  res.status(201).json({ record: saved.record });
});

app.get('/api/v1/diagnosis/history', diagnosisReadLimiter, async (req: Request, res: Response) => {
  const auth = await requireAuthenticatedFarmer(req, res);
  if (!auth) return;

  let histRes = await auth.supabase
    .from(DB_TABLES.diagnoses)
    .select('id, farmer_id, field_id, crop_name, image_path, result_json, confidence, language, created_at')
    .eq('farmer_id', auth.user.id)
    .order('created_at', { ascending: false })
    .limit(50);

  if (isTableMissingError(histRes.error)) {
    histRes = await auth.supabase
      .from(LEGACY_TABLES.cropDiagnoses)
      .select('id, farmer_id, field_id, crop_name, image_path, result_json, confidence, language, created_at')
      .eq('farmer_id', auth.user.id)
      .order('created_at', { ascending: false })
      .limit(50);
  }

  const { data, error } = histRes;

  if (error) {
    if (isTableMissingError(error)) {
      res.status(503).json({
        code: 'SCHEMA_MISSING',
        error: 'The diagnoses table has not been created in Supabase yet. Run supabase/migrations/ (or supabase/schema.sql).',
        records: [],
      });
      return;
    }
    res.status(500).json({ error: 'Unable to load diagnosis history.' });
    return;
  }

  const rows = (data ?? []) as Array<{
    id: string;
    farmer_id: string;
    field_id: string | null;
    crop_name: string;
    image_path: string | null;
    result_json: Record<string, unknown>;
    confidence: number;
    language: 'en' | 'te';
    created_at: string;
  }>;

  const withSignedUrls = await Promise.all(
    rows.map(async (row) => {
      const signed_image_url = row.image_path
        ? await createPrivateCropSignedUrl(auth.supabase, row.image_path)
        : null;
      return { ...row, signed_image_url };
    })
  );

  res.json({ records: withSignedUrls });
});

app.get('/api/v1/diagnosis/:diagnosisId', diagnosisReadLimiter, async (req: Request, res: Response) => {
  const auth = await requireAuthenticatedFarmer(req, res);
  if (!auth) return;

  const diagnosisId = String(req.params.diagnosisId || '').trim();
  if (!UUID_REGEX.test(diagnosisId)) {
    res.status(400).json({ error: 'Invalid diagnosis ID format.' });
    return;
  }

  let detailRes = await auth.supabase
    .from(DB_TABLES.diagnoses)
    .select('id, farmer_id, field_id, crop_name, image_path, result_json, confidence, language, created_at')
    .eq('id', diagnosisId)
    .eq('farmer_id', auth.user.id)
    .maybeSingle();

  if (isTableMissingError(detailRes.error)) {
    detailRes = await auth.supabase
      .from(LEGACY_TABLES.cropDiagnoses)
      .select('id, farmer_id, field_id, crop_name, image_path, result_json, confidence, language, created_at')
      .eq('id', diagnosisId)
      .eq('farmer_id', auth.user.id)
      .maybeSingle();
  }

  const { data, error } = detailRes;

  if (error) {
    if (isTableMissingError(error)) {
      res.status(503).json({
        code: 'SCHEMA_MISSING',
        error: 'The diagnoses table has not been created in Supabase yet. Run supabase/migrations/ (or supabase/schema.sql).',
      });
      return;
    }
    res.status(500).json({ error: 'Unable to fetch diagnosis record.' });
    return;
  }

  if (!data) {
    res.status(404).json({ error: 'Diagnosis record not found.' });
    return;
  }

  const imagePath = (data as { image_path?: string | null }).image_path;
  const signed_image_url = imagePath
    ? await createPrivateCropSignedUrl(auth.supabase, imagePath)
    : null;

  res.json({ record: { ...(data as Record<string, unknown>), signed_image_url } });
});

// =========================================================================
// MODULE 06 — SMART CROP RECOMMENDATION ENGINE
// =========================================================================
const soilNutrientSchema = (min: number, max: number) =>
  z
    .object({
      value: z.number().finite().min(min).max(max).nullable(),
      source: z.enum(['measured', 'estimated', 'not_provided']),
    })
    .refine((n) => (n.value === null ? true : n.source !== 'not_provided'), {
      message: 'Please specify whether each entered soil measurement is lab measured or estimated.',
    });

const recommendationWeatherSnapshotSchema = z
  .object({
    source: z.literal('open-meteo'),
    observedAt: z.string().trim().max(64),
    temperatureC: z.number().finite(),
    humidityPercent: z.number().finite(),
    precipitationMm: z.number().finite(),
    rainProbToday: z.number().finite().nullable(),
  })
  .nullable()
  .optional();

const recommendationGenerateSchema = z.object({
  language: z.enum(['en', 'te']),
  village: z.string().trim().max(120).optional().default(''),
  district: z.string().trim().min(1).max(160),
  state: z.string().trim().max(120).optional().default(''),
  season: z.enum(['kharif', 'rabi', 'zaid']),
  rainfallPattern: z.enum(['low', 'moderate', 'high', 'erratic']),
  irrigation: z.enum(['rainfed', 'canal_borewell', 'drip_limited']),
  farmArea: z.number().finite().positive().max(100000).nullable().optional().default(null),
  areaUnit: z.enum(['acres', 'hectares']).optional().default('acres'),
  farmerPreferences: z.string().trim().max(500).optional().default(''),
  soil: z.object({
    soilType: z.string().trim().min(1).max(120),
    soilTypeSource: z.enum(['lab_tested', 'farmer_estimate']),
    ph: soilNutrientSchema(0, 14),
    nitrogenKgHa: soilNutrientSchema(0, 2000),
    phosphorusKgHa: soilNutrientSchema(0, 2000),
    potassiumKgHa: soilNutrientSchema(0, 2000),
  }),
  weatherSummary: z.string().trim().max(800).nullable().optional(),
  weatherSnapshot: recommendationWeatherSnapshotSchema,
});

const recommendationResultSchema = z.object({
  overview: z.string().trim().min(1).max(2000),
  climateAndWeatherNote: z.string().trim().max(1200),
  soilDataNote: z.string().trim().max(1200),
  dataProvenance: z.object({
    soilType: z.enum(['lab_tested', 'farmer_estimate']),
    ph: z.enum(['measured', 'estimated', 'not_provided']),
    nitrogen: z.enum(['measured', 'estimated', 'not_provided']),
    phosphorus: z.enum(['measured', 'estimated', 'not_provided']),
    potassium: z.enum(['measured', 'estimated', 'not_provided']),
    missingMeasurements: z.array(z.string().max(120)).max(12),
  }),
  recommendations: z
    .array(
      z.object({
        cropName: z.string().trim().min(1).max(120),
        suitability: z.enum(['strong_fit', 'moderate_fit', 'conditional_fit']),
        suitabilityLabel: z.string().trim().max(120),
        whyItSuits: z.string().trim().max(800),
        soilConsiderations: z.string().trim().max(800),
        waterConsiderations: z.string().trim().max(800),
        waterNeedLevel: z.enum(['low', 'moderate', 'high']),
        season: z.string().trim().max(120),
        growthDuration: z.string().trim().max(120),
        importantRisks: z.array(z.string().max(300)).max(6),
        additionalInfoRequired: z.array(z.string().max(300)).max(6),
        cultivationConstraints: z.string().trim().max(600),
      })
    )
    .min(1)
    .max(6),
  missingInfoSummary: z.array(z.string().max(300)).max(10),
  safetyDisclaimer: z.string().trim().max(1000),
  model: z.string().trim().max(80),
  generatedAt: z.string().trim().max(80),
  inputsSnapshot: z.object({
    village: z.string().max(120),
    district: z.string().max(160),
    season: z.enum(['kharif', 'rabi', 'zaid']),
    rainfallPattern: z.enum(['low', 'moderate', 'high', 'erratic']),
    irrigation: z.enum(['rainfed', 'canal_borewell', 'drip_limited']),
    farmArea: z.number().finite().positive().nullable(),
    areaUnit: z.enum(['acres', 'hectares']),
    soilType: z.string().max(120),
    soilTypeSource: z.enum(['lab_tested', 'farmer_estimate']),
    ph: soilNutrientSchema(0, 14),
    nitrogenKgHa: soilNutrientSchema(0, 2000),
    phosphorusKgHa: soilNutrientSchema(0, 2000),
    potassiumKgHa: soilNutrientSchema(0, 2000),
    farmerPreferences: z.string().max(500),
  }),
});

const recommendationSaveSchema = z.object({
  districtLabel: z.string().trim().min(1).max(200),
  soilType: z.string().trim().min(1).max(120),
  season: z.enum(['kharif', 'rabi', 'zaid']),
  waterSource: z.enum(['rainfed', 'canal_borewell', 'drip_limited']),
  language: z.enum(['en', 'te']),
  weatherSnapshot: recommendationWeatherSnapshotSchema,
  result: recommendationResultSchema,
});

function formatSoilMetricForPrompt(
  label: string,
  metric: { value: number | null; source: 'measured' | 'estimated' | 'not_provided' },
  unit: string
): string {
  if (metric.value === null) return `${label}: NOT PROVIDED (do not invent or assume a number)`;
  const tag = metric.source === 'measured' ? 'LAB MEASURED' : 'FARMER ESTIMATE';
  return `${label}: ${metric.value}${unit ? ` ${unit}` : ''} [${tag}]`;
}

app.post('/api/v1/recommendations/generate', recommendationsWriteLimiter, async (req: Request, res: Response) => {
  const auth = await requireAuthenticatedFarmer(req, res);
  if (!auth) return;

  const parsed = recommendationGenerateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Please check your soil, location, and season inputs and try again.',
      details: parsed.error.issues.map((i) => i.message),
    });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({ error: 'Gemini AI service is not configured on the server.' });
    return;
  }

  const input = parsed.data;
  const normalizeMetric = (m: { value: number | null; source: 'measured' | 'estimated' | 'not_provided' }) => ({
    value: m.value,
    source: m.value === null ? ('not_provided' as const) : m.source,
  });

  const phNorm = normalizeMetric(input.soil.ph);
  const nNorm = normalizeMetric(input.soil.nitrogenKgHa);
  const pNorm = normalizeMetric(input.soil.phosphorusKgHa);
  const kNorm = normalizeMetric(input.soil.potassiumKgHa);

  const missingMeasurements: string[] = [];
  if (phNorm.value === null) missingMeasurements.push(input.language === 'te' ? 'నేల pH' : 'Soil pH');
  if (nNorm.value === null) missingMeasurements.push(input.language === 'te' ? 'నత్రజని (N)' : 'Nitrogen (N)');
  if (pNorm.value === null) missingMeasurements.push(input.language === 'te' ? 'భాస్వరం (P)' : 'Phosphorus (P)');
  if (kNorm.value === null) missingMeasurements.push(input.language === 'te' ? 'పొటాషియం (K)' : 'Potassium (K)');

  const responseSchema = {
    type: 'object',
    properties: {
      overview: { type: 'string' },
      climateAndWeatherNote: { type: 'string' },
      soilDataNote: { type: 'string' },
      recommendations: {
        type: 'array',
        minItems: 3,
        maxItems: 5,
        items: {
          type: 'object',
          properties: {
            cropName: { type: 'string' },
            suitability: { type: 'string', enum: ['strong_fit', 'moderate_fit', 'conditional_fit'] },
            suitabilityLabel: { type: 'string' },
            whyItSuits: { type: 'string' },
            soilConsiderations: { type: 'string' },
            waterConsiderations: { type: 'string' },
            waterNeedLevel: { type: 'string', enum: ['low', 'moderate', 'high'] },
            season: { type: 'string' },
            growthDuration: { type: 'string' },
            importantRisks: { type: 'array', items: { type: 'string' } },
            additionalInfoRequired: { type: 'array', items: { type: 'string' } },
            cultivationConstraints: { type: 'string' },
          },
          required: [
            'cropName',
            'suitability',
            'suitabilityLabel',
            'whyItSuits',
            'soilConsiderations',
            'waterConsiderations',
            'waterNeedLevel',
            'season',
            'growthDuration',
            'importantRisks',
            'additionalInfoRequired',
            'cultivationConstraints',
          ],
        },
      },
      missingInfoSummary: { type: 'array', items: { type: 'string' } },
      safetyDisclaimer: { type: 'string' },
    },
    required: [
      'overview',
      'climateAndWeatherNote',
      'soilDataNote',
      'recommendations',
      'missingInfoSummary',
      'safetyDisclaimer',
    ],
  };

  const locationCombined = [input.village, input.district, input.state].filter(Boolean).join(', ');
  const soilSourceText =
    input.soil.soilTypeSource === 'lab_tested' ? 'LAB TESTED' : 'FARMER ESTIMATE';

  const systemInstruction = [
    'You are PantaMitra AI, a cautious, practical Indian agricultural planning assistant.',
    'Generate 3 to 5 realistic, regionally appropriate crop options grounded strictly in the provided farm context.',
    'STRICT RULES:',
    '1. NEVER invent, guess, or assume missing soil measurements (pH, N, P, K). Explicitly acknowledge every NOT PROVIDED measurement.',
    '2. Clearly distinguish LAB MEASURED / LAB TESTED data from FARMER ESTIMATE values when explaining suitability.',
    '3. NEVER promise or predict specific yields, revenues, market prices, or profits.',
    '4. NEVER prescribe unsupported fertilizer dosages, NPK application quantities, or pesticide mixing ratios.',
    '5. Consider soil suitability, local climate, seasonal fit, water requirements, growth duration, and local cultivation constraints.',
    '6. Frame all recommendations as preliminary planning options to verify with a local Agriculture Officer, KVK, or soil-testing lab.',
    `7. Write ALL natural-language text strictly in ${input.language === 'te' ? 'clear, natural Telugu (తెలుగు)' : 'plain, farmer-friendly English'}.`,
  ].join('\n');

  const prompt = [
    `Location: ${locationCombined}`,
    `Season: ${input.season}`,
    `Typical rainfall pattern: ${input.rainfallPattern}`,
    `Irrigation availability: ${input.irrigation}`,
    `Farm area: ${input.farmArea !== null ? `${input.farmArea} ${input.areaUnit}` : 'NOT PROVIDED'}`,
    `Soil type: ${input.soil.soilType} [${soilSourceText}]`,
    formatSoilMetricForPrompt('Soil pH', phNorm, ''),
    formatSoilMetricForPrompt('Nitrogen (N)', nNorm, 'kg/ha'),
    formatSoilMetricForPrompt('Phosphorus (P)', pNorm, 'kg/ha'),
    formatSoilMetricForPrompt('Potassium (K)', kNorm, 'kg/ha'),
    `Farmer preferences: ${input.farmerPreferences || 'None specified'}`,
    `Verified live weather snapshot: ${input.weatherSummary || 'Not attached — rely strictly on season and rainfall pattern inputs.'}`,
  ].join('\n');

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: systemInstruction,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: responseSchema,
      },
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const rawText = interaction.output_text || '';
    if (!rawText) {
      res.status(502).json({ error: 'Gemini returned an empty crop recommendation response.' });
      return;
    }

    const parsedAi = JSON.parse(rawText) as {
      overview: string;
      climateAndWeatherNote: string;
      soilDataNote: string;
      recommendations: Array<{
        cropName: string;
        suitability: 'strong_fit' | 'moderate_fit' | 'conditional_fit';
        suitabilityLabel: string;
        whyItSuits: string;
        soilConsiderations: string;
        waterConsiderations: string;
        waterNeedLevel: 'low' | 'moderate' | 'high';
        season: string;
        growthDuration: string;
        importantRisks: string[];
        additionalInfoRequired: string[];
        cultivationConstraints: string;
      }>;
      missingInfoSummary: string[];
      safetyDisclaimer: string;
    };

    const payload = {
      ...parsedAi,
      dataProvenance: {
        soilType: input.soil.soilTypeSource,
        ph: phNorm.source,
        nitrogen: nNorm.source,
        phosphorus: pNorm.source,
        potassium: kNorm.source,
        missingMeasurements,
      },
      model: 'gemini-helium',
      generatedAt: new Date().toISOString(),
      inputsSnapshot: {
        village: input.village,
        district: input.district,
        season: input.season,
        rainfallPattern: input.rainfallPattern,
        irrigation: input.irrigation,
        farmArea: input.farmArea,
        areaUnit: input.areaUnit,
        soilType: input.soil.soilType,
        soilTypeSource: input.soil.soilTypeSource,
        ph: phNorm,
        nitrogenKgHa: nNorm,
        phosphorusKgHa: pNorm,
        potassiumKgHa: kNorm,
        farmerPreferences: input.farmerPreferences,
      },
    };

    res.json(payload);
  } catch (err) {
    console.error('Module 06 Gemini recommendation error:', err);
    const e = err as { status?: number; message?: string };
    const msg = (e?.message || '').toLowerCase();
    const isQuota =
      e?.status === 429 || msg.includes('429') || msg.includes('resource_exhausted') || msg.includes('quota');
    if (isQuota) {
      res.status(429).json({
        code: 'GEMINI_QUOTA_EXHAUSTED',
        error:
          input.language === 'te'
            ? 'ఉచిత AI కోటా తాత్కాలికంగా పూర్తయింది. దయచేసి కొద్దిసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.'
            : 'Free-tier AI quota is temporarily reached. Please wait a short while and try again.',
      });
      return;
    }
    const mapped = getUpstreamErrorMessage(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/v1/recommendations/save', recommendationsWriteLimiter, async (req: Request, res: Response) => {
  const auth = await requireAuthenticatedFarmer(req, res);
  if (!auth) return;

  const parsed = recommendationSaveSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid recommendation record payload.' });
    return;
  }

  let saveRecRes = await auth.supabase
    .from(DB_TABLES.cropRecommendations)
    .insert({
      farmer_id: auth.user.id,
      district_label: parsed.data.districtLabel,
      soil_type: parsed.data.soilType,
      season: parsed.data.season,
      water_source: parsed.data.waterSource,
      language: parsed.data.language,
      weather_snapshot: parsed.data.weatherSnapshot ?? null,
      advisory_result: parsed.data.result,
    })
    .select('id, district_label, soil_type, season, water_source, language, weather_snapshot, advisory_result, created_at')
    .single();

  if (isTableMissingError(saveRecRes.error)) {
    saveRecRes = await auth.supabase
      .from(LEGACY_TABLES.cropAdvisories)
      .insert({
        farmer_id: auth.user.id,
        district_label: parsed.data.districtLabel,
        soil_type: parsed.data.soilType,
        season: parsed.data.season,
        water_source: parsed.data.waterSource,
        language: parsed.data.language,
        weather_snapshot: parsed.data.weatherSnapshot ?? null,
        advisory_result: parsed.data.result,
      })
      .select('id, district_label, soil_type, season, water_source, language, weather_snapshot, advisory_result, created_at')
      .single();
  }

  const { data, error } = saveRecRes;

  if (error) {
    if (isTableMissingError(error)) {
      res.status(503).json({
        code: 'SCHEMA_MISSING',
        error: 'The crop_recommendations table has not been created in Supabase yet. Run supabase/migrations/ (or supabase/schema.sql).',
      });
      return;
    }
    console.error('Module 06 save recommendation error:', error);
    res.status(500).json({ error: 'Unable to save crop recommendation to Supabase.' });
    return;
  }

  res.status(201).json({ record: data });
});

app.get('/api/v1/recommendations/history', recommendationsReadLimiter, async (req: Request, res: Response) => {
  const auth = await requireAuthenticatedFarmer(req, res);
  if (!auth) return;

  let recHistRes = await auth.supabase
    .from(DB_TABLES.cropRecommendations)
    .select('id, district_label, soil_type, season, water_source, language, weather_snapshot, advisory_result, created_at')
    .eq('farmer_id', auth.user.id)
    .order('created_at', { ascending: false })
    .limit(50);

  if (isTableMissingError(recHistRes.error)) {
    recHistRes = await auth.supabase
      .from(LEGACY_TABLES.cropAdvisories)
      .select('id, district_label, soil_type, season, water_source, language, weather_snapshot, advisory_result, created_at')
      .eq('farmer_id', auth.user.id)
      .order('created_at', { ascending: false })
      .limit(50);
  }

  const { data, error } = recHistRes;

  if (error) {
    if (isTableMissingError(error)) {
      res.status(503).json({
        code: 'SCHEMA_MISSING',
        error: 'The crop_recommendations table has not been created in Supabase yet. Run supabase/migrations/ (or supabase/schema.sql).',
        records: [],
      });
      return;
    }
    res.status(500).json({ error: 'Unable to load recommendation history.' });
    return;
  }

  res.json({ records: data ?? [] });
});

// =========================================================================
// MODULE 07 — PANTAMITRA AI AGRICULTURAL ASSISTANT (CONVERSATIONAL + TOOLS)
// =========================================================================
const ASSISTANT_TOOL_NAMES = [
  'get_farmer_profile',
  'get_field_details',
  'get_weather_forecast',
  'get_diagnosis_history',
  'generate_crop_recommendation',
] as const;

type AssistantToolName = (typeof ASSISTANT_TOOL_NAMES)[number];

const ASSISTANT_TOOLS = [
  {
    type: 'function' as const,
    name: 'get_farmer_profile',
    description:
      'Retrieve the authenticated farmer profile (name, village, district, state, preferred language, farming experience).',
    parameters: {
      type: 'object',
      properties: {},
    },
  },
  {
    type: 'function' as const,
    name: 'get_field_details',
    description:
      'Retrieve the authenticated farmer registered farms, fields, soil types, irrigation types, saved coordinates, and active crops with sowing dates and growth stages.',
    parameters: {
      type: 'object',
      properties: {},
    },
  },
  {
    type: 'function' as const,
    name: 'get_weather_forecast',
    description:
      'Fetch live verified Open-Meteo current weather and 7-day forecast for the farmer farm coordinates (uses saved farm coordinates automatically if lat/lon are omitted).',
    parameters: {
      type: 'object',
      properties: {
        lat: { type: 'number', description: 'Optional latitude (-90 to 90).' },
        lon: { type: 'number', description: 'Optional longitude (-180 to 180).' },
      },
    },
  },
  {
    type: 'function' as const,
    name: 'get_diagnosis_history',
    description:
      'Retrieve the authenticated farmer recent saved leaf inspection and diagnosis reports.',
    parameters: {
      type: 'object',
      properties: {
        limit: {
          type: 'integer',
          description: 'Number of most recent reports to fetch (1 to 10, default 5).',
        },
      },
    },
  },
  {
    type: 'function' as const,
    name: 'generate_crop_recommendation',
    description:
      'Gather grounded crop suitability planning notes and any saved recommendations for the farmer soil type, season, and irrigation source. Never invents soil NPK/pH or promises yields.',
    parameters: {
      type: 'object',
      properties: {
        soilType: { type: 'string', description: 'Soil type, e.g., Black cotton soil, Red sandy loam.' },
        season: { type: 'string', enum: ['kharif', 'rabi', 'zaid'], description: 'Cropping season.' },
        irrigation: {
          type: 'string',
          enum: ['rainfed', 'canal_borewell', 'drip_limited'],
          description: 'Irrigation availability.',
        },
        rainfallPattern: {
          type: 'string',
          enum: ['low', 'moderate', 'high', 'erratic'],
          description: 'Optional rainfall pattern.',
        },
      },
    },
  },
];

const assistantChatSchema = z.object({
  conversationId: z.string().trim().regex(UUID_REGEX).nullable().optional(),
  message: z.string().trim().min(1).max(2000),
  language: z.enum(['en', 'te']).default('en'),
  imageBase64: z.string().min(64).max(7_500_000).nullable().optional(),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']).nullable().optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().trim().min(1).max(2000),
      })
    )
    .max(14)
    .optional(),
});

async function executeAssistantTool(
  toolName: string,
  rawArgs: Record<string, unknown> | undefined,
  auth: { supabase: SupabaseClient; user: { id: string } }
): Promise<{ ok: boolean; tool: AssistantToolName | null; data: unknown }> {
  const args = rawArgs && typeof rawArgs === 'object' ? rawArgs : {};

  if (toolName === 'get_farmer_profile') {
    const { data, error } = await auth.supabase
      .from('farmer_profiles')
      .select('full_name, village, district, state, preferred_language, farming_experience_years')
      .eq('id', auth.user.id)
      .maybeSingle();
    if (error) return { ok: false, tool: 'get_farmer_profile', data: { error: 'Profile unavailable.' } };
    return { ok: true, tool: 'get_farmer_profile', data: data ?? { available: false } };
  }

  if (toolName === 'get_field_details') {
    const [farmsRes, fieldsRes, cropsRes] = await Promise.all([
      auth.supabase
        .from('farms')
        .select('id, name, village, district, state, latitude, longitude, total_area, area_unit, soil_type, irrigation_type')
        .eq('farmer_id', auth.user.id)
        .limit(20),
      auth.supabase
        .from('fields')
        .select('id, farm_id, name, area, area_unit, soil_type, irrigation_type')
        .eq('farmer_id', auth.user.id)
        .limit(30),
      auth.supabase
        .from('field_crops')
        .select('id, field_id, crop_name, variety, sowing_date, cultivation_area, area_unit, growth_stage')
        .eq('farmer_id', auth.user.id)
        .order('sowing_date', { ascending: false })
        .limit(30),
    ]);
    return {
      ok: true,
      tool: 'get_field_details',
      data: {
        farms: farmsRes.error ? [] : farmsRes.data ?? [],
        fields: fieldsRes.error ? [] : fieldsRes.data ?? [],
        crops: cropsRes.error ? [] : cropsRes.data ?? [],
      },
    };
  }

  if (toolName === 'get_weather_forecast') {
    const coordSchema = z.object({
      lat: z.number().finite().min(-90).max(90).optional(),
      lon: z.number().finite().min(-180).max(180).optional(),
    });
    const parsedArgs = coordSchema.safeParse(args);
    let lat = parsedArgs.success ? parsedArgs.data.lat : undefined;
    let lon = parsedArgs.success ? parsedArgs.data.lon : undefined;

    if (lat === undefined || lon === undefined) {
      const farmRes = await auth.supabase
        .from('farms')
        .select('latitude, longitude, village, district')
        .eq('farmer_id', auth.user.id)
        .not('latitude', 'is', null)
        .not('longitude', 'is', null)
        .limit(1)
        .maybeSingle();
      if (farmRes.data && typeof farmRes.data.latitude === 'number' && typeof farmRes.data.longitude === 'number') {
        lat = farmRes.data.latitude;
        lon = farmRes.data.longitude;
      }
    }

    if (lat === undefined || lon === undefined) {
      return {
        ok: true,
        tool: 'get_weather_forecast',
        data: {
          available: false,
          reason: 'No coordinates provided or saved on the farmer profile. Ask the farmer for their district/village or GPS location.',
        },
      };
    }

    try {
      const wx = await fetchNormalizedOpenMeteoWeather(lat, lon, false);
      return {
        ok: true,
        tool: 'get_weather_forecast',
        data: {
          source: wx.payload.source,
          latitude: wx.payload.latitude,
          longitude: wx.payload.longitude,
          observedAt: wx.payload.current.observedAt,
          stale: wx.stale,
          current: wx.payload.current,
          next5Days: wx.payload.daily.slice(0, 5),
        },
      };
    } catch {
      return {
        ok: false,
        tool: 'get_weather_forecast',
        data: { available: false, reason: 'Live Open-Meteo weather is temporarily unreachable.' },
      };
    }
  }

  if (toolName === 'get_diagnosis_history') {
    const limitRaw = typeof args.limit === 'number' ? Math.round(args.limit) : 5;
    const limit = Math.max(1, Math.min(10, limitRaw));
    let diagToolRes = await auth.supabase
      .from(DB_TABLES.diagnoses)
      .select('id, crop_name, confidence, language, result_json, created_at')
      .eq('farmer_id', auth.user.id)
      .order('created_at', { ascending: false })
      .limit(limit);
    if (isTableMissingError(diagToolRes.error)) {
      diagToolRes = await auth.supabase
        .from(LEGACY_TABLES.cropDiagnoses)
        .select('id, crop_name, confidence, language, result_json, created_at')
        .eq('farmer_id', auth.user.id)
        .order('created_at', { ascending: false })
        .limit(limit);
    }
    const { data, error } = diagToolRes;
    if (error) {
      return { ok: false, tool: 'get_diagnosis_history', data: { available: false, records: [] } };
    }
    const summarized = (data ?? []).map((row) => {
      const rj = (row.result_json || {}) as Record<string, unknown>;
      return {
        id: row.id,
        cropName: row.crop_name,
        date: row.created_at,
        confidenceEstimate: row.confidence,
        lowConfidence: Boolean(rj.low_confidence),
        severity: rj.severity ?? 'uncertain',
        likelyProblem: rj.low_confidence ? 'Uncertain observation' : rj.likely_problem ?? null,
        visibleSymptoms: Array.isArray(rj.visible_symptoms) ? rj.visible_symptoms.slice(0, 4) : [],
      };
    });
    return { ok: true, tool: 'get_diagnosis_history', data: { records: summarized } };
  }

  if (toolName === 'generate_crop_recommendation') {
    const recArgsSchema = z.object({
      soilType: z.string().trim().max(120).optional(),
      season: z.enum(['kharif', 'rabi', 'zaid']).optional(),
      irrigation: z.enum(['rainfed', 'canal_borewell', 'drip_limited']).optional(),
      rainfallPattern: z.enum(['low', 'moderate', 'high', 'erratic']).optional(),
    });
    const parsedRec = recArgsSchema.safeParse(args);
    const params = parsedRec.success ? parsedRec.data : {};

    const [farmRes, savedAdvRes] = await Promise.all([
      auth.supabase
        .from(DB_TABLES.farms)
        .select('village, district, soil_type, irrigation_type, total_area, area_unit')
        .eq('farmer_id', auth.user.id)
        .limit(1)
        .maybeSingle(),
      (async () => {
        const primary = await auth.supabase
          .from(DB_TABLES.cropRecommendations)
          .select('district_label, soil_type, season, water_source, created_at, advisory_result')
          .eq('farmer_id', auth.user.id)
          .order('created_at', { ascending: false })
          .limit(3);
        if (!isTableMissingError(primary.error)) return primary;
        return auth.supabase
          .from(LEGACY_TABLES.cropAdvisories)
          .select('district_label, soil_type, season, water_source, created_at, advisory_result')
          .eq('farmer_id', auth.user.id)
          .order('created_at', { ascending: false })
          .limit(3);
      })(),
    ]);

    const farmSoil = params.soilType || farmRes.data?.soil_type || 'Not provided';
    const farmIrr = params.irrigation || farmRes.data?.irrigation_type || 'Not provided';
    const recentSaved = (savedAdvRes.data ?? []).map((r) => {
      const ar = (r.advisory_result || {}) as Record<string, unknown>;
      const list = Array.isArray(ar.recommendations)
        ? ar.recommendations.map((c: Record<string, unknown>) => c.cropName).filter(Boolean)
        : Array.isArray(ar.recommendedCrops)
        ? ar.recommendedCrops.map((c: Record<string, unknown>) => c.cropName).filter(Boolean)
        : [];
      return {
        district: r.district_label,
        soilType: r.soil_type,
        season: r.season,
        waterSource: r.water_source,
        cropsMentioned: list,
        date: r.created_at,
      };
    });

    return {
      ok: true,
      tool: 'generate_crop_recommendation',
      data: {
        soilType: farmSoil,
        soilMeasurementsProvided: { pH: 'NOT PROVIDED', N: 'NOT PROVIDED', P: 'NOT PROVIDED', K: 'NOT PROVIDED' },
        season: params.season || 'Not specified — ask the farmer which season they are planning for.',
        irrigation: farmIrr,
        rainfallPattern: params.rainfallPattern || 'Not specified',
        recentSavedAdvisories: recentSaved,
        guidanceNote:
          'Give preliminary, realistic regional options without promising yields/profits or prescribing fertilizer dosages. Direct the farmer to the Smart Crop Recommendation tab for full soil-provenance comparisons.',
      },
    };
  }

  return { ok: false, tool: null, data: { error: `Unknown tool: ${toolName}` } };
}

app.post('/api/v1/assistant/chat', assistantChatLimiter, async (req: Request, res: Response) => {
  const auth = await requireAuthenticatedFarmer(req, res);
  if (!auth) return;

  const parsed = assistantChatSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid message (up to 2000 characters).' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({ error: 'Gemini AI service is not configured on the server.' });
    return;
  }

  const { message, language, conversationId: requestedConvId, imageBase64, mimeType } = parsed.data;

  // Validate optional image attachment
  let imageBuffer: Buffer | null = null;
  let normalizedMime: 'image/jpeg' | 'image/png' | 'image/webp' | null = null;
  let cleanImageBase64: string | null = null;
  if (imageBase64 && mimeType) {
    normalizedMime = normalizeMimeType(mimeType);
    if (!normalizedMime) {
      res.status(400).json({ error: 'Unsupported image format. Use JPG, JPEG, PNG, or WEBP.' });
      return;
    }
    cleanImageBase64 = imageBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
    imageBuffer = Buffer.from(cleanImageBase64, 'base64');
    if (imageBuffer.length === 0 || imageBuffer.length > MAX_IMAGE_BYTES) {
      res.status(413).json({ error: 'Attached image must be under 5 MB.' });
      return;
    }
    if (!verifyImageMagicBytes(imageBuffer, normalizedMime)) {
      res.status(400).json({ error: 'Attached image content does not match its declared format.' });
      return;
    }
  }

  // Load existing conversation & prior messages if tables exist
  let persistenceAvailable = true;
  let schemaMissing = false;
  interface ActiveConversationRow {
    id: string;
    title: string;
    language: 'en' | 'te';
    created_at: string;
    updated_at: string;
  }
  let activeConversation: ActiveConversationRow | null = null;
  let priorMessages: Array<{ role: 'user' | 'assistant'; content: string }> = [];

  if (requestedConvId) {
    const convRes = await auth.supabase
      .from('conversations')
      .select('id, title, language, created_at, updated_at')
      .eq('id', requestedConvId)
      .eq('farmer_id', auth.user.id)
      .maybeSingle();

    if (convRes.error?.code === 'PGRST205') {
      persistenceAvailable = false;
      schemaMissing = true;
    } else if (convRes.error) {
      res.status(500).json({ error: 'Unable to load conversation.' });
      return;
    } else if (!convRes.data) {
      res.status(404).json({ error: 'Conversation not found.' });
      return;
    } else {
      activeConversation = convRes.data as ActiveConversationRow;
      const msgRes = await auth.supabase
        .from('conversation_messages')
        .select('role, content')
        .eq('conversation_id', requestedConvId)
        .eq('farmer_id', auth.user.id)
        .order('created_at', { ascending: false })
        .limit(14);
      if (!msgRes.error && Array.isArray(msgRes.data)) {
        priorMessages = (msgRes.data as Array<{ role: 'user' | 'assistant'; content: string }>).reverse();
      }
    }
  } else if (Array.isArray(parsed.data.history) && parsed.data.history.length > 0) {
    // Fallback for in-session multi-turn context before Supabase chat tables are migrated
    priorMessages = parsed.data.history.slice(-14);
  }

  const systemInstruction = [
    'You are PantaMitra AI, a cautious, practical agricultural information assistant supporting Indian farmers.',
    'Keep responses clear, simple, concise, and conversational — avoid unnecessary technical jargon.',
    'When scientific names are helpful, place them separately in parentheses or a separate short line.',
    'STRICT SAFETY & HONESTY RULES:',
    '1. Never claim certainty without clear evidence. Clearly distinguish observations, possibilities, and recommendations.',
    '2. Never provide pesticide quantities, chemical dosages, or mixing ratios. Always advise consulting a local Agriculture Officer or KVK when chemical action or persistent issues arise.',
    '3. Never pretend to know farm, weather, soil, or diagnosis facts that were not returned by a tool or stated by the farmer.',
    '4. Use the provided backend tools ONLY when relevant to the farmer question (e.g., check weather for weather questions, check field/profile for crop/soil questions, check diagnosis history for past scan questions).',
    '5. When symptoms are vague (like "my chilli leaves are curling"), ask short practical follow-up questions (timing, spread, insects underneath, recent rain) and invite a clear daylight leaf photograph if helpful.',
    '6. Do not promise yields or profits.',
    `7. Always reply strictly in ${language === 'te' ? 'simple, natural Telugu (తెలుగు)' : 'simple, natural English'}.`,
  ].join('\n');

  // Build stateless multi-turn input array (store: false)
  type InputStep = Record<string, unknown>;
  const conversationSteps: InputStep[] = priorMessages.map((m) =>
    m.role === 'user'
      ? { type: 'user_input', content: [{ type: 'text', text: m.content }] }
      : { type: 'model_output', content: [{ type: 'text', text: m.content }] }
  );

  const currentUserContent: Array<Record<string, unknown>> = [];
  if (cleanImageBase64 && normalizedMime) {
    currentUserContent.push({
      type: 'image',
      mime_type: normalizedMime,
      data: cleanImageBase64,
    });
  }
  currentUserContent.push({ type: 'text', text: message });
  conversationSteps.push({ type: 'user_input', content: currentUserContent });

  const toolsUsed = new Set<AssistantToolName>();
  let assistantReply = '';

  try {
    for (let round = 0; round < 3; round++) {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: conversationSteps as never,
        system_instruction: systemInstruction,
        tools: ASSISTANT_TOOLS,
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const steps = (interaction.steps ?? []) as Array<Record<string, unknown>>;
      const pendingCalls = steps.filter(
        (step): step is { type: 'function_call'; id: string; name: string; arguments?: Record<string, unknown> } =>
          step.type === 'function_call' && typeof step.name === 'string' && typeof step.id === 'string'
      );

      if (pendingCalls.length === 0) {
        assistantReply = (interaction.output_text || '').trim();
        break;
      }

      // Append model turn steps (preserving thoughts/signatures and tool calls)
      conversationSteps.push(...steps);

      // Execute each validated server-side tool strictly under farmer RLS
      const resultSteps = await Promise.all(
        pendingCalls.map(async (call) => {
          const outcome = await executeAssistantTool(call.name, call.arguments, auth);
          if (outcome.tool) toolsUsed.add(outcome.tool);
          return {
            type: 'function_result' as const,
            call_id: call.id,
            name: call.name,
            result: JSON.stringify(outcome.data),
          };
        })
      );
      conversationSteps.push(...resultSteps);
    }

    if (!assistantReply) {
      assistantReply =
        language === 'te'
          ? 'క్షమించండి, ప్రస్తుతం స్పష్టమైన సమాధానం ఇవ్వలేకపోయాను. దయచేసి మీ ప్రశ్నను కొంచెం వివరంగా మళ్లీ అడగండి.'
          : 'I could not complete a clear reply right now. Please share a little more detail and try again.';
    }
  } catch (err) {
    console.error('Module 07 Gemini assistant error:', err);
    const e = err as { status?: number; message?: string };
    const msg = (e?.message || '').toLowerCase();
    const isQuota =
      e?.status === 429 || msg.includes('429') || msg.includes('resource_exhausted') || msg.includes('quota');
    if (isQuota) {
      res.status(429).json({
        code: 'GEMINI_QUOTA_EXHAUSTED',
        error:
          language === 'te'
            ? 'ఉచిత AI కోటా తాత్కాలికంగా పూర్తయింది. దయచేసి కొద్దిసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.'
            : 'Free-tier AI quota is temporarily reached. Please wait a moment and try again.',
      });
      return;
    }
    const mapped = getUpstreamErrorMessage(err);
    res.status(mapped.status).json({ error: mapped.message });
    return;
  }

  const toolsList = Array.from(toolsUsed);
  const nowIso = new Date().toISOString();

  // Persist optional image to private 'farmer-crop-images' bucket (legacy fallback if not yet created)
  let uploadedImagePath: string | null = null;
  let signedImageUrl: string | null = null;
  if (persistenceAvailable && imageBuffer && normalizedMime) {
    const ext = normalizedMime === 'image/png' ? 'png' : normalizedMime === 'image/webp' ? 'webp' : 'jpg';
    const pathKey = `${auth.user.id}/assistant/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const uploaded = await uploadPrivateCropImage(
      auth.supabase,
      pathKey,
      imageBuffer,
      normalizedMime
    );
    if (uploaded.path) {
      uploadedImagePath = uploaded.path;
      signedImageUrl = await createPrivateCropSignedUrl(
        auth.supabase,
        uploaded.path,
        uploaded.bucket
      );
    }
  }

  let savedUserMsg = {
    id: `temp-u-${Date.now()}`,
    conversation_id: activeConversation?.id || 'temp',
    role: 'user' as const,
    content: message,
    image_path: uploadedImagePath,
    signed_image_url: signedImageUrl,
    tools_used: null as AssistantToolName[] | null,
    language,
    created_at: nowIso,
  };
  let savedAssistantMsg = {
    id: `temp-a-${Date.now() + 1}`,
    conversation_id: activeConversation?.id || 'temp',
    role: 'assistant' as const,
    content: assistantReply,
    image_path: null as string | null,
    signed_image_url: null as string | null,
    tools_used: toolsList,
    language,
    created_at: nowIso,
  };

  if (persistenceAvailable) {
    if (!activeConversation) {
      const derivedTitle = message.replace(/\s+/g, ' ').trim().slice(0, 60) || 'New conversation';
      const createConv = await auth.supabase
        .from('conversations')
        .insert({
          farmer_id: auth.user.id,
          title: derivedTitle,
          language,
        })
        .select('id, title, language, created_at, updated_at')
        .single();

      if (createConv.error?.code === 'PGRST205') {
        persistenceAvailable = false;
        schemaMissing = true;
      } else if (!createConv.error && createConv.data) {
        activeConversation = createConv.data as ActiveConversationRow;
      }
    } else {
      await auth.supabase
        .from('conversations')
        .update({ language, updated_at: nowIso })
        .eq('id', activeConversation.id)
        .eq('farmer_id', auth.user.id);
    }

    if (persistenceAvailable && activeConversation) {
      const insUser = await auth.supabase
        .from('conversation_messages')
        .insert({
          conversation_id: activeConversation.id,
          farmer_id: auth.user.id,
          role: 'user',
          content: message,
          image_path: uploadedImagePath,
          tools_used: null,
          language,
        })
        .select('id, conversation_id, role, content, image_path, tools_used, language, created_at')
        .single();

      const insAsst = await auth.supabase
        .from('conversation_messages')
        .insert({
          conversation_id: activeConversation.id,
          farmer_id: auth.user.id,
          role: 'assistant',
          content: assistantReply,
          image_path: null,
          tools_used: toolsList,
          language,
        })
        .select('id, conversation_id, role, content, image_path, tools_used, language, created_at')
        .single();

      if (insUser.data) {
        savedUserMsg = {
          ...(insUser.data as typeof savedUserMsg),
          signed_image_url: signedImageUrl,
        };
      }
      if (insAsst.data) {
        savedAssistantMsg = {
          ...(insAsst.data as typeof savedAssistantMsg),
          signed_image_url: null,
        };
      }
    }
  }

  res.json({
    conversation: activeConversation,
    userMessage: savedUserMsg,
    assistantMessage: savedAssistantMsg,
    toolsUsed: toolsList,
    persistenceAvailable,
    code: schemaMissing ? 'SCHEMA_MISSING' : undefined,
    warning: schemaMissing
      ? 'Run the updated supabase/schema.sql in your SQL Editor to persist chat history across sessions.'
      : null,
  });
});

app.get('/api/v1/assistant/conversations', assistantReadLimiter, async (req: Request, res: Response) => {
  const auth = await requireAuthenticatedFarmer(req, res);
  if (!auth) return;

  const { data, error } = await auth.supabase
    .from('conversations')
    .select('id, title, language, created_at, updated_at')
    .eq('farmer_id', auth.user.id)
    .order('updated_at', { ascending: false })
    .limit(40);

  if (error) {
    if (error.code === 'PGRST205') {
      res.status(503).json({
        code: 'SCHEMA_MISSING',
        error: 'The conversations table has not been created in Supabase yet. Run supabase/schema.sql.',
        conversations: [],
      });
      return;
    }
    res.status(500).json({ error: 'Unable to load conversations.' });
    return;
  }

  res.json({ conversations: data ?? [] });
});

app.get('/api/v1/assistant/conversations/:id', assistantReadLimiter, async (req: Request, res: Response) => {
  const auth = await requireAuthenticatedFarmer(req, res);
  if (!auth) return;

  const convId = String(req.params.id || '').trim();
  if (!UUID_REGEX.test(convId)) {
    res.status(400).json({ error: 'Invalid conversation ID.' });
    return;
  }

  const convRes = await auth.supabase
    .from('conversations')
    .select('id, title, language, created_at, updated_at')
    .eq('id', convId)
    .eq('farmer_id', auth.user.id)
    .maybeSingle();

  if (convRes.error?.code === 'PGRST205') {
    res.status(503).json({
      code: 'SCHEMA_MISSING',
      error: 'The conversations table has not been created in Supabase yet. Run supabase/schema.sql.',
    });
    return;
  }
  if (convRes.error) {
    res.status(500).json({ error: 'Unable to load conversation.' });
    return;
  }
  if (!convRes.data) {
    res.status(404).json({ error: 'Conversation not found.' });
    return;
  }

  const msgRes = await auth.supabase
    .from('conversation_messages')
    .select('id, conversation_id, role, content, image_path, tools_used, language, created_at')
    .eq('conversation_id', convId)
    .eq('farmer_id', auth.user.id)
    .order('created_at', { ascending: true })
    .limit(200);

  if (msgRes.error) {
    res.status(500).json({ error: 'Unable to load conversation messages.' });
    return;
  }

  const rows = (msgRes.data ?? []) as Array<{
    id: string;
    conversation_id: string;
    role: 'user' | 'assistant';
    content: string;
    image_path: string | null;
    tools_used: AssistantToolName[] | null;
    language: 'en' | 'te';
    created_at: string;
  }>;

  const messagesWithUrls = await Promise.all(
    rows.map(async (row) => {
      const signed_image_url = row.image_path
        ? await createPrivateCropSignedUrl(auth.supabase, row.image_path)
        : null;
      return { ...row, signed_image_url };
    })
  );

  res.json({ conversation: convRes.data, messages: messagesWithUrls });
});

app.delete('/api/v1/assistant/conversations/:id', assistantChatLimiter, async (req: Request, res: Response) => {
  const auth = await requireAuthenticatedFarmer(req, res);
  if (!auth) return;

  const convId = String(req.params.id || '').trim();
  if (!UUID_REGEX.test(convId)) {
    res.status(400).json({ error: 'Invalid conversation ID.' });
    return;
  }

  const { error } = await auth.supabase
    .from(DB_TABLES.conversations)
    .delete()
    .eq('id', convId)
    .eq('farmer_id', auth.user.id);

  if (error) {
    if (isTableMissingError(error)) {
      res.status(503).json({
        code: 'SCHEMA_MISSING',
        error: 'The conversations table has not been created in Supabase yet. Run supabase/migrations/ (or supabase/schema.sql).',
      });
      return;
    }
    res.status(500).json({ error: 'Unable to delete conversation.' });
    return;
  }

  res.json({ deleted: true, id: convId });
});

// Module 09 — Read-only database contract readiness probe (scoped to authenticated farmer)
app.get('/api/v1/db/schema-status', assistantReadLimiter, async (req: Request, res: Response) => {
  const auth = await requireAuthenticatedFarmer(req, res);
  if (!auth) return;

  const requiredTables = Object.values(DB_TABLES);
  const statuses = await Promise.all(
    requiredTables.map(async (tableName) => {
      const check = await auth.supabase
        .from(tableName)
        .select('id', { count: 'exact', head: true });
      return {
        table: tableName,
        ready: !isTableMissingError(check.error),
        errorCode: isTableMissingError(check.error) ? check.error?.code ?? 'MISSING' : null,
      };
    })
  );

  res.json({
    tables: statuses,
    allReady: statuses.every((s) => s.ready),
    storageBucket: STORAGE_BUCKETS.farmerCropImages,
  });
});

// Mount Vite in dev or serve built SPA in production
async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const enableLocalHmr = process.env.ENABLE_LOCAL_HMR === 'true' && process.env.DISABLE_HMR !== 'true';

    // Vite 8.4.6 still emits /@vite/client with a hardcoded port 24678 WebSocket even when
    // server.hmr and server.ws are false. Serving this minimal dev stub keeps CSS style injection
    // and import.meta.hot APIs intact without opening a failing WebSocket through the HTTPS proxy.
    if (!enableLocalHmr) {
      const noWsViteClient = `
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  }
  style.textContent = content;
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function injectQuery(url, queryToInject) {
  if (!url || (url[0] !== '.' && url[0] !== '/')) return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + hash;
}
export class ErrorOverlay extends HTMLElement {}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    decline() {},
    on() {},
    off() {},
    send() {},
  };
}
`.trim();
      app.get('/@vite/client', (_req: Request, res: Response) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.send(noWsViteClient);
      });
    }

    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: enableLocalHmr,
        ws: enableLocalHmr ? {} : false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Application build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PantaMitra AI server listening on port ${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to start PantaMitra AI server:', err);
    process.exit(1);
  });
}

export default app;
