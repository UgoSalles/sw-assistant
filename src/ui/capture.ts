import { useSyncExternalStore } from 'react';

export interface Capture { on: boolean; seen: readonly string[] }
let state: Capture = { on: false, seen: [] };
const listeners = new Set<() => void>();

/** Appelé par l'appli Mac pendant la mise à jour : « debut », « ecran » (avec son nom), « fin ». */
export const onCapture = (kind: string, value: string) => {
  if (kind === 'debut') state = { on: true, seen: [] };
  else if (kind === 'ecran') state = { on: true, seen: [...new Set([...state.seen, value])] };
  else state = { ...state, on: false };
  listeners.forEach((f) => f());
};
export const useCapture = () => useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, () => state);
