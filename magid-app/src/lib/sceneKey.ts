import type { ParsedElement } from '@magiden/client-core';

// One key per answer (each answer is a new elements array): <MagidRoot key={sceneKey(elements)}> mounts every scene
// afresh, as it was when the pane was emptied between two scenes, while the old scene stays until the new one is there
// (no blank pane between scenes: client-core keeps `elements` while a command runs).
const sceneKeys = new WeakMap<ParsedElement[], number>();
let lastSceneKey = 0;

export function sceneKey(elements: ParsedElement[]): number {
  let key = sceneKeys.get(elements);
  if (key === undefined) {
    key = ++lastSceneKey;
    sceneKeys.set(elements, key);
  }
  return key;
}
