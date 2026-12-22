# Piano Feed

[Piano Feed](https://www.chrisdpadilla.com/pianofeed) plays my three most recent completed piano practice sessions. [Piano Listener](https://github.com/cdpadilla42/midi-monitor) captures MIDI from my Yamaha keyboard over USB and syncs it to Supabase. The site reads those events, shortens long pauses, and turns the notes into a playable piano roll. The browser synthesizes the sound with Web Audio.

## Source files

- [`PianoFeed.js`](PianoFeed.js), [`PracticePlayer.js`](PracticePlayer.js), [`PianoRoll.js`](PianoRoll.js), and [`practice.module.css`](practice.module.css) make up the page, player, and canvas visualization.
- [`practiceAudio.js`](practiceAudio.js) synthesizes the notes and schedules playback.
- [`api/`](api/) serves the recent session list and loads each session’s notes on demand.
- [`server/`](server/) reads completed sessions from Supabase and converts MIDI events into note timelines, including sustain pedal timing.

Next.js mounts the feature at `/pianofeed` and `/api/pianofeed` through the [page](../../pages/pianofeed.js) and [API route files](../../pages/api/pianofeed/).
