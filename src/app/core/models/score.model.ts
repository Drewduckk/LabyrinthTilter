/** The best time of the player for one stage. A negative id means "saved only on this phone". */
export interface Score {
  id: number;
  level_id: number;
  player_name: string;
  time_ms: number;
  device: string;
}
