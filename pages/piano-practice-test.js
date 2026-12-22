import { useEffect, useState } from 'react';
import Head from 'next/head';
import PracticePlayer, { PracticePlayerLoading } from '../components/PracticePlayer';
import styles from '../styles/practice.module.css';

export default function PianoPracticeTest() {
  const [practice, setPractice] = useState(null);

  useEffect(() => {
    const request = new AbortController();
    async function loadPractice() {
      try {
        const response = await fetch('/api/piano-practice-test', { signal: request.signal });
        if (!response.ok) throw new Error('Unable to load practice sessions');
        const data = await response.json();
        if (!request.signal.aborted) setPractice(data);
      } catch {
        if (!request.signal.aborted) setPractice({ clips: [], status: 'unavailable' });
      }
    }
    loadPractice();
    return () => request.abort();
  }, []);

  const { clips = [], initialClip, status } = practice ?? {};

  return (
    <main className={styles.page}>
      <Head>
        <title>Piano Practice | Local Preview</title>
      </Head>
      <h1>Piano Practice</h1>
      {!practice && <PracticePlayerLoading />}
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
  return { props: {} };
}
