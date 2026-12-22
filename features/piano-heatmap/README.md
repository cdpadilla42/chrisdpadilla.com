# Piano Heatmap

[Piano Heatmap](https://dev.chrisdpadilla.com/piano-heatmap) is a rolling 30-day heatmap of the piano keys I practice on. [Piano Listener](https://github.com/cdpadilla42/midi-monitor) captures MIDI from my Yamaha keyboard over USB and syncs it to Supabase. The site shades each key by how often it was played over those 30 days, relative to the most-played key.

## What is published

Only a shade from zero to five per key. Notes are added up inside the database. The 30 days end at the start of the current week, and need at least three sessions to appear, so an update is unlikely to reveal a single sitting.

## Source files

- [`PianoHeatmap.js`](PianoHeatmap.js), [`KeyboardHeatmap.js`](KeyboardHeatmap.js), and [`pianoHeatmap.module.css`](pianoHeatmap.module.css) make up the embedded keyboard.
- [`keyboard.js`](keyboard.js) lays out the 88 keys and turns press counts into shades.
- [`server/`](server/) queries the 30-day totals and supplies the embed’s props.

The [public page](https://dev.chrisdpadilla.com/piano-heatmap) is built in [`apps/tech`](../../apps/tech/pages.mjs). It embeds the keyboard from `/pianoheatmap?embed=1` on the main site, which Next.js serves through the [page file](../../pages/pianoheatmap.js). Without `embed=1`, that address redirects to the public page.
