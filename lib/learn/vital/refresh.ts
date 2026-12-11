import 'server-only';

import type { LearnSupabaseClient } from '@/lib/learn/db/schema-name';
import { fetchLevel4, IMPORT_BUDGET_MS, livePorts, politeGetter, type ImportPorts } from '@/lib/learn/areas/topic-import';

/**
 * Reading Wikipedia's Level 4 list again for the Vital articles pages
 * (learn 0199, 0201): the list is replaced whole in learn.vital_list. Only the list pages: no redirects and no embeddings, which
 * are the topic import's and stay paused with it (learn 0196). fetchLevel4
 * refuses a parse that comes out short, so a broken read never clears the
 * list.
 */
export type VitalRefreshSummary = { listed: number; added: number; kept: number };

export async function refreshVitalList(
  learn: LearnSupabaseClient,
  ports: ImportPorts = livePorts,
): Promise<VitalRefreshSummary> {
  const get = politeGetter(ports, ports.now() + IMPORT_BUDGET_MS);
  const articles = await fetchLevel4(get);
  const { data, error } = await learn.rpc('set_vital_list', { p_articles: articles });
  if (error) throw new Error(`Writing the Level 4 list failed: ${error.message}`);
  const row = (Array.isArray(data) ? data[0] : data) as VitalRefreshSummary | undefined;
  return row ?? { listed: articles.length, added: 0, kept: 0 };
}
