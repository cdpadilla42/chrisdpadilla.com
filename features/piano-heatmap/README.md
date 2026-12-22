# Piano Heatmap

[Piano Heatmap](https://www.chrisdpadilla.com/pianoheatmap) is a rolling 30-day heatmap of the piano keys I practice on. [Piano Listener](https://github.com/cdpadilla42/midi-monitor) captures MIDI from my Yamaha keyboard over USB and syncs it to Supabase. The site shades each key by how often it was played over those 30 days, relative to the most-played key.

## What is published

Only a shade from zero to five per key. Notes are added up inside the database. The 30 days end at the start of the current week, and need at least three sessions to appear, so an update is unlikely to reveal a single sitting.

## Source files

- [`PianoHeatmap.js`](PianoHeatmap.js), [`KeyboardHeatmap.js`](KeyboardHeatmap.js), and [`pianoHeatmap.module.css`](pianoHeatmap.module.css) make up the page and keyboard.
- [`keyboard.js`](keyboard.js) lays out the 88 keys and turns press counts into shades.
- [`server/`](server/) queries the 30-day totals and supplies the page’s props.

Next.js mounts the feature at `/pianoheatmap` through the [page file](../../pages/pianoheatmap.js).
