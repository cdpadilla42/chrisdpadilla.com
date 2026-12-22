import { Pool } from 'pg';
import { toLevels } from '../keyboard';

const CACHE_MS = 60 * 60_000;
const RETRY_DELAY_MS = 10_000;

// Notes are added up inside the database, so no individual note leaves it.
// The 30 days end at the start of this week, and need several sessions to
// appear, so that a change in the heatmap doesn't point to one sitting.
const RECENT_KEYS_QUERY = `
  with week as (
    select date_trunc('week', now() at time zone 'America/Chicago') as starts_at
  ), bounds as (
    select
      to_char(starts_at - interval '1 day', 'YYYY-MM-DD') as last_day,
      (extract(epoch from (starts_at - interval '30 days')
        at time zone 'America/Chicago') * 1000000000)::bigint as from_ns,
      (extract(epoch from starts_at at time zone 'America/Chicago') * 1000000000)::bigint as until_ns
    from week
  ), presses as (
    select last_day, session_id, note
    from midi_feed.events, bounds
    -- Some keyboards send a release as a note_on with no velocity.
    where type = 'note_on' and velocity > 0
      and received_ns >= from_ns and received_ns < until_ns
  )
  select last_day, note, count(*)::int as presses
  from presses
  where (select count(distinct session_id) from presses) >= 3
  group by last_day, note
`;

let pool;
let cache;
let refresh;

export function isConfigured() {
  return Boolean(process.env.MIDI_SUPABASE_DATABASE_URL && process.env.MIDI_SUPABASE_CA_CERT_BASE64);
}

function createPool() {
  const url = new URL(process.env.MIDI_SUPABASE_DATABASE_URL);
  // Set TLS explicitly so URL options cannot override certificate verification.
  const newPool = new Pool({
    host: url.hostname,
    port: Number(url.port || 5432),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.slice(1)),
    ssl: {
      ca: Buffer.from(process.env.MIDI_SUPABASE_CA_CERT_BASE64, 'base64'),
      rejectUnauthorized: true,
    },
    max: 1,
    connectionTimeoutMillis: 5_000,
    query_timeout: 10_000,
  });
  newPool.on('error', (error) => console.error('Supabase practice connection closed:', error.code));
  return newPool;
}

function toHeatmap(rows) {
  if (!rows.length) return null;
  const pressesByPitch = new Map(rows.map(({ note, presses }) => [note, presses]));
  return { lastDay: rows[0].last_day, levels: toLevels(pressesByPitch) };
}

async function loadRecentKeys() {
  try {
    pool ??= createPool();
    const { rows } = await pool.query(RECENT_KEYS_QUERY);
    cache = { heatmap: toHeatmap(rows), status: 'ready', expiresAt: Date.now() + CACHE_MS };
  } catch (error) {
    console.error('Unable to load recent piano keys:', error.code || 'read failed');
    const heatmap = cache?.heatmap ?? null;
    cache = {
      heatmap,
      status: heatmap ? 'ready' : 'unavailable',
      expiresAt: Date.now() + RETRY_DELAY_MS,
    };
  } finally {
    refresh = null;
  }
  return cache;
}

export async function getRecentKeys() {
  if (!cache || cache.expiresAt <= Date.now()) {
    refresh ??= loadRecentKeys();
    await refresh;
  }
  return { heatmap: cache.heatmap, status: cache.status };
}
