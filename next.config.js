module.exports = {
  images: {
    domains: ['padilla-media.s3.amazonaws.com', 'res.cloudinary.com'],
  },
  async redirects() {
    return [
      {
        source: '/amethyst-zone',
        destination: 'https://amethyst.chrisdpadilla.com/',
        permanent: true,
      },
      {
        source: '/pianofeed',
        destination: '/pianoheatmap',
        permanent: true,
      },
    ];
  },
  webpack5: true,
  webpack: (config) => {
    config.resolve.fallback = { fs: false };

    return config;
  },
};
