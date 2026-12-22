export const BLOG_ORIGIN = 'https://www.chrisdpadilla.com';
export const TECH_ORIGIN = 'https://tech.chrisdpadilla.com';

const blogHosts = new Set([
  'www.chrisdpadilla.com',
  'chrisdpadilla.com',
  'www.chrispadilla.dev',
  'chrispadilla.dev',
  'www.chris-padilla.com',
  'chris-padilla.com',
  'chrisdpadilla-com.vercel.app',
]);

export const postPath = (slug) => `/${encodeURIComponent(slug)}`;
export const originalPostUrl = (slug) => BLOG_ORIGIN + postPath(slug);

export function resolvePostLink(href, sourceSlug, articlePaths) {
  if (!href || href.startsWith('#') || href.startsWith('?')) return href;

  let url;
  try {
    url = new URL(href, originalPostUrl(sourceSlug));
  } catch {
    return href;
  }

  if (
    !['https:', 'http:'].includes(url.protocol) ||
    !blogHosts.has(url.hostname)
  ) {
    return href;
  }

  const route = url.pathname.replace(/\/+$/, '') || '/';
  return articlePaths.has(route) ? route + url.search + url.hash : url.href;
}
