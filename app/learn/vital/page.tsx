import { createLearnClient } from '@/lib/learn/auth/server';
import { loadRecentVitalReads, loadVitalProgress } from '@/lib/learn/vital/load';
import { VitalOverviewView } from './vital-overview-view';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Vital articles' };

/** Wikipedia's Level 4 vital articles by section; vital-overview-view.tsx draws them. */
export default async function VitalArticlesPage() {
  const learn = await createLearnClient();
  const [sections, recent] = await Promise.all([loadVitalProgress(learn), loadRecentVitalReads(learn)]);
  return <VitalOverviewView sections={sections} recent={recent} />;
}
