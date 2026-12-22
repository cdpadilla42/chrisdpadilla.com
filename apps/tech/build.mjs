import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compiler } from 'markdown-to-jsx';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { highlightCode } from '../../lib/highlight.js';
import { getPostBySlug, getPostSlugs } from '../../lib/markdownAccess.js';
import { originalPostUrl, postPath, resolvePostLink } from './links.mjs';
import { PIANO_HEATMAP_SLUG, articlePage, homePage, notFoundPage, pianoHeatmapPage, writingPage } from './pages.mjs';

const repoDirectory = fileURLToPath(new URL('../../', import.meta.url));
const postsDirectory = join(repoDirectory, '_posts');
const outputDirectory = fileURLToPath(new URL('./dist/', import.meta.url));
const require = createRequire(import.meta.url);
const fields = ['slug', 'title', 'date', 'tags', 'hidden', 'content', 'coverImage'];
const featuredPostSlugs = new Set([
  'migratingssrtossginnext',
  'testdeliverableoutcomes',
  'reactabstraction',
  'stepfunctionconcurrency',
  'personatesting',
]);

function getTechPosts() {
  // A Git checkout can have local drafts alongside published Markdown.
  const tracked = existsSync(join(repoDirectory, '.git'))
    ? new Set(execFileSync('git', ['ls-files', '-z', '--', '_posts/'], {
        cwd: repoDirectory,
        encoding: 'utf8',
      }).split('\0'))
    : null;

  return getPostSlugs(postsDirectory)
    .filter((file) => file.endsWith('.md') && (!tracked || tracked.has(`_posts/${file}`)))
    .map((file) => getPostBySlug(file, fields, postsDirectory))
    .filter((post) => post && !post.hidden && post.tags?.some(
      (tag) => tag.toLowerCase() === 'tech',
    ))
    .sort((a, b) => new Date(b.date) - new Date(a.date));
}

function renderMarkdown(post, articlePaths) {
  const sourceUrl = originalPostUrl(post.slug);
  const media = (tag) => ({ src, ...props }) => createElement(tag, {
    ...props,
    src: src && new URL(src, sourceUrl).href,
  });

  const markdown = compiler(post.content, {
    overrides: {
      a: ({ href, ...props }) => createElement('a', {
        ...props,
        href: resolvePostLink(href, post.slug, articlePaths),
      }),
      img: media('img'),
      audio: media('audio'),
      source: media('source'),
      pre: ({ children, ...props }) => {
        if (children?.type !== 'code' || typeof children.props.children !== 'string') {
          return createElement('pre', props, children);
        }

        const { children: code, ...codeProps } = children.props;
        return createElement('pre', props, createElement('code', {
          ...codeProps,
          dangerouslySetInnerHTML: { __html: highlightCode(code) },
        }));
      },
    },
  });

  return renderToStaticMarkup(markdown);
}

const posts = getTechPosts();
const featuredPosts = posts.filter((post) => featuredPostSlugs.has(post.slug));
const articlePaths = new Set(posts.map((post) => postPath(post.slug)));
const pages = new Map([
  ['index.html', homePage({ featuredPosts, recentPosts: posts.slice(0, 4) })],
  ['writing.html', writingPage(posts)],
  [`${PIANO_HEATMAP_SLUG}.html`, pianoHeatmapPage(process.env.PIANO_HEATMAP_EMBED_ORIGIN)],
  ['404.html', notFoundPage()],
]);

for (const post of posts) {
  const filename = `${post.slug}.html`;
  if (pages.has(filename)) throw new Error(`Conflicting portfolio route: ${postPath(post.slug)}`);
  pages.set(filename, articlePage(post, renderMarkdown(post, articlePaths)));
}

rmSync(outputDirectory, { recursive: true, force: true });
mkdirSync(outputDirectory, { recursive: true });
for (const [filename, html] of pages) {
  writeFileSync(join(outputDirectory, filename), html);
}
copyFileSync(new URL('./styles.css', import.meta.url), join(outputDirectory, 'styles.css'));
copyFileSync(new URL('./favicon.svg', import.meta.url), join(outputDirectory, 'favicon.svg'));
copyFileSync(
  require.resolve('highlight.js/styles/atom-one-dark.min.css'),
  join(outputDirectory, 'highlight.css'),
);

console.log(`Built the portfolio and ${posts.length} Tech articles in apps/tech/dist.`);
