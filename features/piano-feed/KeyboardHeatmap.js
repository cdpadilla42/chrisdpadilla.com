import { KEYS, LEVEL_COUNT, WHITE_KEY_COUNT } from './keyboard';
import styles from './pianoFeed.module.css';

const KEY_WIDTH = 10;
const WIDTH = WHITE_KEY_COUNT * KEY_WIDTH;
const HEIGHT = 100;
const BLACK_KEY_WIDTH = 6.4;
const LEVEL_NAMES = ['not played', 'rarely', 'a little', 'sometimes', 'often', 'most played'];

// Black keys overlap white ones, so they are drawn last.
const DRAWING_ORDER = [...KEYS.filter((key) => !key.isBlack), ...KEYS.filter((key) => key.isBlack)];
const OCTAVES = KEYS.filter(({ name }) => /^C\d$/.test(name));

function monthLabel(month) {
  return new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function Key({ name, isBlack, position, level }) {
  const x = position * KEY_WIDTH;
  const box = isBlack
    ? { x: x - BLACK_KEY_WIDTH / 2, width: BLACK_KEY_WIDTH, height: HEIGHT * 0.62 }
    : { x: x + 0.5, width: KEY_WIDTH - 1, height: HEIGHT };
  const color = level ? styles[`level${level}`] : styles[isBlack ? 'blackKey' : 'whiteKey'];
  return (
    <rect className={`${styles.key} ${color}`} y={0} {...box}>
      <title>{`${name}: ${LEVEL_NAMES[level]}`}</title>
    </rect>
  );
}

export function Legend() {
  return (
    <div className={styles.legend}>
      <span>Rarely</span>
      {Array.from({ length: LEVEL_COUNT }, (_, index) => (
        <span key={index} className={`${styles.swatch} ${styles[`level${index + 1}`]}`} />
      ))}
      <span>Most played</span>
    </div>
  );
}

export default function KeyboardHeatmap({ month, levels }) {
  const label = monthLabel(month);
  const favorites = KEYS.filter(({ index }) => levels[index] === LEVEL_COUNT).map(({ name }) => name);

  return (
    <figure className={styles.month}>
      <h3>{label}</h3>
      <svg
        className={styles.keyboard}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={`Piano keys played in ${label}. Most played: ${favorites.join(', ')}.`}
      >
        {DRAWING_ORDER.map((key) => <Key key={key.name} {...key} level={levels[key.index]} />)}
      </svg>
      <div className={styles.octaves} aria-hidden="true">
        {OCTAVES.map(({ name, position }) => (
          <span key={name} style={{ left: `${((position + 0.5) / WHITE_KEY_COUNT) * 100}%` }}>{name}</span>
        ))}
      </div>
    </figure>
  );
}
