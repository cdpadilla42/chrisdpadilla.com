import React from 'react';
import AlbumStory from '../components/albumStory';
import Head from 'next/head';
import Meta from '../components/meta';
import TapEssay from '../components/tapEssay/tapEssay';
import { BASE_URL } from '../lib/constants';

const verticalVideoSrc =
  'https://padilla-media.s3.amazonaws.com/blog/video/LiquidDnBVideoVerticalVideoOnlyCompressed.mp4';
const horizontalVideoSrc =
  'https://padilla-media.s3.amazonaws.com/blog/video/LiquidDnBVideoOnly16-9.mp4';

const audioSrc =
  'https://padilla-media.s3.amazonaws.com/blog/images/LiquidDnBMastered.mp3';

const horizontalBgImageSrc =
  'https://padilla-media.s3.amazonaws.com/blog/images/LiquidDnBHorizontalImage.jpg';
const verticalBgImageSrc =
  'https://padilla-media.s3.amazonaws.com/blog/images/LiquidDnBVerticalImage.jpg';

const coverImageSrc =
  'https://padilla-media.s3.amazonaws.com/albums/covers/amethyst.jpg';

const AmethystZone = () => {
  return (
    <>
      <Meta
        favicon="AmethystFavicon-16x16.png"
        title="Amethyst"
        customOGImage={coverImageSrc}
      />
      <Head>
        <title>A m e t h y s t ⋆.˚ ₊ ⊹</title>
        <meta
          property="og:image:alt"
          content="A pale sphere floating above violet water"
        />
        <meta property="og:title" content="Amethyst" />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={`${BASE_URL}/amethyst-zone`} />
        <meta
          property="og:description"
          content="An interactive short story set to Amethyst by Chris Padilla. ⋆.˚ ₊ ⊹"
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
        <link
          href="https://fonts.googleapis.com/css2?family=Charm:wght@400;700&display=swap"
          rel="stylesheet"
        ></link>
      </Head>
      <AlbumStory
        verticalVideoSrc={verticalVideoSrc}
        horizontalVideoSrc={horizontalVideoSrc}
        audioSrc={audioSrc}
        horizontalBgImageSrc={horizontalBgImageSrc}
        verticalBgImageSrc={verticalBgImageSrc}
      />
    </>
  );
};

export default AmethystZone;
