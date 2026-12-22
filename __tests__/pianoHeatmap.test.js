import { render, screen } from '@testing-library/react';
import KeyboardHeatmap from '../features/piano-heatmap/KeyboardHeatmap';
import { KEYS, WHITE_KEY_COUNT, toLevels } from '../features/piano-heatmap/keyboard';

describe('piano heatmap', () => {
  it('lays out a standard 88-key piano', () => {
    expect(KEYS).toHaveLength(88);
    expect(WHITE_KEY_COUNT).toBe(52);
    expect(KEYS[0].name).toBe('A0');
    expect(KEYS[39].name).toBe('C4');
    expect(KEYS[87].name).toBe('C8');
  });

  it('shades keys relative to the most-played key', () => {
    const levels = toLevels(new Map([[60, 1000], [62, 250], [64, 1]]));
    expect([levels[39], levels[41], levels[43], levels[44]]).toEqual([5, 3, 1, 0]);
  });

  it('handles no notes', () => {
    expect(toLevels(new Map()).every((level) => level === 0)).toBe(true);
  });

  it('names the period and its most-played keys', () => {
    render(<KeyboardHeatmap lastDay="2026-12-20" levels={toLevels(new Map([[60, 1000], [62, 10]]))} />);
    expect(screen.getByText('30 days through December 20')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Most played: C4\./ })).toBeInTheDocument();
    expect(screen.getByText('D4: rarely')).toBeInTheDocument();
  });
});
