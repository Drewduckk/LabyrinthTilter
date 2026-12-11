import type { Level } from '../models/level.model';

export interface LevelGroup {
  name: string;
  difficulty: string;
  /** The stages of this level, sorted by stage number. */
  levels: Level[];
}

/** Level names look like `Level 1 · Stage 3`. */
const NAME_PATTERN = /^(.*?)\s*·\s*Stage\s*(\d+)$/i;

function groupName(level: Level): string {
  return NAME_PATTERN.exec(level.name.trim())?.[1] ?? level.name.trim();
}

export function stageNumber(level: Level): number {
  return Number(NAME_PATTERN.exec(level.name.trim())?.[2] ?? 1);
}

/** Groups the stages by level: "Level 1", "Level 2", ... */
export function groupLevels(levels: Level[]): LevelGroup[] {
  const sorted = [...levels].sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true }));
  const groups = new Map<string, LevelGroup>();

  for (const level of sorted) {
    const name = groupName(level);
    const group = groups.get(name) ?? { name, difficulty: level.difficulty, levels: [] };
    group.levels.push(level);
    groups.set(name, group);
  }
  return [...groups.values()];
}

/** The stage after `current` in the same level, if there is one. */
export function nextStage(levels: Level[], current: Level): Level | undefined {
  const stages = groupLevels(levels).find((group) => group.name === groupName(current))?.levels ?? [];
  return stages[stages.findIndex((level) => level.id === current.id) + 1];
}
