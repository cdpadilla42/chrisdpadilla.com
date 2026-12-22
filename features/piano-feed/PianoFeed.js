import Head from 'next/head';
import Link from 'next/link';
import Header from '../../components/header';
import Layout from '../../components/layout';
import KeyboardHeatmap, { Legend } from './KeyboardHeatmap';
import styles from './pianoFeed.module.css';

function MonthlyHeatmaps({ months, status }) {
  if (status === 'unavailable') return <p role="status">Couldn’t load the heatmap. Try again in a minute.</p>;
  if (!months.length) return <p role="status">There isn’t enough practice to show yet.</p>;

  return (
    <div className={styles.heatmap}>
      {months.map((month) => <KeyboardHeatmap key={month.month} {...month} />)}
      <Legend />
    </div>
  );
}

export default function PianoFeed({ embed, months, status }) {
  if (embed) {
    return (
      <div className={styles.embed}>
        <Head>
          <title>Piano heatmap | Chris Padilla</title>
          <meta name="robots" content="noindex" />
        </Head>
        <MonthlyHeatmaps months={months.slice(0, 1)} status={status} />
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
      <MonthlyHeatmaps months={months} status={status} />
      <section className={styles.description} aria-labelledby="about-pianofeed">
        <h2 id="about-pianofeed">What is this?</h2>
        <p>
          It&apos;s a map of where my hands have been. Each key glows by how often
          I played it while practicing that month, compared with the key I
          played the most.
        </p>
        <p>
          I have my Yamaha keyboard hooked up via USB to my computer. A script
          runs in the background that listens for any inputs and uploads them to
          a cloud database. This page only gets the monthly shades, updated
          weekly, so you can see which keys I&apos;ve been living in, but not
          what I played or how it went.
        </p>
        <p>
          If you&apos;d like to hear me play, see my{' '}
          <Link href="/music"><a>albums</a></Link>{' '}
          or <Link href="/blog/music"><a>blog</a></Link>.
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
