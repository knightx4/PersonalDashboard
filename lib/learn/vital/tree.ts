/**
 * Wikipedia's Level 4 vital articles as the Vital articles pages draw them
 * (learn 0199): eleven sections, each a tree of the headings Wikipedia files
 * its articles under, with how many of each are read.
 *
 * Pure, so the shape is tested without a database. lib/learn/vital/load.ts
 * reads the rows.
 */

export type VitalRow = {
  id: string;
  title: string;
  /** 3 for the thousand Level 3 articles, which the pages mark as core. */
  level: number;
  /** "People > Writers > Ancient": the section first, then its headings. */
  section: string;
  /** Position on the list; null until the list has been read once. */
  order: number | null;
};

export type VitalArticle = { id: string; title: string; core: boolean; read: boolean };

export type VitalGroup = {
  /** The heading as Wikipedia gives it; the section's name at the root. */
  name: string;
  /** Unique within a section, for keys and anchors. */
  key: string;
  /** The articles filed directly under this heading, in list order. */
  articles: VitalArticle[];
  children: VitalGroup[];
  /** Counted through every heading below this one. */
  total: number;
  read: number;
};

export const SEPARATOR = ' > ';

/** A section's address: "Biology and health sciences" is biology-and-health-sciences. */
export function sectionSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
}

/** The article on English Wikipedia. */
export function wikipediaUrl(title: string): string {
  return `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`;
}

function byListOrder(a: VitalRow, b: VitalRow): number {
  const ao = a.order ?? Number.MAX_SAFE_INTEGER;
  const bo = b.order ?? Number.MAX_SAFE_INTEGER;
  return ao - bo || a.title.localeCompare(b.title);
}

/**
 * One section's rows as a tree under its name. Headings keep the order their
 * first article has on the list, so the tree reads top to bottom as the
 * Wikipedia page does.
 */
export function buildVitalTree(sectionName: string, rows: VitalRow[], read: ReadonlySet<string>): VitalGroup {
  const root: VitalGroup = { name: sectionName, key: sectionSlug(sectionName), articles: [], children: [], total: 0, read: 0 };
  const index = new Map<string, VitalGroup>();

  for (const row of [...rows].sort(byListOrder)) {
    const parts = row.section.split(SEPARATOR).map((part) => part.trim()).filter(Boolean);
    // The first part is the section itself.
    const path = parts[0]?.toLowerCase() === sectionName.toLowerCase() ? parts.slice(1) : parts;

    let group = root;
    let key = root.key;
    for (const name of path) {
      key = `${key}/${sectionSlug(name)}`;
      let child = index.get(key);
      if (!child) {
        child = { name, key, articles: [], children: [], total: 0, read: 0 };
        index.set(key, child);
        group.children.push(child);
      }
      group = child;
    }
    group.articles.push({ id: row.id, title: row.title, core: row.level === 3, read: read.has(row.id) });
  }

  count(root);
  return root;
}

function count(group: VitalGroup): void {
  group.total = group.articles.length;
  group.read = group.articles.filter((a) => a.read).length;
  for (const child of group.children) {
    count(child);
    group.total += child.total;
    group.read += child.read;
  }
}

/** Every article id in a group and the headings below it. */
export function articleIds(group: VitalGroup): string[] {
  return [...group.articles.map((a) => a.id), ...group.children.flatMap(articleIds)];
}

/** How many of a group's articles are in `read`, through every heading below it. */
export function readIn(group: VitalGroup, read: ReadonlySet<string>): number {
  let n = 0;
  for (const article of group.articles) if (read.has(article.id)) n += 1;
  for (const child of group.children) n += readIn(child, read);
  return n;
}

/**
 * The group with only the articles whose title holds `query`, and only the
 * headings that still hold one; a heading whose own name matches keeps all of
 * its articles. Null when nothing is left. Counts are of what is kept.
 */
export function filterVitalTree(group: VitalGroup, query: string): VitalGroup | null {
  const q = query.trim().toLowerCase();
  if (!q) return group;
  if (group.name.toLowerCase().includes(q)) return group;
  const articles = group.articles.filter((a) => a.title.toLowerCase().includes(q));
  const children = group.children
    .map((child) => filterVitalTree(child, q))
    .filter((child): child is VitalGroup => child !== null);
  if (articles.length === 0 && children.length === 0) return null;
  const kept = { ...group, articles, children, total: 0, read: 0 };
  count(kept);
  return kept;
}
