import type { Crumb } from '@/components/shell/breadcrumb';
import type { Subject } from '@/components/shell/page-header';
import { sectionSubject } from '@/lib/core/section-path';

/** Vital articles sit under Reading lists: Learn › Reading lists › Vital articles › … */
export const VITAL_CRUMB: Crumb = { label: 'Vital articles', href: '/learn/vital' };

export function vitalSubject(...below: Crumb[]): Subject {
  return sectionSubject('/learn/lists', 'Reading lists', VITAL_CRUMB, ...below);
}
