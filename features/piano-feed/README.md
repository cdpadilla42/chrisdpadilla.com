# Piano Feed

Piano Feed plays my three most recent completed piano practice sessions. A separate script captures MIDI from my Yamaha keyboard over USB and uploads it to Supabase. The site reads those events, shortens long pauses, and turns the notes into a playable piano roll. The browser synthesizes the sound with Web Audio.

## Source files

- [`PianoFeed.js`](PianoFeed.js), [`PracticePlayer.js`](PracticePlayer.js), [`PianoRoll.js`](PianoRoll.js), and [`practice.module.css`](practice.module.css) make up the page, player, and canvas visualization.
- [`practiceAudio.js`](practiceAudio.js) synthesizes the notes and schedules playback.
- [`api/`](api/) serves the recent session list and loads each session’s notes on demand.
- [`server/`](server/) reads completed sessions from Supabase and converts MIDI events into note timelines, including sustain pedal timing.

Next.js mounts the feature at `/pianofeed` and `/api/pianofeed` through the [page](../../pages/pianofeed.js) and [API route files](../../pages/api/pianofeed/).

## Running locally

Set these server-side variables in `.env.local` at the repository root:

| Variable | Value |
| --- | --- |
| `MIDI_SUPABASE_DATABASE_URL` | Supabase Postgres connection URL for a read-only login with access to `midi_feed.sessions` and `midi_feed.events`. |
| `MIDI_SUPABASE_CA_CERT_BASE64` | Base64-encoded PEM certificate for the Supabase database connection. |

With Node.js 22, run `npm ci` and `npm run dev` from the repository root, then open [http://localhost:3000/pianofeed](http://localhost:3000/pianofeed). The feed requires both variables and a database populated by the MIDI capture script.
