'use client';

import { VitalSectionView } from '@/app/learn/vital/[section]/vital-section-view';
import { VitalOverviewView } from '@/app/learn/vital/vital-overview-view';
import type { VitalSectionProgress } from '@/lib/learn/vital/load';
import { buildVitalTree, filterVitalTree, sectionSlug, type VitalRow } from '@/lib/learn/vital/tree';

/**
 * Gallery fixtures for Wikipedia's vital articles (learn 0199): the eleven
 * sections with some read, and one section (People, cut down) part way
 * through, searched and not.
 */

const SECTIONS: VitalSectionProgress[] = [
  ['People', 2000, 214],
  ['History', 677, 96],
  ['Geography', 1199, 41],
  ['Arts', 669, 58],
  ['Philosophy and religion', 438, 37],
  ['Everyday life', 469, 12],
  ['Society and social sciences', 921, 77],
  ['Biology and health sciences', 1484, 30],
  ['Physical sciences', 1105, 64],
  ['Technology', 744, 19],
  ['Mathematics', 300, 22],
].map(([name, total, read]) => ({ name: name as string, slug: sectionSlug(name as string), total: total as number, read: read as number }));

const RECENT = [
  { id: 'r1', title: 'Ibn Khaldun', section: 'People > Historians', readAt: '2026-12-10T21:04:00Z' },
  { id: 'r2', title: 'Treaty of Westphalia', section: 'History > Early modern', readAt: '2026-12-10T20:41:00Z' },
  { id: 'r3', title: 'Plate tectonics', section: 'Physical sciences > Earth science', readAt: '2026-12-09T18:12:00Z' },
  { id: 'r4', title: 'Fugue', section: 'Arts > Music > Forms', readAt: '2026-12-08T07:55:00Z' },
];

let order = 0;
function rows(section: string, titles: string[], core: string[] = []): VitalRow[] {
  return titles.map((title) => ({
    id: `${section}/${title}`,
    title,
    level: core.includes(title) ? 3 : 4,
    section: `People > ${section}`,
    order: (order += 1),
  }));
}

const PEOPLE: VitalRow[] = [
  ...rows('Writers > Ancient', ['Homer', 'Sappho', 'Aeschylus', 'Sophocles', 'Euripides', 'Virgil', 'Ovid', 'Kālidāsa'], ['Homer', 'Virgil']),
  ...rows('Writers > Medieval', ['Dante Alighieri', 'Geoffrey Chaucer', 'Murasaki Shikibu', 'Rumi', 'Hafez', 'Li Bai', 'Du Fu'], ['Dante Alighieri', 'Murasaki Shikibu']),
  ...rows('Writers > Early modern', ['William Shakespeare', 'Miguel de Cervantes', 'Molière', 'John Milton', 'Voltaire'], ['William Shakespeare', 'Miguel de Cervantes']),
  ...rows('Philosophers', ['Confucius', 'Laozi', 'Socrates', 'Plato', 'Aristotle', 'Immanuel Kant', 'David Hume', 'Friedrich Nietzsche', 'Simone de Beauvoir'], ['Confucius', 'Plato', 'Aristotle', 'Immanuel Kant']),
  ...rows('Scientists > Physicists', ['Isaac Newton', 'Michael Faraday', 'James Clerk Maxwell', 'Albert Einstein', 'Marie Curie', 'Niels Bohr'], ['Isaac Newton', 'Albert Einstein']),
  ...rows('Explorers', ['Zheng He', 'Ibn Battuta', 'Christopher Columbus', 'Ferdinand Magellan', 'James Cook', 'Roald Amundsen'], ['Christopher Columbus']),
];

const READ = new Set(
  ['Homer', 'Sappho', 'Virgil', 'Dante Alighieri', 'William Shakespeare', 'Socrates', 'Plato', 'Aristotle', 'Isaac Newton', 'Albert Einstein', 'Ibn Battuta'].map(
    (title) => PEOPLE.find((row) => row.title === title)!.id,
  ),
);

const TREE = buildVitalTree('People', PEOPLE, READ);

export function VitalOverviewSurface() {
  return <VitalOverviewView sections={SECTIONS} recent={RECENT} />;
}

export function VitalOverviewEmptySurface() {
  return <VitalOverviewView sections={[]} recent={[]} />;
}

export function VitalSectionSurface() {
  return <VitalSectionView name="People" tree={TREE} total={TREE.total} initialRead={[...READ]} search="" />;
}

export function VitalSectionSearchedSurface() {
  return (
    <VitalSectionView
      name="People"
      tree={filterVitalTree(TREE, 'writers')}
      total={TREE.total}
      initialRead={[...READ]}
      search="writers"
    />
  );
}
