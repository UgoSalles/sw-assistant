import type { Options, Target } from '../engine/optimizer';
import { checkTeam, type Check } from '../engine/verdict';
import type { Rune } from '../import/account';

/** Une ou plusieurs équipes, calculées l'une après l'autre. */
export interface Job { teams: { targets: Target[]; options: Options }[]; runes: Rune[] }
export type Answer = { index: number; check: Check; last: boolean } | { error: string };

self.onmessage = ({ data }: MessageEvent<Job>) => {
  try {
    data.teams.forEach(({ targets, options }, index) => self.postMessage({ index, check: checkTeam(targets, data.runes, options), last: index === data.teams.length - 1 } satisfies Answer));
  } catch (error) {
    self.postMessage({ error: (error as Error).message } satisfies Answer);
  }
};
