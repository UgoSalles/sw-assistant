import { optimizeTeam, type Build, type Options, type Target } from '../engine/optimizer';
import type { Rune } from '../import/account';

export interface Job { targets: Target[]; runes: Rune[]; options: Options }
export type Answer = { builds: (Build | null)[] } | { error: string };

self.onmessage = ({ data }: MessageEvent<Job>) => {
  try {
    self.postMessage({ builds: optimizeTeam(data.targets, data.runes, data.options) } satisfies Answer);
  } catch (error) {
    self.postMessage({ error: (error as Error).message } satisfies Answer);
  }
};
