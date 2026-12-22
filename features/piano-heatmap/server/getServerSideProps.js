import { getRecentKeys, isConfigured } from './recentKeys';

export async function getServerSideProps({ query, res }) {
  if (!isConfigured()) return { notFound: true };

  const { heatmap, status } = await getRecentKeys();
  res.setHeader(
    'Cache-Control',
    status === 'ready' ? 'public, max-age=0, s-maxage=3600' : 'private, no-store'
  );
  return { props: { embed: query.embed === '1', heatmap, status } };
}
