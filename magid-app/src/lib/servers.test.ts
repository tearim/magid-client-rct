import { describe, it, expect } from 'vitest';
import { parseServerAddress, serverLabel, serversByName } from './servers';

const server = (url: string, name?: string) => ({ url, ...(name ? { name } : {}), stories: [] });

describe('serversByName', () => {
  it('sorts by name whatever the case, and numbers by value', () => {
    const sorted = serversByName([server('http://a', 'Magid 10'), server('http://b', 'oasis'), server('http://c', 'Magid 2'),
      server('http://d', 'Lantern')]);

    expect(sorted.map(serverLabel)).toEqual(['Lantern', 'Magid 2', 'Magid 10', 'oasis']);
  });

  it('sorts a server without a name by its host, and servers of one name by address', () => {
    const sorted = serversByName([server('http://z.test', 'Magid'), server('http://harbour.test:8090'), server('http://a.test', 'Magid')]);

    expect(sorted.map((s) => s.url)).toEqual(['http://harbour.test:8090', 'http://a.test', 'http://z.test']);
  });

  it('leaves the list it was given as it is', () => {
    const given = [server('http://b', 'B'), server('http://a', 'A')];
    serversByName(given);

    expect(given.map(serverLabel)).toEqual(['B', 'A']);
  });
});

describe('parseServerAddress', () => {
  it.each([
    ['  http://localhost:8090/ ', 'http://localhost:8090'],
    ['HTTPS://Stories.Test/magid/', 'https://stories.test/magid'],
    ['/magid', '/magid'],
  ])('takes %j as %j', (typed, address) => {
    expect(parseServerAddress(typed)).toBe(address);
  });

  it.each(['', 'localhost:8090', 'stories.test', 'ftp://stories.test', 'javascript:alert(1)', 'http://', '//stories.test'])(
    'refuses %j', (typed) => {
      expect(parseServerAddress(typed)).toBeNull();
    });
});
