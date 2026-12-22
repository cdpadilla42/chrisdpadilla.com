# Piano Feed

[Piano Feed](https://www.chrisdpadilla.com/pianofeed) is a monthly heatmap of the piano keys I practice on. [Piano Listener](https://github.com/cdpadilla42/midi-monitor) captures MIDI from my Yamaha keyboard over USB and syncs it to Supabase. The site shades each key by how often it was played that month, relative to the most-played key.

## What is published

Only a shade from zero to five per key, per month. Notes are added up inside the database. Totals stop at the start of the current week, and a month appears once it has at least three sessions, so an update is unlikely to reveal a single sitting.

## Source files

- [`PianoFeed.js`](PianoFeed.js), [`KeyboardHeatmap.js`](KeyboardHeatmap.js), and [`pianoFeed.module.css`](pianoFeed.module.css) make up the page and keyboard.
- [`keyboard.js`](keyboard.js) lays out the 88 keys and turns press counts into shades.
- [`server/`](server/) queries the monthly totals and supplies the page’s props.

Next.js mounts the feature at `/pianofeed` through the [page file](../../pages/pianofeed.js).
