'use client';

import { useMemo, useState, useTransition } from 'react';
import { CheckCheck, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardSection } from '@/components/ui/card';
import { Group } from '@/components/ui/disclosure';
import { EmptyState } from '@/components/ui/empty-state';
import { Chip } from '@/components/ui/chip';
import { Checkbox } from '@/components/ui/field';
import { Meter } from '@/components/ui/meter';
import { Segmented } from '@/components/ui/segmented';
import { useToast } from '@/components/ui/toast';
import { PageHeader } from '@/components/shell/page-header';
import { PageColumn } from '@/components/shell/page-width';
import { SearchEmpty } from '@/components/shell/search-empty';
import { SearchField } from '@/components/shell/search-field';
import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/money';
import { articleIds, readIn, sectionSlug, wikipediaUrl, type VitalArticle, type VitalGroup } from '@/lib/learn/vital/tree';
import { markVitalRead } from '../actions';
import { vitalSubject } from '../subject';

/**
 * One section of Wikipedia's Level 4 vital articles, as Wikipedia files it:
 * each top-level heading a card, the headings under it folded inside (each
 * fold kept in this browser), and
 * the articles in columns. Ticking an article marks it read; a heading's
 * button marks everything under it, with an undo in the toast.
 *
 * The marks are drawn here first and saved after (markVitalRead), so a tick
 * never waits on the network; a refused save takes it back and says why.
 * Unread hides what is ticked, for working down what is left.
 */

type Show = 'all' | 'unread';

type Marks = {
  read: ReadonlySet<string>;
  show: Show;
  setRead: (ids: string[], read: boolean) => void;
  markGroup: (group: VitalGroup) => void;
};

export function VitalSectionView({
  name,
  tree,
  total,
  initialRead,
  search,
}: {
  name: string;
  /** The section, narrowed to the search; null when the search found nothing. */
  tree: VitalGroup | null;
  /** Articles in the whole section, searched or not. */
  total: number;
  /** The section's articles already marked read. */
  initialRead: string[];
  search: string;
}) {
  const [read, setReadState] = useState<ReadonlySet<string>>(() => new Set(initialRead));
  const [show, setShow] = useState<Show>('all');
  const [, startTransition] = useTransition();
  const toast = useToast();

  const save = (ids: string[], value: boolean, onFail: () => void) => {
    startTransition(async () => {
      const result = await markVitalRead(ids, value).catch(() => ({ ok: false as const, error: 'Could not save that.' }));
      if (!result.ok) {
        onFail();
        toast({ text: result.error });
      }
    });
  };

  const apply = (ids: string[], value: boolean) =>
    setReadState((current) => {
      const next = new Set(current);
      for (const id of ids) {
        if (value) next.add(id);
        else next.delete(id);
      }
      return next;
    });

  const setRead = (ids: string[], value: boolean) => {
    apply(ids, value);
    save(ids, value, () => apply(ids, !value));
  };

  const markGroup = (group: VitalGroup) => {
    const all = articleIds(group);
    const value = all.some((id) => !read.has(id));
    // Only what this press changes, so the undo leaves the rest as it was.
    const changed = all.filter((id) => read.has(id) !== value);
    if (changed.length === 0) return;
    setRead(changed, value);
    toast({
      text: `${formatNumber(changed.length)} in ${group.name} marked ${value ? 'read' : 'unread'}`,
      undo: () => setRead(changed, !value),
    });
  };

  const marks: Marks = { read, show, setRead, markGroup };
  const readCount = read.size;

  const header = (
    <PageHeader
      subject={vitalSubject({ label: name, href: `/learn/vital/${sectionSlug(name)}` })}
      title={name}
      description={`${formatNumber(readCount)} of ${formatNumber(total)} read`}
    />
  );

  return (
    <PageColumn>
      {header}
      <Meter value={readCount} max={total} label={`${readCount} of ${total} read`} track="sunken" minFraction={0.005} moves className="-mt-2 mb-5" />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="min-w-0 max-w-md flex-1">
          <SearchField placeholder={`Search ${name}`} />
        </div>
        <Segmented<Show>
          label="Which articles to show"
          value={show}
          onChange={setShow}
          options={[
            { value: 'all', label: 'All' },
            { value: 'unread', label: 'Unread' },
          ]}
        />
      </div>

      {tree === null ? (
        <SearchEmpty query={search} />
      ) : (
        <div className="space-y-3">
          {tree.articles.length > 0 && (
            <Card padding="standard">
              <Articles articles={tree.articles} marks={marks} />
            </Card>
          )}
          {tree.children.map((group) => (
            <TopGroup key={group.key} group={group} marks={marks} />
          ))}
          {show === 'unread' && readIn(tree, read) === tree.total && (
            <EmptyState
              icon={CheckCheck}
              title="Everything here is read"
              description="Switch to All to see the articles you have marked."
            />
          )}
        </div>
      )}
    </PageColumn>
  );
}

/**
 * A top-level heading: a card of its own, folded by its heading and kept
 * folded in this browser, so a heading worked through can be put away.
 */
function TopGroup({ group, marks }: { group: VitalGroup; marks: Marks }) {
  const done = readIn(group, marks.read);
  if (marks.show === 'unread' && done === group.total) return null;
  return (
    <CardSection
      title={group.name}
      meta={`${done}/${group.total}`}
      fold={`learn.vital.fold.${group.key}`}
      action={
        <>
          <Meter
            value={done}
            max={group.total}
            label={`${group.name}: ${done} of ${group.total} read`}
            minFraction={0.04}
            moves
            className="hidden w-16 sm:block"
          />
          <MarkGroup group={group} done={done} marks={marks} />
        </>
      }
    >
      <GroupBody group={group} marks={marks} />
    </CardSection>
  );
}

function GroupBody({ group, marks }: { group: VitalGroup; marks: Marks }) {
  return (
    <div className="space-y-3">
      {group.articles.length > 0 && <Articles articles={group.articles} marks={marks} />}
      {group.children.map((child) => (
        <SubGroup key={child.key} group={child} marks={marks} />
      ))}
    </div>
  );
}

/** A heading inside a card: folded by its name, with its count on the closed line. */
function SubGroup({ group, marks }: { group: VitalGroup; marks: Marks }) {
  const done = readIn(group, marks.read);
  if (marks.show === 'unread' && done === group.total) return null;
  return (
    <Group
      fold
      remember={`learn.vital.fold.${group.key}`}
      title={
        <>
          {group.name}
          <span className="tabular ml-2 font-normal">
            {done}/{group.total}
          </span>
        </>
      }
      action={<MarkGroup group={group} done={done} marks={marks} />}
    >
      {/* The indent is the grouping; there is a card round it already. */}
      <div className="pl-5">
        <GroupBody group={group} marks={marks} />
      </div>
    </Group>
  );
}

/** Marks everything under a heading read, or unread once it all is. */
function MarkGroup({ group, done, marks }: { group: VitalGroup; done: number; marks: Marks }) {
  return (
    <Button variant="ghost" size="xs" onClick={() => marks.markGroup(group)}>
      {done === group.total ? 'Mark all unread' : 'Mark all read'}
    </Button>
  );
}

/** Articles in columns, each with its box and its link to Wikipedia. */
function Articles({ articles, marks }: { articles: VitalArticle[]; marks: Marks }) {
  const shown = useMemo(
    () => (marks.show === 'unread' ? articles.filter((a) => !marks.read.has(a.id)) : articles),
    [articles, marks.show, marks.read],
  );
  if (shown.length === 0) return null;
  return (
    <ul className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
      {shown.map((article) => {
        const isRead = marks.read.has(article.id);
        return (
          <li key={article.id} className="flex min-h-9 items-center gap-2.5 max-sm:min-h-11">
            <Checkbox
              checked={isRead}
              onChange={(event) => marks.setRead([article.id], event.target.checked)}
              aria-label={`${article.title}: read`}
            />
            <a
              href={wikipediaUrl(article.title)}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                'group/a inline-flex min-w-0 items-center gap-1 text-ui transition-colors duration-quick hover:text-accent',
                isRead ? 'text-ink-muted' : 'text-ink',
              )}
            >
              <span className="truncate">{article.title}</span>
              <ExternalLink
                aria-hidden
                strokeWidth={1.75}
                className="size-3 shrink-0 text-ink-ghost opacity-0 transition-opacity duration-quick group-hover/a:opacity-100"
              />
            </a>
            {article.core && (
              <Chip size="sm" tone="accent" title="One of the thousand Level 3 articles, the core of the list">
                Core
              </Chip>
            )}
          </li>
        );
      })}
    </ul>
  );
}
