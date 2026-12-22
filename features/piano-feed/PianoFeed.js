import { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import Header from '../../components/header';
import Layout from '../../components/layout';
import PracticePlayer, { PracticePlayerLoading } from './PracticePlayer';
import styles from './practice.module.css';

function PracticeFeed() {
  const [practice, setPractice] = useState(null);

  useEffect(() => {
    const request = new AbortController();
    async function loadPractice() {
      try {
        const response = await fetch('/api/pianofeed', { signal: request.signal });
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

  const { clips = [], status } = practice ?? {};

  return (
    <>
      {!practice && <PracticePlayerLoading />}
      {clips.length > 0 && <PracticePlayer clips={clips} />}
      {status === 'unconfigured' && <p role="status">Supabase is not configured for this preview.</p>}
      {status === 'unavailable' && <p role="status">Couldn’t refresh practice from DB.</p>}
      {status === 'ready' && !clips.length && <p role="status">No completed practice sessions are available.</p>}
    </>
  );
}

export default function PianoFeed({ embed }) {
  if (embed) {
    return (
      <div className={styles.embed}>
        <Head>
          <title>Piano practice player | Chris Padilla</title>
          <meta name="robots" content="noindex" />
        </Head>
        <PracticeFeed />
      </div>
    );
  }

  return (
    <Layout title="Piano Feed">
      <Head>
        <title>Piano Feed | Chris Padilla</title>
      </Head>
      <Header section="music" />
      <h2>Piano Feed</h2>
      <PracticeFeed />
      <section className={styles.description} aria-labelledby="about-pianofeed">
        <h2 id="about-pianofeed">What is this?</h2>
        <p>
          You&apos;re strolling down the hall when you hear, behind a closed
          door, the tinkling of piano keys. &quot;Why, it&apos;s <i>Chris
          Padilla!</i>&quot; you exclaim. You just so happen to be walking by while he sat down to practice a new piece.
        </p>
        <p>
          Fiction aside, this is a feed of my most recent practice sessions. I
          have my Yamaha keyboard hooked up via USB to my computer. A script
          runs in the background that listens for any inputs and uploads them to
          a cloud database. This little widget then reads the latest practice
          sessions and plays the MIDI data back. So it&apos;s like hearing me
          down the hall and then bringing your ear up through the door to
          listen in.
        </p>
        <p>
          Worth saying: these are <i><strong>NOT</strong></i> performance recordings. Wrong notes
          abound, sections are repeated ad nauseam, and I&apos;m probably
          playing things really slow. It&apos;s practice, after all! This is
          more of a look in from the open garage door, rather than a performance
          on the stage. See my{' '}
          <Link href="/music"><a>albums</a></Link>{' '}
          or <Link href="/blog/music"><a>blog</a></Link> for recordings in that
          vein.
        </p>
        <p>
          <a href="https://github.com/cdpadilla42/chrisdpadilla.com/tree/main/features/piano-feed">
            View Source code
          </a>
        </p>
      </section>
    </Layout>
  );
}

export async function getServerSideProps({ query, res }) {
  if (!process.env.MIDI_SUPABASE_DATABASE_URL || !process.env.MIDI_SUPABASE_CA_CERT_BASE64) {
    return { notFound: true };
  }
  res.setHeader('Cache-Control', 'private, no-store');
  return { props: { embed: query.embed === '1' } };
}
