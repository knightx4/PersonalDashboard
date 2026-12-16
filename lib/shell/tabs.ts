import type { NavSection } from '@/components/shell/app-shell';
import { moduleById, type ModuleId } from '@/lib/modules';

/**
 * Every workspace's tabs, written down once (plan #2208.1).
 *
 * Each workspace used to build its tab list inside its own layout, so nothing
 * outside that layout could know what tabs another workspace had: the command
 * panel offered only the tabs of the workspace you were standing in. This is
 * the one list. The layouts build their bars from it (#2208.2, #2208.3) and
 * the panel lists every workspace's tabs from it (#2208.4).
 *
 * Keyed by workspace id from lib/modules.ts, plus `home` for Home's two rooms
 * (lib/home/sections.ts). The order of each list is the order of the bar.
 *
 * Badges are not here. Each one is a count its layout reads for the request
 * (the review queue, the Inbox, Learn's queued readings), so the layout
 * attaches it by href with `withBadges`.
 */

/** A workspace with tabs: every module, and Home. */
export type TabWorkspace = ModuleId | 'home';

export type WorkspaceTab = Omit<NavSection, 'badge'> & {
  /**
   * Only the app's owner sees this tab, in a workspace everyone else may
   * have. A workspace that is the owner's alone (Dev) is marked in
   * lib/modules.ts instead, and `tabsFor` hides all of its tabs.
   */
  ownerOnly?: true;
};

export const WORKSPACE_TABS: Readonly<Record<TabWorkspace, readonly WorkspaceTab[]>> = {
  // Messages first, your chats with people and bots (plan #2879.2); Bots, every bot A to Z
  // with its edit panel (plan #2879.3); Dash is Ask Dash's list of chats, which moved here
  // from /ask (plan #2748.1).
  chat: [
    { href: '/chat', label: 'Messages', icon: 'chatMessages', exact: true, alsoMatches: ['/chat/people/'] },
    { href: '/chat/bots', label: 'Bots', icon: 'chatBots' },
    { href: '/chat/dash', label: 'Dash', icon: 'chatDash' },
  ],
  home: [
    { href: '/home', label: 'Now', icon: 'home', exact: true, alsoMatches: ['/home/week'] },
    { href: '/home/inbox', label: 'Inbox', icon: 'inbox' },
  ],
  // Orders leads: Spending and Recurring moved to Finances (plan #2593.1), and
  // the orders list is the page Shopping lands on now. A month of opens
  // (plan #1496.8) folded Review into Now (/shopping/orders/review) and
  // Returns into Inventory (/shopping/inventory/returns), each lit by the tab
  // it sits under, and took Sell and Share out of the bar: their pages and
  // rows are kept, reached from Inventory's rail and by address.
  shopping: [
    { href: '/shopping/orders', label: 'Now', icon: 'orders' },
    { href: '/shopping/inbox', label: 'Inbox', icon: 'inbox' },
    { href: '/shopping/inventory', label: 'Inventory', icon: 'inventory' },
    { href: '/shopping/saved', label: 'Saved', icon: 'saved' },
  ],
  jobs: [
    { href: '/jobs', label: 'Now', icon: 'jobsHome', exact: true },
    { href: '/jobs/inbox', label: 'Inbox', icon: 'inbox' },
    // Brought back as a tab of its own at the person's ask (note eb898bfd).
    { href: '/jobs/activity', label: 'Activity', icon: 'activity' },
    // Back to the view you left it on (note 978314f8).
    { href: '/jobs/pipeline', label: 'Pipeline', icon: 'pipeline', keepsView: true },
    { href: '/jobs/find', label: 'Find', icon: 'find' },
    { href: '/jobs/companies', label: 'Companies', icon: 'companies' },
    { href: '/jobs/contacts', label: 'Contacts', icon: 'contacts' },
    { href: '/jobs/material', label: 'Material', icon: 'answers' },
  ],
  todo: [
    { href: '/todo', label: 'Now', icon: 'agenda', exact: true },
    { href: '/todo/inbox', label: 'Inbox', icon: 'inbox' },
    { href: '/todo/waiting', label: 'Waiting', icon: 'waiting' },
    { href: '/todo/calendar', label: 'Calendar', icon: 'calendar' },
    { href: '/todo/all', label: 'All', icon: 'tasks' },
  ],
  // The Inbox's rows and the quick notes to triage sit on Now, and
  // /vault/inbox and /vault/triage open it (plan #1496.9). Maya is frozen,
  // unopened for a month: its page still opens from a bookmark or a note, with
  // no tab. Map was frozen with it and brought back at the person's ask.
  vault: [
    { href: '/vault', label: 'Now', icon: 'notes', exact: true, alsoMatches: ['/vault/n/'] },
    { href: '/vault/map', label: 'Map', icon: 'vaultMap' },
  ],
  // A subject, an idea, a quiz, an essay and a reading are reached through
  // their list, so they light its tab through `alsoMatches` rather than having
  // tabs of their own. No Goals tab (plan #1491): learning goals live on
  // /goals. Idea Space and Essays became tabs at the person's ask in October
  // 2026 (docs/CUT-BACK-SPEC.md, R1).
  learn: [
    // Now is the reader, Learn's front page (learn 0195): what there is to
    // read, already prepared. The card feed and lessons it replaced are kept
    // at /learn/now.
    { href: '/learn/read', label: 'Now', icon: 'readNow', alsoMatches: ['/learn/read/'] },
    { href: '/learn/inbox', label: 'Inbox', icon: 'inbox', exact: true },
    // Courses: long lecture series cut down to what you need (learn 0194).
    { href: '/learn/courses', label: 'Courses', icon: 'courses', alsoMatches: ['/learn/courses/'] },
    // Idea Space left the nav when Courses came in (learn 0194) and came back
    // at the person's ask the same day. The count of Learn's tabs is held
    // where it is, so Subjects gave up its place: the generated subjects are
    // what the reader replaced (docs/LEARN-READER-SPEC.md). Its pages are kept
    // at /learn/know.
    { href: '/learn/space', label: 'Idea Space', icon: 'ideaSpace', exact: true },
    {
      href: '/learn/essays',
      label: 'Essays',
      icon: 'essays',
      exact: true,
      alsoMatches: ['/learn/e/'],
    },
    {
      href: '/learn/lists',
      label: 'Reading lists',
      icon: 'tracks',
      exact: true,
      // Wikipedia's vital articles are a reading list of their own (learn 0199).
      alsoMatches: ['/learn/t/', '/learn/r/', '/learn/vital'],
    },
    // The owner's alone: every transcript the library fetches spends the
    // owner's TranscriptAPI credits.
    {
      href: '/learn/videos',
      label: 'Videos',
      icon: 'videos',
      exact: true,
      alsoMatches: ['/learn/videos/', '/learn/clips', '/learn/youtube'],
      ownerOnly: true,
    },
  ],
  // A month of opens (plan #1496.10) folded Inbox and the Daily review into
  // Now and tucked Saved away: its page, route and rows are kept, reached by
  // address and from the Newsletters list.
  news: [
    { href: '/news', label: 'Now', icon: 'quickRead', exact: true },
    {
      href: '/news/all',
      label: 'Newsletters',
      icon: 'newsletters',
      exact: true,
      alsoMatches: ['/news/i/'],
    },
  ],
  goals: [
    { href: '/goals', label: 'Now', icon: 'goalsHome', exact: true },
    // Everything on you across the goals. Its count is put on by the layout.
    { href: '/goals/inbox', label: 'Inbox', icon: 'inbox' },
    { href: '/goals/all', label: 'All goals', icon: 'goalsAll' },
    // The hours logged on every goal with an Hours logged metric, together.
    { href: '/goals/hours', label: 'Hours', icon: 'goalsHours', exact: true },
  ],
  you: [
    { href: '/you/personality', label: 'Personality', icon: 'personality' },
    { href: '/you/details', label: 'Details', icon: 'details' },
    { href: '/you/places', label: 'Places', icon: 'places' },
    { href: '/you/work', label: 'Work & school', icon: 'workSchool', exact: true },
    { href: '/you/insights', label: 'Insights', icon: 'insights', exact: true },
    // Dash's questions about you and your answers (plan #2617.2).
    { href: '/you/ask', label: 'Ask', icon: 'answer', exact: true },
    { href: '/you/council', label: 'Council', icon: 'board' },
  ],
  // Accounts first, with net worth at its top (plan #2593.6): what you hold,
  // then where the money went, then what keeps charging.
  finances: [
    { href: '/finances/accounts', label: 'Accounts', icon: 'accounts' },
    { href: '/finances/spending', label: 'Spending', icon: 'dashboard' },
    { href: '/finances/recurring', label: 'Recurring', icon: 'recurring' },
  ],
  // Now, then the Inbox of questions a session needs answered. Then three
  // lists: what is being built (the plan leads, as the page worked from most
  // days, note ab08d2d3), what is wrong, and what is only being thought about.
  // UI and Surfaces sit below them because they are the standard the work is
  // held to, not work. The changelog is near the end because it is looked up,
  // not worked, and Posts follows it since a post is written from it. No tab
  // per module or per outside project (Projects lists them all): each would repeat the plan's sections
  // (note 4308875b).
  dev: [
    // The route stays /dev/raised, so links already written into
    // notifications, comments and old summaries keep working.
    { href: '/dev/raised', label: 'Now', icon: 'devHome' },
    { href: '/dev/inbox', label: 'Inbox', icon: 'inbox' },
    { href: '/dev/plan', label: 'Plan', icon: 'plan' },
    // The repositories the plan builds in besides this one (plan #2553.5):
    // one tab for all of them, so a project never gets a tab of its own.
    { href: '/dev/projects', label: 'Projects', icon: 'project' },
    { href: '/dev/bugs', label: 'Bugs and requests', icon: 'bugs' },
    { href: '/dev/ideas', label: 'Ideas', icon: 'ideas' },
    // Beside Ideas, since a takeaway is an idea someone else had (plan #1412).
    { href: '/dev/inspiration', label: 'Inspiration', icon: 'inspiration' },
    { href: '/dev/specs', label: 'Specs', icon: 'specs' },
    { href: '/dev/modules', label: 'Modules', icon: 'modules' },
    { href: '/dev/ui', label: 'UI', icon: 'ui' },
    { href: '/dev/surfaces', label: 'Surfaces', icon: 'surfaces' },
    // Which pages are opened and what each workspace spends (plan #1482).
    { href: '/dev/usage', label: 'Usage', icon: 'usage' },
    { href: '/dev/changelog', label: 'Changelog', icon: 'changelog' },
    { href: '/dev/posts', label: 'Posts', icon: 'posts' },
  ],
};

/** Every workspace in the list, Home first, then the modules in their own order. */
export const TAB_WORKSPACES = Object.keys(WORKSPACE_TABS) as readonly TabWorkspace[];

/**
 * The tabs a workspace shows this account, in bar order.
 *
 * A non-owner gets none of an owner-only workspace's tabs and none of the
 * tabs marked owner-only. The flag is dropped from what comes back, so the
 * result is ready to hand to the shell as sections.
 */
export function tabsFor(workspace: TabWorkspace, owner: boolean): NavSection[] {
  if (workspace !== 'home' && !owner && moduleById(workspace)?.ownerOnly) return [];
  return WORKSPACE_TABS[workspace]
    .filter((tab) => owner || !tab.ownerOnly)
    .map((tab) => {
      const section: WorkspaceTab = { ...tab };
      delete section.ownerOnly;
      return section;
    });
}

/**
 * The same tabs with the layout's counts put on them, by href. A tab with no
 * count, or a count of undefined (a read that failed), has no badge.
 */
export function withBadges(
  sections: readonly NavSection[],
  badges: Readonly<Record<string, number | undefined>>,
): NavSection[] {
  return sections.map((section) =>
    badges[section.href] === undefined ? section : { ...section, badge: badges[section.href] },
  );
}
