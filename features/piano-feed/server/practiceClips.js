const LONG_PAUSE_MS = 8_000;
const SHORTENED_PAUSE_MS = 1_000;
const SUSTAIN_PEDAL = 64;
const ALL_SOUND_OFF = 120;
const RESET_CONTROLLERS = 121;
const ALL_NOTES_OFF = 123;

function readNotes(events, firstEventTime) {
  const notes = [];
  const pressedNotes = new Map();
  const sustainedNotes = new Map();
  const pedalsDown = new Set();
  let connectionId;
  let lastEventTime = 0;

  function releaseKey(key, time) {
    const note = pressedNotes.get(key);
    if (!note) return;

    pressedNotes.delete(key);
    note.release = Math.max(note.start + 1, time);
    note.end = note.release;
    if (pedalsDown.has(note.channel)) {
      const heldNotes = sustainedNotes.get(note.channel) ?? [];
      heldNotes.push(note);
      sustainedNotes.set(note.channel, heldNotes);
    }
  }

  function liftPedal(channel, time) {
    pedalsDown.delete(channel);
    for (const note of sustainedNotes.get(channel) ?? []) {
      note.end = Math.max(note.release, time);
    }
    sustainedNotes.delete(channel);
  }

  function finishConnection(time) {
    for (const channel of pedalsDown) liftPedal(channel, time);
    // A disconnected keyboard may leave keys without a release event.
    for (const [key, note] of pressedNotes) {
      releaseKey(key, Math.min(time, note.start + 250));
    }
  }

  for (const event of events) {
    const { type, channel, note: pitch, velocity, controller, value } = event;
    const elapsedNs = BigInt(event.received_ns) - firstEventTime;
    let time = Math.max(0, Number(elapsedNs / 1_000_000n));
    if (connectionId === event.connection_id) {
      time = Math.max(time, lastEventTime);
    } else {
      if (connectionId !== undefined) finishConnection(lastEventTime);
      connectionId = event.connection_id;
    }
    lastEventTime = time;

    const key = `${channel}:${pitch}`;
    if (type === 'note_on' && velocity > 0) {
      releaseKey(key, time);
      const note = { pitch, velocity, start: time, channel };
      pressedNotes.set(key, note);
      notes.push(note);
    } else if (type === 'note_off' || type === 'note_on') {
      releaseKey(key, time);
    } else if (type === 'control_change') {
      if (controller === SUSTAIN_PEDAL) {
        if (value >= 64) pedalsDown.add(channel);
        else liftPedal(channel, time);
      }
      if (controller === ALL_SOUND_OFF || controller === ALL_NOTES_OFF) {
        for (const [activeKey, note] of pressedNotes) {
          if (note.channel === channel) releaseKey(activeKey, time);
        }
      }
      if (controller === ALL_SOUND_OFF || controller === RESET_CONTROLLERS) {
        liftPedal(channel, time);
      }
    }
  }

  if (connectionId !== undefined) finishConnection(lastEventTime);
  return notes.sort((left, right) => left.start - right.start);
}

export function buildPracticeTimeline(firstEventTime, events) {
  const notes = readNotes(events, BigInt(firstEventTime));
  if (!notes.length) return null;

  const firstNoteTime = notes[0].start;
  let soundingUntil = firstNoteTime;
  let removedTime = 0;
  const cuts = [];
  const editedNotes = notes.map(({ pitch, velocity, start, release, end }) => {
    const silence = start - soundingUntil;
    if (silence >= LONG_PAUSE_MS) {
      const silenceStart = soundingUntil - firstNoteTime - removedTime;
      cuts.push(silenceStart + SHORTENED_PAUSE_MS / 2);
      removedTime += silence - SHORTENED_PAUSE_MS;
    }
    soundingUntil = Math.max(soundingUntil, end);

    const offset = firstNoteTime + removedTime;
    return {
      pitch,
      velocity,
      start: start - offset,
      release: release - offset,
      end: end - offset,
    };
  });

  const duration = soundingUntil - firstNoteTime - removedTime;
  return { duration, notes: editedNotes, cuts };
}
