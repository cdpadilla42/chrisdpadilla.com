import { Pool } from 'pg';
import { toLevels } from '../keyboard';

const CACHE_MS = 60 * 60_000;
const RETRY_DELAY_MS = 10_000;

// Notes are added up inside the database, so no individual note leaves it.
// Totals stop at the start of this week, and a month needs several sessions to
// appear, so that a change in the heatmap doesn't point to one sitting.
const MONTHLY_KEYS_QUERY = `
  with bounds as (
    select
      (extract(epoch from (date_trunc('month', now() at time zone 'America/Chicago')
        - interval '5 months') at time zone 'America/Chicago') * 1000000000)::bigint as from_ns,
      (extract(epoch from date_trunc('week', now() at time zone 'America/Chicago')
        at time zone 'America/Chicago') * 1000000000)::bigint as until_ns
  ), presses as (
    select session_id, note, type, velocity, received_ns,
      lead(received_ns) over (
        partition by session_id, connection_id, channel, note order by id
      ) as released_ns
    from midi_feed.events, bounds
    where type in ('note_on', 'note_off')
      and received_ns >= from_ns and received_ns < until_ns
  ), held as (
    select session_id, note,
      to_char(to_timestamp(received_ns / 1e9) at time zone 'America/Chicago', 'YYYY-MM') as month,
      -- A disconnected keyboard may leave a key without a release event.
      least(greatest(coalesce(released_ns - received_ns, 250000000), 0), 30000000000) / 1e6 as held_ms
    from presses
    where type = 'note_on' and velocity > 0
  ), eligible as (
    select month from held group by month having count(distinct session_id) >= 3
  )
  select month, note, sum(held_ms)::float8 as held_ms
  from held join eligible using (month)
  group by month, note
  order by month desc, note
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

export function groupByMonth(rows) {
  const heldByMonth = new Map();
  for (const { month, note, held_ms: held } of rows) {
    if (!heldByMonth.has(month)) heldByMonth.set(month, new Map());
    heldByMonth.get(month).set(note, held);
  }
  return Array.from(heldByMonth, ([month, held]) => ({ month, levels: toLevels(held) }));
}

async function loadMonthlyKeys() {
  try {
    pool ??= createPool();
    const { rows } = await pool.query(MONTHLY_KEYS_QUERY);
    cache = { months: groupByMonth(rows), status: 'ready', expiresAt: Date.now() + CACHE_MS };
  } catch (error) {
    console.error('Unable to load monthly piano keys:', error.code || 'read failed');
    const months = cache?.months ?? [];
    cache = {
      months,
      status: months.length ? 'ready' : 'unavailable',
      expiresAt: Date.now() + RETRY_DELAY_MS,
    };
  } finally {
    refresh = null;
  }
  return cache;
}

export async function getMonthlyKeys() {
  if (!cache || cache.expiresAt <= Date.now()) {
    refresh ??= loadMonthlyKeys();
    await refresh;
  }
  return { months: cache.months, status: cache.status };
}
