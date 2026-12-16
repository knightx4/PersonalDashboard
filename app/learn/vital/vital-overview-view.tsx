import { ExternalLink, Library } from 'lucide-react';
import Link from '@/components/ui/link';
import { Card, cardVariants } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Meter } from '@/components/ui/meter';
import { SectionHeading } from '@/components/ui/section-heading';
import { PageHeader } from '@/components/shell/page-header';
import { PageColumn } from '@/components/shell/page-width';
import type { RecentVitalRead, VitalSectionProgress } from '@/lib/learn/vital/load';
import { formatNumber } from '@/lib/money';
import { SEPARATOR, wikipediaUrl } from '@/lib/learn/vital/tree';
import { cn } from '@/lib/cn';
import { vitalSubject } from './subject';

/**
 * Wikipedia's Level 4 vital articles (learn 0199): the ten thousand articles
 * Wikipedia's editors judge most worth having, as a reading list for general
 * knowledge. This page is the eleven sections and how far through each you
 * are; each opens on its own page, where articles are marked read.
 */
export function VitalOverviewView({
  sections,
  recent,
}: {
  sections: VitalSectionProgress[];
  recent: RecentVitalRead[];
}) {
  const total = sections.reduce((n, s) => n + s.total, 0);
  const read = sections.reduce((n, s) => n + s.read, 0);

  const header = (
    <PageHeader
      subject={vitalSubject()}
      title="Vital articles"
      description="Wikipedia's Level 4 list: ten thousand articles that between them cover what a well-read person knows, filed by subject."
    />
  );

  if (sections.length === 0) {
    return (
      <PageColumn>
        {header}
        <EmptyState
          icon={Library}
          title="The list has not been read yet"
          description="The Level 4 list is read from Wikipedia once a week. It will be here within the hour."
        />
      </PageColumn>
    );
  }

  return (
    <PageColumn>
      {header}

      <Card padding="standard" className="mb-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p className="text-body text-ink">
            <span className="tabular font-display text-title font-semibold tracking-tight">
              {formatNumber(read)}
            </span>{' '}
            <span className="text-ink-muted">of {formatNumber(total)} read</span>
          </p>
          <p className="tabular text-small text-ink-muted">{percent(read, total)}</p>
        </div>
        <Meter value={read} max={total} label={`${read} of ${total} vital articles read`} height="md" minFraction={0.005} className="mt-3" />
      </Card>

      <ul className="grid gap-3 sm:grid-cols-2">
        {sections.map((section) => (
          <li key={section.slug}>
            <Link
              href={`/learn/vital/${section.slug}`}
              className={cn(cardVariants({ padding: 'standard', interactive: true }), 'block')}
            >
              <span className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 text-body font-medium text-ink">{section.name}</span>
                <span className="tabular shrink-0 text-small text-ink-muted">
                  {formatNumber(section.read)}/{formatNumber(section.total)}
                </span>
              </span>
              <Meter
                value={section.read}
                max={section.total}
                label={`${section.name}: ${section.read} of ${section.total} read`}
                minFraction={0.02}
                className="mt-2.5"
              />
            </Link>
          </li>
        ))}
      </ul>

      {recent.length > 0 && (
        <section className="mt-8">
          <SectionHeading title="Read lately" className="mb-2" />
          <Card padding="none">
            <ul className="divide-y divide-border">
              {recent.map((article) => (
                <li key={article.id}>
                  <a
                    href={wikipediaUrl(article.title)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="card-pad-x row-pad flex min-h-11 items-center gap-3 hover:bg-sunken"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-ui text-ink">{article.title}</span>
                      <span className="block truncate text-small text-ink-muted">
                        {article.section.split(SEPARATOR).join(' › ')}
                      </span>
                    </span>
                    <ExternalLink className="size-3.5 shrink-0 text-ink-ghost" strokeWidth={1.75} aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      )}
    </PageColumn>
  );
}

function percent(read: number, total: number): string {
  if (total === 0) return '0%';
  const p = (read / total) * 100;
  return `${p > 0 && p < 1 ? p.toFixed(1) : Math.round(p)}%`;
}
