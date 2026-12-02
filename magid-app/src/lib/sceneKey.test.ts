import { describe, it, expect } from 'vitest';
import type { ParsedElement } from '@magiden/client-core';
import { sceneKey } from './sceneKey';

describe('sceneKey', () => {
  it('gives the same answer the same key', () => {
    const answer: ParsedElement[] = [];
    expect(sceneKey(answer)).toBe(sceneKey(answer));
  });

  it('gives every new answer a new key, even with equal content', () => {
    expect(sceneKey([])).not.toBe(sceneKey([]));
  });
});
