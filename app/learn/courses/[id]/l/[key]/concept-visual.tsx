import {
  ArrowDownUp,
  Ban,
  Banknote,
  BookOpen,
  Building,
  Building2,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  Calculator,
  CircleMinus,
  CirclePlus,
  Coins,
  FileText,
  Flame,
  FlaskConical,
  Gauge,
  Gavel,
  Globe,
  Handshake,
  Hourglass,
  Landmark,
  Layers,
  Lightbulb,
  MapPin,
  Percent,
  PiggyBank,
  Receipt,
  Repeat,
  Rocket,
  Scale,
  Scissors,
  ScrollText,
  Server,
  ShieldCheck,
  Store,
  Tag,
  TrendingDown,
  TrendingUp,
  Undo2,
  User,
  Users,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { ArrowRight } from 'lucide-react';
import type { Visual, VisualIcon } from '@/lib/learn/courses/visual';

const ICONS: Record<VisualIcon, LucideIcon> = {
  ArrowDownUp,
  Ban,
  Banknote,
  BookOpen,
  Building,
  Building2,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  Calculator,
  CircleMinus,
  CirclePlus,
  Coins,
  FileText,
  Flame,
  FlaskConical,
  Gauge,
  Gavel,
  Globe,
  Handshake,
  Hourglass,
  Landmark,
  Layers,
  Lightbulb,
  MapPin,
  Percent,
  PiggyBank,
  Receipt,
  Repeat,
  Rocket,
  Scale,
  Scissors,
  ScrollText,
  Server,
  ShieldCheck,
  Store,
  Tag,
  TrendingDown,
  TrendingUp,
  Undo2,
  User,
  Users,
  Wrench,
  Zap,
};

/**
 * The picture at the top of a concept's page (lib/learn/courses/visual.ts):
 * its symbols in rows, each over its label, with the signs between them, and
 * the caption under. It is there to be taken in before the words, so it
 * stays small and quiet: muted symbols, no frame of its own beyond the band
 * it sits in.
 */
export function ConceptVisual({ visual, title }: { visual: Visual; title: string }) {
  return (
    <figure
      className="space-y-3 rounded-card bg-sunken px-4 py-4"
      aria-label={`A picture of ${title}`}
    >
      {visual.rows.map((row, r) => (
        <div key={r} className="flex flex-wrap items-start justify-center gap-x-2 gap-y-3">
          {row.map((part, p) =>
            'join' in part ? (
              <span
                key={p}
                aria-label={part.join === '→' ? 'leads to' : part.join}
                className="flex items-center pt-2.5 text-body font-medium text-ink-muted"
              >
                {part.join === '→' ? (
                  <ArrowRight aria-hidden strokeWidth={1.75} className="size-4" />
                ) : (
                  part.join
                )}
              </span>
            ) : (
              <Symbol key={p} icon={part.icon} label={part.label} />
            ),
          )}
        </div>
      ))}
      {visual.caption && (
        <figcaption className="text-center text-small text-ink-muted [overflow-wrap:anywhere]">
          {visual.caption}
        </figcaption>
      )}
    </figure>
  );
}

function Symbol({ icon, label }: { icon: VisualIcon; label: string }) {
  const Icon = ICONS[icon];
  return (
    <span className="flex w-22 flex-col items-center gap-1 text-center">
      <span className="grid size-10 place-items-center rounded-full bg-surface text-ink">
        <Icon aria-hidden strokeWidth={1.75} className="size-5" />
      </span>
      <span className="text-small leading-tight text-ink [overflow-wrap:anywhere]">{label}</span>
    </span>
  );
}
