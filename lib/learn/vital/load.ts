import 'server-only';

import type { LearnSupabaseClient } from '@/lib/learn/db/schema-name';
import { SEPARATOR, sectionSlug, type VitalRow } from './tree';

/**
 * Reading the Level 4 vital articles and the person's marks (learn 0199).
 * Row-level security keeps vital_reads to the signed-in person; the article
 * list is shared reference data.
 */

/** PostgREST hands back at most a thousand rows a request. */
const PAGE = 1000;

export type VitalSectionProgress = { name: string; slug: string; total: number; read: number };

/** Read and total per section, in the list's order. */
export async function loadVitalProgress(learn: LearnSupabaseClient): Promise<VitalSectionProgress[]> {
  const { data, error } = await learn.rpc('vital_progress');
  if (error) throw new Error(`Reading vital articles progress failed: ${error.message}`);
  return ((data ?? []) as { section: string; total: number; read: number }[]).map((row) => ({
    name: row.section,
    slug: sectionSlug(row.section),
    total: row.total,
    read: row.read,
  }));
}

type ListRow = {
  section: string;
  ord: number | null;
  area_check_articles: { id: string; title: string; level: number } | { id: string; title: string; level: number }[] | null;
};

/** The embedded article, which PostgREST gives as an object for a one-to-one key. */
function one<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

/** Every article filed under one section (learn.vital_list, learn 0201). */
export async function loadVitalSection(learn: LearnSupabaseClient, name: string): Promise<VitalRow[]> {
  const rows: VitalRow[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await learn
      .from('vital_list')
      .select('section, ord, area_check_articles(id, title, level)')
      .like('section', `${escapeLike(name)}%`)
      .order('ord', { ascending: true, nullsFirst: false })
      .order('article_id')
      .range(from, from + PAGE - 1);
    if (error) throw new Error(`Reading the ${name} vital articles failed: ${error.message}`);
    const page = (data ?? []) as unknown as ListRow[];
    for (const row of page) {
      // The pattern also catches a section whose name starts with this one's.
      if (row.section !== name && !row.section.startsWith(`${name}${SEPARATOR}`)) continue;
      const article = one(row.area_check_articles);
      if (!article) continue;
      rows.push({ id: article.id, title: article.title, level: article.level, section: row.section, order: row.ord });
    }
    if (page.length < PAGE) return rows;
  }
}

/** The ids of every vital article the person has marked read. */
export async function loadVitalReads(learn: LearnSupabaseClient): Promise<Set<string>> {
  const ids = new Set<string>();
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await learn
      .from('vital_reads')
      .select('article_id')
      .order('article_id')
      .range(from, from + PAGE - 1);
    if (error) throw new Error(`Reading your vital articles marks failed: ${error.message}`);
    const page = (data ?? []) as { article_id: string }[];
    for (const row of page) ids.add(row.article_id);
    if (page.length < PAGE) return ids;
  }
}

export type RecentVitalRead = { id: string; title: string; section: string; readAt: string };

/** The last few articles marked read, newest first. */
export async function loadRecentVitalReads(learn: LearnSupabaseClient, limit = 6): Promise<RecentVitalRead[]> {
  const { data, error } = await learn
    .from('vital_reads')
    .select('read_at, area_check_articles(id, title, vital_list(section))')
    .order('read_at', { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Reading your recent vital articles failed: ${error.message}`);
  const out: RecentVitalRead[] = [];
  for (const row of (data ?? []) as unknown as {
    read_at: string;
    area_check_articles: {
      id: string;
      title: string;
      vital_list: { section: string } | { section: string }[] | null;
    } | null;
  }[]) {
    const article = row.area_check_articles;
    if (!article) continue;
    const place = one(article.vital_list);
    out.push({ id: article.id, title: article.title, section: place?.section ?? '', readAt: row.read_at });
  }
  return out;
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (c) => `\\${c}`);
}
