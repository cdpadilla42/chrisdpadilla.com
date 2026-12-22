import { createHmac } from 'node:crypto';
import { Pool } from 'pg';
import { buildPracticeTimeline } from './practiceClips';

const RECENT_SESSION_COUNT = 3;
const CACHE_MS = 60_000;
const RETRY_DELAY_MS = 10_000;
const SESSION_IDLE_NS = 15n * 60n * 1_000_000_000n;

let cache;

function createPool(connectionString, certificate) {
  const url = new URL(connectionString);
  // Set TLS explicitly so URL options cannot override certificate verification.
  const pool = new Pool({
    host: url.hostname,
    port: Number(url.port || 5432),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.slice(1)),
    ssl: { ca: Buffer.from(certificate, 'base64'), rejectUnauthorized: true },
    max: 1,
    connectionTimeoutMillis: 5_000,
    query_timeout: 10_000,
  });
  pool.on('error', (error) => console.error('Supabase practice connection closed:', error.code));
  return pool;
}

async function readCompletedSession(pool, session, cachedSession) {
  if (cachedSession?.lastEventTime === session.last_ns) return cachedSession;

  // Read identifiers and nanoseconds as strings to preserve their 64-bit values.
  const { rows: events } = await pool.query(`
    select connection_id::text, received_ns::text, type, channel, note, velocity, controller, value
    from midi_feed.events
    where session_id = $1 and received_ns <= $2
    order by id
  `, [session.id, session.last_ns]);

  // The uploader can write a session summary before delivering its final event batch.
  if (!events.some((event) => event.received_ns === session.last_ns)) return null;

  const clip = buildPracticeTimeline(session.first_ns, events);
  if (!clip) return null;

  return {
    sessionId: session.id,
    startedAtMs: Number(BigInt(session.first_ns) / 1_000_000n),
    lastEventTime: session.last_ns,
    clip,
  };
}

function getClipId(connectionString, { sessionId, lastEventTime }) {
  return createHmac('sha256', connectionString)
    .update(`${sessionId}:${lastEventTime}`)
    .digest('hex')
    .slice(0, 32);
}

async function fetchRecentSessions(pool, previousSessions) {
  const idleCutoff = BigInt(Date.now()) * 1_000_000n - SESSION_IDLE_NS;
  const loadedSessions = new Map();
  let offset = 0;

  while (loadedSessions.size < RECENT_SESSION_COUNT) {
    const { rows: candidates } = await pool.query(`
      select session.id::text, session.first_ns::text, session.last_ns::text
      from midi_feed.sessions as session
      where session.last_ns < $1
      order by session.first_ns desc, session.id desc
      limit $2 offset $3
    `, [idleCutoff.toString(), RECENT_SESSION_COUNT - loadedSessions.size, offset]);
    if (!candidates.length) break;
    offset += candidates.length;

    const sessions = await Promise.all(candidates.map((session) => {
      const cachedSession = previousSessions.get(session.id);
      return readCompletedSession(pool, session, cachedSession);
    }));
    for (const session of sessions) {
      if (session) loadedSessions.set(session.sessionId, session);
    }
  }

  return loadedSessions;
}

async function refreshPractice(currentCache) {
  try {
    const sessions = await fetchRecentSessions(currentCache.pool, currentCache.sessions);
    const clips = Array.from(sessions.values(), (session) => ({
      ...session.clip,
      id: getClipId(currentCache.connectionString, session),
      startedAtMs: session.startedAtMs,
    }));

    currentCache.sessions = sessions;
    currentCache.clips = clips;
    currentCache.status = 'ready';
    currentCache.expiresAt = Date.now() + CACHE_MS;
    return { clips, status: 'ready' };
  } catch (error) {
    console.error('Unable to load Supabase practice clips:', error.code || 'read failed');
    currentCache.status = 'unavailable';
    currentCache.expiresAt = Date.now() + RETRY_DELAY_MS;
    return { clips: currentCache.clips, status: 'unavailable' };
  } finally {
    currentCache.refresh = null;
  }
}

export async function getRecentPractice() {
  const {
    MIDI_SUPABASE_DATABASE_URL: connectionString,
    MIDI_SUPABASE_CA_CERT_BASE64: certificate,
  } = process.env;
  if (!connectionString || !certificate) return { clips: [], status: 'unconfigured' };

  if (cache?.connectionString !== connectionString || cache.certificate !== certificate) {
    let pool;
    try {
      pool = createPool(connectionString, certificate);
    } catch {
      console.error('The Supabase practice database URL is invalid.');
      return { clips: [], status: 'unavailable' };
    }
    if (cache) {
      cache.pool.end().catch(() => console.error('Unable to close the previous Supabase practice pool.'));
    }
    cache = { connectionString, certificate, pool, expiresAt: 0, clips: [], sessions: new Map() };
  }
  if (cache.expiresAt > Date.now()) {
    return { clips: cache.clips, status: cache.status };
  }
  if (!cache.refresh) {
    cache.refresh = refreshPractice(cache);
  }
  return cache.refresh;
}
