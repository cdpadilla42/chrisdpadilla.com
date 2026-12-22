import { createHmac } from 'node:crypto';
import { buildPracticeTimeline } from './practiceClips';

const RECENT_SESSION_COUNT = 3;
const EVENT_PAGE_SIZE = 500;
const CACHE_MS = 60_000;
const SESSION_IDLE_NS = 15n * 60n * 1_000_000_000n;

let cache;

function getSupabaseConfig() {
  const {
    MIDI_SUPABASE_URL: url,
    MIDI_SUPABASE_SERVER_KEY: key,
    MIDI_SUPABASE_OWNER_ID: owner,
    MIDI_SUPABASE_SOURCE_ID: source,
  } = process.env;
  if (!url || !key || !owner || !source) return null;
  return { url, key, owner, source };
}

function createReader({ url, key, owner, source }) {
  const signal = AbortSignal.timeout(20_000);
  const headers = { apikey: key };
  if (!key.startsWith('sb_secret_')) {
    headers.Authorization = `Bearer ${key}`;
  }

  return async function readTable(table, query) {
    const endpoint = new URL(`/rest/v1/${table}`, url);
    endpoint.search = new URLSearchParams({
      ...query,
      owner_id: `eq.${owner}`,
      source_id: `eq.${source}`,
    });

    const response = await fetch(endpoint, { headers, signal, redirect: 'error' });
    if (!response.ok) {
      throw new Error(`Supabase MIDI read failed with HTTP ${response.status}`);
    }
    return response.json();
  };
}

async function readCompletedSession(readTable, session, cachedSession) {
  if (cachedSession?.lastEventTime === session.last_ns) return cachedSession;

  const events = [];
  // Read IDs and nanoseconds as strings to preserve their full 64-bit values.
  const query = {
    select: 'id::text,connection_id::text,received_ns::text,type,channel,note,velocity,controller,value',
    session_id: `eq.${session.id}`,
    received_ns: `lte.${session.last_ns}`,
    order: 'id.asc',
    limit: EVENT_PAGE_SIZE,
  };

  while (true) {
    const page = await readTable('midi_events', query);
    if (!page.length) break;

    events.push(...page);
    query.id = `gt.${page.at(-1).id}`;
  }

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

function getClipId({ key, owner, source }, { sessionId, lastEventTime }) {
  return createHmac('sha256', key)
    .update(`${owner}:${source}:${sessionId}:${lastEventTime}`)
    .digest('hex')
    .slice(0, 32);
}

async function fetchRecentSessions(config, previousSessions) {
  const readTable = createReader(config);
  const idleCutoff = BigInt(Date.now()) * 1_000_000n - SESSION_IDLE_NS;
  const loadedSessions = new Map();
  let offset = 0;

  while (loadedSessions.size < RECENT_SESSION_COUNT) {
    const candidates = await readTable('midi_sessions', {
      select: 'id::text,first_ns::text,last_ns::text',
      last_ns: `lt.${idleCutoff}`,
      order: 'first_ns.desc,id.desc',
      limit: RECENT_SESSION_COUNT - loadedSessions.size,
      offset,
    });
    if (!candidates.length) break;
    offset += candidates.length;

    const sessions = await Promise.all(candidates.map((session) => {
      const cachedSession = previousSessions.get(session.id);
      return readCompletedSession(readTable, session, cachedSession);
    }));
    for (const session of sessions) {
      if (session) loadedSessions.set(session.sessionId, session);
    }
  }

  return loadedSessions;
}

async function refreshPractice(config, currentCache) {
  try {
    const sessions = await fetchRecentSessions(config, currentCache.sessions);
    const clips = Array.from(sessions.values(), (session) => ({
      ...session.clip,
      id: getClipId(config, session),
      startedAtMs: session.startedAtMs,
    }));

    currentCache.sessions = sessions;
    currentCache.clips = clips;
    currentCache.expiresAt = Date.now() + CACHE_MS;
    return { clips, status: 'ready' };
  } catch (error) {
    console.error('Unable to load Supabase practice clips:', error.message);
    return { clips: currentCache.clips, status: 'unavailable' };
  } finally {
    currentCache.refresh = null;
  }
}

export async function getRecentPractice() {
  const config = getSupabaseConfig();
  if (!config) return { clips: [], status: 'unconfigured' };

  const scope = JSON.stringify(config);
  if (cache?.scope !== scope) {
    cache = { scope, expiresAt: 0, clips: [], sessions: new Map(), refresh: null };
  }
  if (cache.expiresAt > Date.now()) {
    return { clips: cache.clips, status: 'ready' };
  }
  if (!cache.refresh) {
    cache.refresh = refreshPractice(config, cache);
  }
  return cache.refresh;
}
