import { planCrafts, type Context, type Craft } from '../engine/craft';

export type CraftAnswer = { done: number } | { crafts: Craft[] } | { error: string };

self.onmessage = ({ data }: MessageEvent<Context[]>) => {
  try {
    self.postMessage({ crafts: planCrafts(data, (done) => self.postMessage({ done } satisfies CraftAnswer)).slice(0, 30) } satisfies CraftAnswer);
  } catch (error) {
    self.postMessage({ error: (error as Error).message } satisfies CraftAnswer);
  }
};
