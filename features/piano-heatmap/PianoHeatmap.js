import Head from 'next/head';
// import Link from 'next/link';
// import Header from '../../components/header';
// import Layout from '../../components/layout';
import KeyboardHeatmap, { Legend } from './KeyboardHeatmap';
import styles from './pianoHeatmap.module.css';

function RecentHeatmap({ heatmap, status }) {
  if (status === 'unavailable') return <p role="status">Couldn’t load the heatmap. Try again in a minute.</p>;
  if (!heatmap) return <p role="status">There isn’t enough practice to show yet.</p>;

  return (
    <div className={styles.heatmap}>
      <KeyboardHeatmap {...heatmap} />
      <Legend />
    </div>
  );
}

// The public page is on dev.chrisdpadilla.com, which embeds this keyboard.
export default function PianoHeatmap({ heatmap, status }) {
  return (
    <div className={styles.embed}>
      <Head>
        <title>Piano heatmap | Chris Padilla</title>
        <meta name="robots" content="noindex" />
      </Head>
      <RecentHeatmap heatmap={heatmap} status={status} />
    </div>
  );

  // The standalone page, replaced by https://dev.chrisdpadilla.com/piano-heatmap.
  // return (
  //   <Layout title="Piano Heatmap">
  //     <Head>
  //       <title>Piano Heatmap | Chris Padilla</title>
  //     </Head>
  //     <Header section="music" />
  //     <h2>Piano Heatmap</h2>
  //     <RecentHeatmap heatmap={heatmap} status={status} />
  //     <section className={styles.description} aria-labelledby="about-pianoheatmap">
  //       <h2 id="about-pianoheatmap">What is this?</h2>
  //       <p>
  //         A map of where my hands have been. Each key glows by how often I played it over 30 days of practice, compared with the key I played the most.
  //       </p>
  //       <p>
  //         I have my Yamaha keyboard hooked up via USB to my computer. A script
  //         runs in the background that listens for any inputs and uploads them to
  //         a cloud database. This page gets those shades, updated weekly,
  //         so you can see which keys I&apos;ve been hammering away on!
  //       </p>
  //       <p>
  //         If you&apos;d like to hear me play, see my{' '}
  //         <Link href="/music"><a>albums</a></Link>{' '}
  //         or <Link href="/blog/music"><a>blog</a></Link>.
  //       </p>
  //       <p>
  //         <a href="https://github.com/cdpadilla42/chrisdpadilla.com/tree/main/features/piano-heatmap">
  //           View Source code
  //         </a>
  //       </p>
  //     </section>
  //   </Layout>
  // );
}
