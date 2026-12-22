import { useCallback, useEffect, useMemo, useRef } from 'react';
import styles from '../styles/practice.module.css';

const SECONDS_VISIBLE = 10;
const BLACK_KEYS = [1, 3, 6, 8, 10];

export default function PianoRoll({ session, currentTime }) {
  const canvasRef = useRef(null);
  const currentTimeRef = useRef(currentTime);
  currentTimeRef.current = currentTime;

  const [lowestPitch, highestPitch] = useMemo(() => {
    let lowestNote = 127;
    let highestNote = 0;
    for (const { pitch } of session.notes) {
      lowestNote = Math.min(lowestNote, pitch);
      highestNote = Math.max(highestNote, pitch);
    }
    return [Math.max(0, lowestNote - 2), Math.min(127, highestNote + 2)];
  }, [session]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;

    const pixelRatio = window.devicePixelRatio || 1;
    const pixelWidth = Math.round(width * pixelRatio);
    const pixelHeight = Math.round(height * pixelRatio);
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    const context = canvas.getContext('2d');
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    const keyWidth = 40;
    const playheadX = keyWidth + (width - keyWidth) * 0.18;
    const pixelsPerMs = (width - keyWidth) / (SECONDS_VISIBLE * 1000);
    const time = currentTimeRef.current;
    const rowHeight = height / (highestPitch - lowestPitch + 1);
    const timeToX = (noteTime) => playheadX + (noteTime - time) * pixelsPerMs;
    const pitchToY = (pitch) => (highestPitch - pitch) * rowHeight;

    context.fillStyle = '#101c25';
    context.fillRect(0, 0, width, height);
    for (let pitch = lowestPitch; pitch <= highestPitch; pitch++) {
      const isBlack = BLACK_KEYS.includes(pitch % 12);
      const y = pitchToY(pitch);
      const keyHeight = Math.max(0, rowHeight - 0.55);
      context.fillStyle = isBlack ? '#15232d' : '#1c2d38';
      context.fillRect(keyWidth, y, width - keyWidth, keyHeight);
      context.fillStyle = isBlack ? '#416070' : '#a4b7ba';
      context.fillRect(0, y, isBlack ? keyWidth * 0.73 : keyWidth, keyHeight);
      if (pitch % 12 === 0) {
        const labelY = Math.min(height - 6, Math.max(6, y + rowHeight / 2));
        context.fillStyle = '#15262d';
        context.font = '9px system-ui';
        context.textBaseline = 'middle';
        context.fillText(`C${pitch / 12 - 1}`, 5, labelY);
      }
    }

    const visibleFrom = time + (keyWidth - playheadX) / pixelsPerMs;
    const visibleUntil = time + (width - playheadX) / pixelsPerMs;
    const firstGridTime = Math.max(0, Math.ceil(visibleFrom / 1000) * 1000);
    const lastGridTime = Math.min(visibleUntil, session.duration);
    context.strokeStyle = '#ffffff1d';
    context.beginPath();
    for (let gridTime = firstGridTime; gridTime <= lastGridTime; gridTime += 1000) {
      const x = timeToX(gridTime);
      context.moveTo(x, 0);
      context.lineTo(x, height);
    }
    context.stroke();

    context.save();
    context.beginPath();
    context.rect(keyWidth, 0, width - keyWidth, height);
    context.clip();
    for (const { pitch, velocity, start, release, end } of session.notes) {
      if (start > visibleUntil) break;
      if (end < visibleFrom) continue;

      const y = pitchToY(pitch) + 0.75;
      const noteHeight = Math.max(2, rowHeight - 1.5);
      const startX = timeToX(start);
      const releaseX = timeToX(release);
      const active = start <= time && time < end;
      if (end > release) {
        context.fillStyle = active ? '#edbc685c' : '#72cfba4a';
        context.fillRect(releaseX, y, timeToX(end) - releaseX, noteHeight);
      }
      context.fillStyle = active ? '#f9c777' : `rgba(115, 224, 203, ${0.42 + velocity / 235})`;
      context.fillRect(startX, y, Math.max(1.6, releaseX - startX), noteHeight);
    }

    context.strokeStyle = '#e2cb947d';
    context.setLineDash([3, 5]);
    for (const cut of session.cuts) {
      const x = timeToX(cut);
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x, height);
      context.stroke();
    }
    context.setLineDash([]);
    context.fillStyle = '#ffcf82';
    context.fillRect(playheadX, 0, 1, height);
    context.restore();
  }, [session, lowestPitch, highestPitch]);

  useEffect(() => {
    const observer = new ResizeObserver(draw);
    observer.observe(canvasRef.current);
    return () => observer.disconnect();
  }, [draw]);

  useEffect(draw, [draw, currentTime]);

  return (
    <canvas
      className={styles.roll}
      ref={canvasRef}
      role="img"
      aria-label="Scrolling piano roll showing pitch, note duration, and sustain"
    />
  );
}
