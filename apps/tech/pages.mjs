import { AMETHYST_URL, BIRD_BOX_URL, GITHUB_URL } from '../../lib/constants.js';
import { BLOG_ORIGIN, TECH_ORIGIN, originalPostUrl, postPath } from './links.mjs';

export const PIANO_HEATMAP_SLUG = 'piano-heatmap';

const dateFormat = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeZone: 'UTC',
});

const pianoHeatmapProject = {
  name: 'Piano Heatmap',
  description: 'A 30-day heatmap of the piano keys I practice on, built from MIDI data.',
  demo: `/${PIANO_HEATMAP_SLUG}`,
  source: `${GITHUB_URL}/midi-monitor`,
  sourceLabel: 'Piano Listener source code',
};

const projects = [
  pianoHeatmapProject,
  {
    name: 'Bird Box',
    description: 'A React Native music game. Play tunes by ear to unlock full songs.',
    demo: BIRD_BOX_URL,
    source: `${GITHUB_URL}/bird-box`,
  },
  {
    name: 'Amethyst',
    description: 'A browser-based short story that pairs music with looping 3D visuals.',
    demo: AMETHYST_URL,
    source: `${GITHUB_URL}/amethyst`,
  },
];

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = (value) => String(value).replace(/[&<>"']/g, (char) => entities[char]);

function layout({ title, canonical, description, body }) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escape(title)}</title>
  ${description ? `<meta name="description" content="${escape(description)}">` : ''}
  ${canonical ? `<link rel="canonical" href="${escape(canonical)}">` : ''}
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/styles.css">
  <link rel="stylesheet" href="/highlight.css">
</head>
<body>
  <header class="site-header">
    <a class="site-name" href="/">Chris Padilla</a>
    <nav aria-label="Main">
      <a href="/writing">Writing</a>
      <a href="${GITHUB_URL}">GitHub</a>
    </nav>
  </header>
  <main>${body}</main>
</body>
</html>
`;
}

function dateMarkup(date) {
  const value = new Date(date);
  return `<time datetime="${value.toISOString().slice(0, 10)}">${dateFormat.format(value)}</time>`;
}

function postList(posts) {
  return `<ul class="post-list">${posts.map((post) => `
    <li>
      <a href="${postPath(post.slug)}">${escape(post.title)}</a>
      ${dateMarkup(post.date)}
    </li>`).join('')}
  </ul>`;
}

export function homePage({ featuredPosts, recentPosts }) {
  return layout({
    title: 'Chris Padilla Dev',
    canonical: TECH_ORIGIN + '/',
    description: 'Software projects and technical writing from Chris Padilla.',
    body: `
    <h1>Dev . Chris Padilla</h1>
    <p class="intro">I’m a full-stack software engineer. I build web and mobile apps and write about what I learn along the way.</p>
    <section>
      <h2>Selected projects</h2>
      <ul class="project-list">${projects.map((project) => `
        <li>
          <h3>${project.name}</h3>
          <p>${project.description}</p>
          <div class="project-links">
            <a href="${project.demo}" aria-label="View Project — ${project.name}">View Project</a>
            <a href="${project.source}" aria-label="${project.sourceLabel ?? `${project.name} source code`}">Source Code</a>
          </div>
        </li>`).join('')}
      </ul>
    </section>
    <section>
      <h2>Featured writing</h2>
      ${postList(featuredPosts)}
    </section>
    <section>
      <h2>Recent writing</h2>
      ${postList(recentPosts)}
      <a href="/writing">Browse all writing</a>
    </section>`,
  });
}

export function pianoHeatmapPage(embedOrigin = BLOG_ORIGIN) {
  const embedUrl = new URL('/pianoheatmap?embed=1', embedOrigin);

  return layout({
    title: 'Piano Heatmap · Chris Padilla',
    canonical: TECH_ORIGIN + pianoHeatmapProject.demo,
    description: pianoHeatmapProject.description,
    body: `
    <article class="article">
      <header>
        <h1>Piano Heatmap</h1>
      </header>
      <iframe class="piano-heatmap-embed" src="${escape(embedUrl.href)}" title="Piano practice heatmap"></iframe>
      <p>
        <a href="${pianoHeatmapProject.source}">${pianoHeatmapProject.sourceLabel}</a><br>
        <a href="${GITHUB_URL}/chrisdpadilla.com/tree/main/features/piano-heatmap">Piano Heatmap source code</a>
      </p>
      <p>Piano Listener is a macOS command-line tool that records MIDI from my Yamaha keyboard. It saves events to SQLite and syncs them to Supabase.</p>
      <p>Piano Heatmap counts how often each key was played over 30 days inside the database, then sends the page only a shade from one to five for each key. No individual notes or sessions are published.</p>
    </article>`,
  });
}

export function writingPage(posts) {
  return layout({
    title: 'Writing · Chris Padilla',
    canonical: TECH_ORIGIN + '/writing',
    description: 'Technical articles by Chris Padilla.',
    body: `<h1>Writing</h1>${postList(posts)}`,
  });
}

export function articlePage(post, content) {
  const canonical = originalPostUrl(post.slug);
  const cover = typeof post.coverImage === 'string' && post.coverImage
    ? `<img class="cover" src="${escape(new URL(post.coverImage, canonical).href)}" alt="">`
    : '';

  return layout({
    title: `${post.title} · Chris Padilla`,
    canonical,
    body: `
    <article class="article">
      <header>
        <a href="/writing">All writing</a>
        <h1>${escape(post.title)}</h1>
        ${dateMarkup(post.date)}
      </header>
      ${cover}
      ${content}
    </article>`,
  });
}

export function notFoundPage() {
  return layout({
    title: 'Page unavailable · Chris Padilla',
    body: '<h1>Page unavailable</h1><p><a href="/writing">Browse the writing archive</a></p>',
  });
}
