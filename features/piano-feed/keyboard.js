export const LOWEST_KEY = 21; // A0
export const HIGHEST_KEY = 108; // C8
export const LEVEL_COUNT = 5;

const NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const BLACK_KEYS = new Set([1, 3, 6, 8, 10]);

let whiteKeyCount = 0;
export const KEYS = Array.from({ length: HIGHEST_KEY - LOWEST_KEY + 1 }, (_, index) => {
  const pitch = LOWEST_KEY + index;
  const isBlack = BLACK_KEYS.has(pitch % 12);
  const name = `${NAMES[pitch % 12]}${Math.floor(pitch / 12) - 1}`;
  // A black key is centered on the edge between its white neighbors.
  const position = isBlack ? whiteKeyCount : whiteKeyCount++;
  return { index, name, isBlack, position };
});

export const WHITE_KEY_COUNT = whiteKeyCount;

// Shades are relative to the month's most-played key. The square root keeps
// lightly used keys visible next to a few heavily used ones.
export function toLevels(pressesByPitch) {
  const most = Math.max(0, ...pressesByPitch.values());
  return KEYS.map(({ index }) => {
    const presses = pressesByPitch.get(LOWEST_KEY + index) ?? 0;
    return presses > 0 ? Math.ceil(Math.sqrt(presses / most) * LEVEL_COUNT) : 0;
  });
}
