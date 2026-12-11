import { describe, expect, it } from 'vitest';

import { DEFAULT_LEVELS } from '../data/default-levels';

import { formatTime, isWall, parseMap } from './map-parser';

describe('map-parser', () => {
  it('parses a valid map and locates start and goal', () => {
    const parsed = parseMap(['#####', '#S..#', '#.#.#', '#..G#', '#####'].join('\n'));

    expect(parsed?.rows).toBe(5);
    expect(parsed?.cols).toBe(5);
    expect(parsed?.start).toEqual({ x: 1, y: 1 });
    expect(parsed?.goal).toEqual({ x: 3, y: 3 });
  });

  it('rejects maps with missing markers or ragged rows', () => {
    expect(parseMap('#####\n#...#\n#####')).toBeNull();
    expect(parseMap('#####\n#S.G#\n####')).toBeNull();
    expect(parseMap('#####\n#SSG#\n#####')).toBeNull();
  });

  it('treats everything outside the map as a wall', () => {
    const parsed = parseMap('#####\n#S.G#\n#####');
    expect(parsed).not.toBeNull();
    if (!parsed) {
      return;
    }

    expect(isWall(parsed, -1, 1)).toBe(true);
    expect(isWall(parsed, 0, 1)).toBe(true);
    expect(isWall(parsed, 1, 1)).toBe(false);
  });

  it('can parse all built-in levels', () => {
    expect(DEFAULT_LEVELS).toHaveLength(15);
    for (const level of DEFAULT_LEVELS) {
      expect(parseMap(level.map), level.name).not.toBeNull();
    }
  });

  it('formats times for the leaderboard', () => {
    expect(formatTime(0)).toBe('0.0s');
    expect(formatTime(1234)).toBe('1.2s');
    expect(formatTime(65_400)).toBe('1:05.4');
  });
});
