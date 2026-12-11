/**
 * One stage of the game. The maze is stored as text (format: see `map-parser.ts`).
 * The name looks like `Level 1 · Stage 3`.
 */
export interface Level {
  id: number;
  name: string;
  difficulty: string;
  author: string;
  map: string;
}
