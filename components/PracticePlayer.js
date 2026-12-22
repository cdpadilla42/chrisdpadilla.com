import { useCallback, useEffect, useRef, useState } from 'react';
import PianoRoll from './PianoRoll';
import { startPracticeAudio } from '../lib/practiceAudio';
import styles from '../styles/practice.module.css';

function formatTime(milliseconds) {
  const seconds = Math.floor(milliseconds / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function RollStatus({ loading, children }) {
  return (
    <div className={`${styles.roll} ${styles.rollPlaceholder}`}>
      <div className={styles.rollStatus} role="status">
        {loading && <span className={styles.spinner} aria-hidden="true" />}
        {children}
      </div>
    </div>
  );
}

export function PracticePlayerLoading() {
  return (
    <section className={styles.player} aria-label="Piano practice player">
      <div className={styles.track} aria-hidden="true">
        <span className={styles.placeholderDate} />
      </div>
      <RollStatus loading>Loading practice sessions…</RollStatus>
      <div className={styles.controls} aria-hidden="true">
        <div className={styles.transport}>
          <button className={styles.play} type="button" disabled>Play</button>
          <button type="button" disabled>Next session <span>→</span></button>
        </div>
        <div className={styles.timeline}>
          <span className={styles.placeholderScrubber} />
          <span className={styles.time}>0:00 / --:--</span>
        </div>
      </div>
    </section>
  );
}

export default function PracticePlayer({ clips, initialClip }) {
  const [currentIndex, setCurrentIndex] = useState(initialClip);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isStartingAudio, setIsStartingAudio] = useState(false);
  const [audioUnavailable, setAudioUnavailable] = useState(false);
  const [loadedSessions, setLoadedSessions] = useState(() => new Map());
  const [failedSessionId, setFailedSessionId] = useState(null);
  const { id, duration, startLabel } = clips[currentIndex];
  const session = loadedSessions.get(id);
  const audioContextRef = useRef(null);
  const playbackRef = useRef(null);
  const playRequestRef = useRef(0);
  const currentTimeRef = useRef(0);

  const updateCurrentTime = useCallback((time) => {
    currentTimeRef.current = time;
    setCurrentTime(time);
  }, []);

  useEffect(() => {
    if (session) return;

    const request = new AbortController();
    async function loadSession() {
      try {
        const response = await fetch(`/api/piano-practice-test/${id}`, {
          signal: request.signal,
        });
        if (!response.ok) throw new Error('Unable to load practice');
        const session = await response.json();
        if (!request.signal.aborted) {
          setLoadedSessions((previous) => new Map(previous).set(id, session));
        }
      } catch {
        if (!request.signal.aborted) setFailedSessionId(id);
      }
    }
    loadSession();
    return () => request.abort();
  }, [id, session]);

  const stopPlayback = useCallback(() => {
    playbackRef.current?.stop();
    playbackRef.current = null;
  }, []);

  useEffect(() => () => {
    playRequestRef.current += 1;
    stopPlayback();
    audioContextRef.current?.close();
    audioContextRef.current = null;
  }, [stopPlayback]);

  useEffect(() => {
    if (!isPlaying) return;

    let frame;
    function updatePlayhead() {
      const playback = playbackRef.current;
      if (!playback) return;

      const time = playback.getPosition();
      if (time >= duration) {
        updateCurrentTime(duration);
        stopPlayback();
        setIsPlaying(false);
        return;
      }

      updateCurrentTime(time);
      frame = requestAnimationFrame(updatePlayhead);
    }
    frame = requestAnimationFrame(updatePlayhead);
    return () => cancelAnimationFrame(frame);
  }, [isPlaying, duration, stopPlayback, updateCurrentTime]);

  async function handlePlay() {
    if (!session) return;

    const request = ++playRequestRef.current;
    setAudioUnavailable(false);
    setIsStartingAudio(true);
    try {
      if (!audioContextRef.current) audioContextRef.current = new AudioContext();
      await audioContextRef.current.resume();
      if (request !== playRequestRef.current) return;

      if (currentTimeRef.current >= duration) updateCurrentTime(0);
      playbackRef.current = startPracticeAudio(
        audioContextRef.current,
        session.notes,
        currentTimeRef.current
      );
      setIsPlaying(true);
    } catch {
      if (request === playRequestRef.current) setAudioUnavailable(true);
    } finally {
      if (request === playRequestRef.current) setIsStartingAudio(false);
    }
  }

  function handlePause() {
    const playback = playbackRef.current;
    if (playback) updateCurrentTime(Math.min(duration, playback.getPosition()));
    stopPlayback();
    setIsPlaying(false);
  }

  function handleSeek(time) {
    updateCurrentTime(time);
    if (!playbackRef.current) return;

    stopPlayback();
    if (time >= duration) {
      setIsPlaying(false);
    } else {
      playbackRef.current = startPracticeAudio(audioContextRef.current, session.notes, time);
    }
  }

  function handleSeekWithKey(event) {
    const steps = { ArrowLeft: -1000, ArrowDown: -1000, ArrowRight: 1000, ArrowUp: 1000 };
    const step = steps[event.key];
    if (step === undefined) return;

    event.preventDefault();
    const time = Math.max(0, Math.min(duration, currentTimeRef.current + step));
    handleSeek(time);
  }

  function handleNextSession() {
    playRequestRef.current += 1;
    stopPlayback();
    updateCurrentTime(0);
    setIsPlaying(false);
    setAudioUnavailable(false);
    setIsStartingAudio(false);
    setFailedSessionId(null);
    setCurrentIndex((index) => (index + 1) % clips.length);
  }

  const sessionFailedToLoad = failedSessionId === id;
  const sessionStatus = sessionFailedToLoad
    ? 'Couldn’t load this session. Reload the page to try again.'
    : 'Loading session…';
  let playButtonLabel = isPlaying ? 'Pause' : 'Play';
  if (isStartingAudio) playButtonLabel = 'Starting…';

  return (
    <section className={styles.player} aria-label="Piano practice player">
      <div className={styles.track}>{startLabel}</div>
      {session ? (
        <PianoRoll session={session} currentTime={currentTime} />
      ) : (
        <RollStatus loading={!sessionFailedToLoad}>
          {sessionStatus}
        </RollStatus>
      )}
      <div className={styles.controls}>
        <div className={styles.transport}>
          <button
            className={styles.play}
            type="button"
            disabled={isStartingAudio || !session}
            onClick={isPlaying ? handlePause : handlePlay}
          >
            {playButtonLabel}
          </button>
          {clips.length > 1 && (
            <button type="button" onClick={handleNextSession}>
              Next session <span aria-hidden="true">→</span>
            </button>
          )}
        </div>
        <div className={styles.timeline}>
          <input
            type="range"
            aria-label="Playback position"
            aria-valuetext={formatTime(currentTime)}
            min={0}
            max={duration}
            value={Math.round(currentTime)}
            disabled={!session}
            onChange={(event) => handleSeek(Number(event.target.value))}
            onKeyDown={handleSeekWithKey}
          />
          <span className={styles.time}>
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>
        </div>
      </div>
      {audioUnavailable && (
        <p className={styles.status} role="status">Piano audio is unavailable. You can still scrub the roll.</p>
      )}
    </section>
  );
}
