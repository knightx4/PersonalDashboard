import { describe, expect, it } from 'vitest';
import { articleIds, buildVitalTree, filterVitalTree, readIn, sectionSlug, wikipediaUrl, type VitalRow } from './tree';

const rows: VitalRow[] = [
  { id: 'c', title: 'Sappho', level: 4, section: 'People > Writers > Ancient', order: 3 },
  { id: 'a', title: 'Homer', level: 3, section: 'People > Writers > Ancient', order: 1 },
  { id: 'd', title: 'Plato', level: 3, section: 'People > Philosophers', order: 5 },
  { id: 'b', title: 'Writing', level: 4, section: 'People > Writers', order: 2 },
  { id: 'e', title: 'Unordered', level: 4, section: 'People > Writers > Ancient', order: null },
];

describe('buildVitalTree', () => {
  it('nests by heading in list order and counts what is read through every level', () => {
    const tree = buildVitalTree('People', rows, new Set(['a', 'd']));
    expect(tree.children.map((g) => g.name)).toEqual(['Writers', 'Philosophers']);
    const writers = tree.children[0];
    expect(writers.articles.map((a) => a.title)).toEqual(['Writing']);
    expect(writers.children[0].articles.map((a) => a.title)).toEqual(['Homer', 'Sappho', 'Unordered']);
    expect(writers.children[0].articles[0]).toMatchObject({ core: true, read: true });
    expect([tree.total, tree.read]).toEqual([5, 2]);
    expect([writers.total, writers.read]).toEqual([4, 1]);
    expect(articleIds(writers).sort()).toEqual(['a', 'b', 'c', 'e']);
    expect(readIn(writers, new Set(['b', 'c', 'd']))).toBe(2);
  });

  it('keeps matching titles and the headings above them when searched', () => {
    const tree = buildVitalTree('People', rows, new Set());
    const found = filterVitalTree(tree, 'sapp');
    expect(found?.total).toBe(1);
    expect(found?.children[0].children[0].articles.map((a) => a.title)).toEqual(['Sappho']);
    expect(filterVitalTree(tree, 'philosoph')?.children[0].articles.map((a) => a.title)).toEqual(['Plato']);
    expect(filterVitalTree(tree, 'zzz')).toBeNull();
  });
});

describe('addresses', () => {
  it('slugs a section and links an article', () => {
    expect(sectionSlug('Biology and health sciences')).toBe('biology-and-health-sciences');
    expect(wikipediaUrl('AC/DC')).toBe('https://en.wikipedia.org/wiki/AC%2FDC');
    expect(wikipediaUrl('Leonardo da Vinci')).toBe('https://en.wikipedia.org/wiki/Leonardo_da_Vinci');
  });
});
