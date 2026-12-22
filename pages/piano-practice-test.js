import Head from 'next/head';
import PracticePlayer from '../components/PracticePlayer';
import styles from '../styles/practice.module.css';

const sessionStartFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Chicago',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZoneName: 'short',
});

export default function PianoPracticeTest({ clips, initialClip, status }) {
  return (
    <main className={styles.page}>
      <Head>
        <title>Piano Practice | Local Preview</title>
      </Head>
      <h1>Piano Practice</h1>
      {clips.length > 0 && <PracticePlayer clips={clips} initialClip={initialClip} />}
      {status === 'unconfigured' && <p role="status">Supabase is not configured for this preview.</p>}
      {status === 'unavailable' && <p role="status">Couldn’t refresh practice from Supabase.</p>}
      {status === 'ready' && !clips.length && <p role="status">No completed practice sessions are available.</p>}
    </main>
  );
}

export async function getServerSideProps({ res }) {
  if (process.env.NODE_ENV !== 'development') return { notFound: true };
  res.setHeader('Cache-Control', 'private, no-store');
  const { getRecentPractice } = await import('../lib/practiceSupabase');
  const { clips: sessions, status } = await getRecentPractice();
  const clips = sessions.map(({ id, duration, startedAtMs }) => ({
    id,
    duration,
    startLabel: sessionStartFormat.format(startedAtMs),
  }));
  const initialClip = clips.length ? Math.floor(Date.now() / 86400000) % clips.length : 0;
  return { props: { clips, initialClip, status } };
}
