const PARTIALS = [
  { harmonic: 1, volume: 0.62, decay: 1.25 },
  { harmonic: 2, volume: 0.24, decay: 0.82 },
  { harmonic: 3, volume: 0.095, decay: 0.46 },
  { harmonic: 5, volume: 0.045, decay: 0.25 },
];

const SCHEDULE_AHEAD_MS = 2_000;

export function startPracticeAudio(context, notes, offset) {
  const startedAt = context.currentTime + 0.03;
  const mix = context.createDynamicsCompressor();
  mix.connect(context.destination);
  const activeVoices = new Set();

  function getPosition() {
    const elapsedMs = (context.currentTime - startedAt) * 1000;
    return offset + Math.max(0, elapsedMs);
  }

  function playNote(note, earliest) {
    const onset = startedAt + (note.start - offset) / 1000;
    const end = startedAt + (note.end - offset) / 1000;
    const start = Math.max(onset, earliest);
    if (start >= end) return;
    const originalAttack = Math.min(onset + 0.007, end);
    const attack = Math.min(end, Math.max(originalAttack, start + 0.004));
    const fundamental = 440 * 2 ** ((note.pitch - 69) / 12);
    const strength = 0.13 * (note.velocity / 127) ** 1.5;

    for (const { harmonic, volume, decay } of PARTIALS) {
      const frequency = fundamental * harmonic * (1 + 0.00045 * harmonic ** 2);
      if (frequency >= context.sampleRate / 2) continue;
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      const peak = Math.max(0.0001, volume * strength);
      function amplitude(time) {
        return Math.max(0.00001, peak * Math.exp(-(time - originalAttack) / decay));
      }
      oscillator.frequency.value = frequency;
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(amplitude(attack), attack);
      if (attack < end) {
        envelope.gain.exponentialRampToValueAtTime(amplitude(end), end);
      }
      envelope.gain.exponentialRampToValueAtTime(0.00001, end + 0.08);
      oscillator.connect(envelope).connect(mix);
      activeVoices.add(oscillator);
      oscillator.onended = () => {
        activeVoices.delete(oscillator);
        oscillator.disconnect();
        envelope.disconnect();
      };
      oscillator.start(start);
      oscillator.stop(end + 0.08);
    }
  }

  let nextNoteIndex = 0;
  // When seeking into a held note, resume its envelope at the new position.
  while (nextNoteIndex < notes.length && notes[nextNoteIndex].start < offset) {
    const note = notes[nextNoteIndex];
    if (note.end > offset) playNote(note, startedAt);
    nextNoteIndex += 1;
  }

  function scheduleNotes() {
    const until = getPosition() + SCHEDULE_AHEAD_MS;
    const earliest = context.currentTime;
    while (nextNoteIndex < notes.length && notes[nextNoteIndex].start <= until) {
      playNote(notes[nextNoteIndex], earliest);
      nextNoteIndex += 1;
    }
    if (nextNoteIndex === notes.length) clearInterval(timer);
  }

  const timer = setInterval(scheduleNotes, 180);
  scheduleNotes();
  return {
    getPosition,
    stop() {
      clearInterval(timer);
      mix.disconnect();
      for (const oscillator of activeVoices) oscillator.stop();
      activeVoices.clear();
    },
  };
}
