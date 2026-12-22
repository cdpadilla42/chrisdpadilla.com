import { getRecentPractice } from '../../../lib/practiceSupabase';

export default async function practiceSession(req, res) {
  if (!process.env.MIDI_SUPABASE_DATABASE_URL || !process.env.MIDI_SUPABASE_CA_CERT_BASE64) {
    return res.status(404).end();
  }
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).end();
  }
  const { id } = req.query;
  if (typeof id !== 'string' || !/^[a-f0-9]{32}$/.test(id)) return res.status(404).end();

  res.setHeader('Cache-Control', 'private, no-store');
  const { clips, status } = await getRecentPractice();
  const clip = clips.find((candidate) => candidate.id === id);
  if (clip) {
    const { duration, notes, cuts } = clip;
    return res.json({ duration, notes, cuts, id });
  }
  return res.status(status === 'ready' ? 404 : 503).end();
}
