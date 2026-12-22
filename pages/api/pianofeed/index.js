import { getRecentPractice } from '../../../lib/practiceSupabase';

const sessionStartFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Chicago',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZoneName: 'short',
});

export default async function practiceSessions(req, res) {
  if (!process.env.MIDI_SUPABASE_DATABASE_URL || !process.env.MIDI_SUPABASE_CA_CERT_BASE64) {
    return res.status(404).end();
  }
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).end();
  }

  res.setHeader('Cache-Control', 'private, no-store');
  const { clips: sessions, status } = await getRecentPractice();
  const clips = sessions.map(({ id, duration, startedAtMs }) => ({
    id,
    duration,
    startLabel: sessionStartFormat.format(startedAtMs),
  }));
  return res.json({ clips, status });
}
