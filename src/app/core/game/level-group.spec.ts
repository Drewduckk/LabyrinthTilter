import { describe, expect, it } from 'vitest';

import { DEFAULT_LEVELS } from '../data/default-levels';

import { groupLevels, nextStage, stageNumber } from './level-group';

describe('level-group', () => {
  it('groups the 15 built-in levels into 3 levels with 5 stages', () => {
    const groups = groupLevels(DEFAULT_LEVELS);

    expect(groups.map((group) => group.name)).toEqual(['Level 1', 'Level 2', 'Level 3']);
    for (const group of groups) {
      expect(group.levels.map(stageNumber)).toEqual([1, 2, 3, 4, 5]);
    }
  });

  it('finds the next stage inside the same level', () => {
    const [stage1, stage2] = groupLevels(DEFAULT_LEVELS)[0].levels;
    const lastOfLevel1 = groupLevels(DEFAULT_LEVELS)[0].levels[4];

    expect(nextStage(DEFAULT_LEVELS, stage1)).toBe(stage2);
    expect(nextStage(DEFAULT_LEVELS, lastOfLevel1)).toBeUndefined();
  });
});
