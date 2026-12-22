import { getRecentKeys, isConfigured } from './recentKeys';

const PUBLIC_PAGE_URL = 'https://dev.chrisdpadilla.com/piano-heatmap';

export async function getServerSideProps({ query, res }) {
  if (query.embed !== '1') {
    return { redirect: { destination: PUBLIC_PAGE_URL, permanent: false } };
  }
  if (!isConfigured()) return { notFound: true };

  const { heatmap, status } = await getRecentKeys();
  res.setHeader(
    'Cache-Control',
    status === 'ready' ? 'public, max-age=0, s-maxage=3600' : 'private, no-store'
  );
  return { props: { heatmap, status } };
}
