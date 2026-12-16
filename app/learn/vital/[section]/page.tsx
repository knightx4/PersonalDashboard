import { notFound } from 'next/navigation';
import { createLearnClient } from '@/lib/learn/auth/server';
import { loadVitalProgress, loadVitalReads, loadVitalSection } from '@/lib/learn/vital/load';
import { buildVitalTree, filterVitalTree } from '@/lib/learn/vital/tree';
import { VitalSectionView } from './vital-section-view';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const learn = await createLearnClient();
  const found = (await loadVitalProgress(learn)).find((s) => s.slug === section);
  return { title: found ? `${found.name} · Vital articles` : 'Vital articles' };
}

/** One section of the Level 4 list as its headings; vital-section-view.tsx draws it. */
export default async function VitalSectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const [{ section }, { q }] = await Promise.all([params, searchParams]);
  const search = q?.trim() ?? '';
  const learn = await createLearnClient();

  const sections = await loadVitalProgress(learn);
  const found = sections.find((s) => s.slug === section);
  if (!found) notFound();

  const [rows, read] = await Promise.all([loadVitalSection(learn, found.name), loadVitalReads(learn)]);
  const tree = buildVitalTree(found.name, rows, read);
  const shown = filterVitalTree(tree, search);
  const inSection = new Set(rows.map((row) => row.id));

  return (
    <VitalSectionView
      // A new search draws a new tree, and the marks start again from it.
      key={search}
      name={found.name}
      tree={shown}
      total={tree.total}
      initialRead={[...read].filter((id) => inSection.has(id))}
      search={search}
    />
  );
}
