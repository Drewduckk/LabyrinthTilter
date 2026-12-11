/**
 * Map format: one text line per row.
 *   # = wall, . = floor, S = start (exactly one), G = goal (exactly one)
 * All rows must have the same length.
 */
export interface MapPoint {
  x: number;
  y: number;
}

export interface ParsedMap {
  rows: number;
  cols: number;
  cells: string[][];
  start: MapPoint;
  goal: MapPoint;
}

/** Returns null if the map is not valid. */
export function parseMap(map: string): ParsedMap | null {
  const lines = map.split(/\r?\n/).filter((line) => line.trim().length > 0);
  const cols = lines[0]?.length ?? 0;
  if (lines.length < 3 || cols < 3) {
    return null;
  }

  const cells: string[][] = [];
  let start: MapPoint | null = null;
  let goal: MapPoint | null = null;

  for (let y = 0; y < lines.length; y++) {
    if (lines[y].length !== cols) {
      return null;
    }

    const row: string[] = [];
    for (let x = 0; x < cols; x++) {
      const cell = lines[y][x];
      if (cell === 'S' && !start) {
        start = { x, y };
        row.push('.');
      } else if (cell === 'G' && !goal) {
        goal = { x, y };
        row.push('.');
      } else if (cell === '#' || cell === '.') {
        row.push(cell);
      } else {
        return null;
      }
    }
    cells.push(row);
  }

  return start && goal ? { rows: cells.length, cols, cells, start, goal } : null;
}

/** Everything outside of the map counts as a wall. */
export function isWall(map: ParsedMap, x: number, y: number): boolean {
  return map.cells[y]?.[x] !== '.';
}

export function formatTime(timeMs: number): string {
  const safe = Math.max(0, Math.round(timeMs));
  const minutes = Math.floor(safe / 60000);
  const seconds = Math.floor((safe % 60000) / 1000);
  const tenths = Math.floor((safe % 1000) / 100);

  return minutes > 0 ? `${minutes}:${seconds.toString().padStart(2, '0')}.${tenths}` : `${seconds}.${tenths}s`;
}
