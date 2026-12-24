/**
 * Which gallery surfaces a change to the app's screens should be looked at in.
 *
 * Part 1 of docs/UI-QUALITY-SPEC.md: a step that changes a screen draws it in
 * the gallery and photographs it before the code is wired up, and its brief
 * names the surfaces to photograph. That needs each surface to say which pages
 * it stands for, and something to turn a list of changed files into the pages
 * they serve. Both are here.
 *
 * The routes live in this file rather than on each entry in
 * app/preview/surfaces.tsx because the brief is written in three places (the
 * plan CLI, the plan page's server actions and the routine hand-over) and
 * none of them should load the gallery, which imports half the app's
 * components. `tests/preview-routes.test.ts` holds the two lists together: a
 * surface added to the gallery without routes here fails it, and so does a
 * route here for a surface that is gone.
 *
 * Pure. Following imports from a changed component to the pages that use it
 * needs the file system, and is lib/preview/importers.ts.
 */

/**
 * The pages each gallery surface stands for, as the app's own route patterns
 * (`/jobs/roles/[id]`, with the route groups taken out).
 *
 * A surface drawn from a demo on /dev/ui names the page the demo is of, not
 * /dev/ui. The shell surfaces name Home, the page where the shell is seen
 * first; a change to the shell itself reaches them through the root layout.
 */
export const SURFACE_ROUTES: Readonly<Record<string, readonly string[]>> = {
  'jobs-role-timeline': ['/jobs/roles/[id]'],
  'jobs-role-posting': ['/jobs/roles/[id]'],
  'jobs-role-posting-editing': ['/jobs/roles/[id]'],
  'jobs-role-outreach': ['/jobs/roles/[id]'],
  'jobs-role-outreach-channel': ['/jobs/roles/[id]'],
  'jobs-role-answers': ['/jobs/roles/[id]'],
  'jobs-role-answers-marked': ['/jobs/roles/[id]'],
  'jobs-role-answers-closed': ['/jobs/roles/[id]'],
  'jobs-role-answer-draft': ['/jobs/roles/[id]'],
  'jobs-role-answers-questions': ['/jobs/roles/[id]'],
  'jobs-role-answers-drafting': ['/jobs/roles/[id]'],
  'jobs-role-answers-error': ['/jobs/roles/[id]'],
  'jobs-role-answers-letter-draft': ['/jobs/roles/[id]'],
  'jobs-role-answers-letter-drafting': ['/jobs/roles/[id]'],
  'jobs-role-answers-letter-error': ['/jobs/roles/[id]'],
  'jobs-role-interviews': ['/jobs/roles/[id]'],
  'jobs-role-facts': ['/jobs/roles/[id]'],
  'jobs-pipeline-board': ['/jobs/pipeline'],
  'jobs-moment-forward': ['/jobs/pipeline'],
  'jobs-moment-offer': ['/jobs/pipeline'],
  'jobs-moment-reject': ['/jobs/pipeline'],
  'jobs-pipeline-focus': ['/jobs/pipeline'],
  'jobs-pipeline-table': ['/jobs/pipeline'],
  'jobs-pipeline-column-menu': ['/jobs/pipeline'],
  'jobs-pipeline-views': ['/jobs/pipeline'],
  'jobs-pipeline-display': ['/jobs/pipeline'],
  'jobs-companies-table': ['/jobs/companies'],
  'jobs-companies-table-column-menu': ['/jobs/companies'],
  'jobs-companies-table-empty': ['/jobs/companies'],
  'jobs-companies-focus': ['/jobs/companies'],
  'shopping-item-details': ['/shopping/inventory/[id]'],
  'shopping-item-details-catalogue': ['/shopping/inventory/[id]'],
  'dev-comment-thread': ['/dev/plan'],
  'dev-comment-thread-seen': ['/dev/plan'],
  'thread-paid': ['/goals/[goalId]', '/jobs/roles/[id]'],
  'dev-comment-thread-seen-moment': ['/dev/plan'],
  'dev-comment-thread-empty': ['/dev/plan'],
  'dev-comment-thread-composer': ['/dev/plan'],
  'dev-plan-tree': ['/dev/plan'],
  'dev-plan-tree-assignee-tip': ['/dev/plan'],
  'dev-plan-table': ['/dev/plan'],
  'dev-plan-opened': ['/dev/plan'],
  'dev-plan-critic-stop': ['/dev/plan'],
  'dev-plan-screen-change': ['/dev/plan'],
  'dev-plan-send-back': ['/dev/plan'],
  'dev-plan-screen-mockup': ['/dev/plan', '/dev/plan/[number]'],
  'scope-burn-up': ['/goals/[goalId]', '/dev/plan/[number]'],
  'goals-metrics': ['/goals/[goalId]'],
  'goals-hours': ['/goals/hours'],
  'goals-hours-log': ['/goals/hours'],
  'goals-hours-day': ['/goals/hours'],
  'goals-hours-day-empty': ['/goals/hours'],
  'goals-hours-day-loading': ['/goals/hours'],
  'goals-hours-day-error': ['/goals/hours'],
  'goals-hours-day-change': ['/goals/hours'],
  'goals-hours-day-undone': ['/goals/hours'],
  'goals-hours-day-row-error': ['/goals/hours'],
  'goals-metrics-tooltip': ['/goals/[goalId]'],
  'goals-metrics-empty': ['/goals/[goalId]'],
  'goals-metrics-error': ['/goals/[goalId]'],
  'goal-dashboard-tiles': ['/goals/[goalId]'],
  'goal-dashboard-tiles-add': ['/goals/[goalId]'],
  'goal-dashboard-tiles-menu': ['/goals/[goalId]'],
  'goal-dashboard-tiles-empty': ['/goals/[goalId]'],
  'goal-dashboard-tiles-broken': ['/goals/[goalId]'],
  'goal-dashboard-tiles-apartment': ['/goals/[goalId]'],
  'goal-dashboard-tiles-apartment-open': ['/goals/[goalId]'],
  'goal-dashboard-tiles-programs': ['/goals/[goalId]'],
  'goal-dashboard-page': ['/goals/[goalId]'],
  'goal-dashboard-page-ask': ['/goals/[goalId]'],
  'goal-dashboard-page-answer': ['/goals/[goalId]'],
  'goal-dashboard-page-loading': ['/goals/[goalId]'],
  'goal-dashboard-page-error': ['/goals/[goalId]'],
  'goals-page-files': ['/goals/[goalId]'],
  'goals-page-files-waiting': ['/goals/[goalId]'],
  'goals-page-files-yours': ['/goals/[goalId]'],
  'goals-page-files-drag': ['/goals/[goalId]'],
  'goals-page-files-uploading': ['/goals/[goalId]'],
  'goals-page-files-menu': ['/goals/[goalId]'],
  'goals-page-files-empty': ['/goals/[goalId]'],
  'dev-plan-feature':['/dev/plan/[number]'],
  'dev-plan-feature-steps': ['/dev/plan/[number]'],
  'dev-plan-feature-activity': ['/dev/plan/[number]'],
  'dev-plan-feature-steps-yours': ['/dev/plan/[number]'],
  'dev-plan-feature-edit': ['/dev/plan/[number]'],
  'goals-steps-tree': ['/goals/[goalId]'],
  'goals-steps-tree-assignee-tip': ['/goals/[goalId]'],
  'goals-steps-tree-empty': ['/goals/[goalId]'],
  'goals-steps-opened': ['/goals/[goalId]'],
  'goals-steps-dash-row': ['/goals/[goalId]'],
  'goals-step': ['/goals/[goalId]/s/[stepId]'],
  'goals-substep': ['/goals/[goalId]/s/[stepId]'],
  'goals-step-menu': ['/goals/[goalId]/s/[stepId]'],
  'goals-step-comments': ['/goals/[goalId]/s/[stepId]'],
  'goals-step-empty': ['/goals/[goalId]/s/[stepId]'],
  'goals-step-substeps': ['/goals/[goalId]/s/[stepId]'],
  'goals-step-substeps-empty': ['/goals/[goalId]/s/[stepId]'],
  'goals-step-activity-empty': ['/goals/[goalId]/s/[stepId]'],
  'goals-step-proposed': ['/goals/[goalId]/s/[stepId]'],
  'goals-step-editing': ['/goals/[goalId]/s/[stepId]'],
  'goals-step-dash': ['/goals/[goalId]/s/[stepId]'],
  'goals-step-dash-notify-error': ['/goals/[goalId]/s/[stepId]'],
  'goals-step-close': ['/goals/[goalId]/s/[stepId]'],
  'goals-step-arrival': ['/goals/[goalId]/s/[stepId]'],
  'goals-home': ['/goals'],
  'goals-home-passive': ['/goals'],
  'goals-inbox': ['/goals/inbox'],
  'goals-inbox-hover': ['/goals/inbox'],
  'goals-inbox-empty': ['/goals/inbox'],
  'inbox-page': ['/goals/inbox', '/dev/inbox'],
  'shopping-inbox': ['/shopping/inbox'],
  'jobs-inbox': ['/jobs/inbox'],
  'jobs-inbox-other-role': ['/jobs/inbox'],
  'jobs-inbox-new-role': ['/jobs/inbox'],
  'jobs-inbox-error': ['/jobs/inbox'],
  'todo-inbox': ['/todo/inbox'],
  'vault-inbox': ['/vault'],
  'learn-inbox': ['/learn/inbox'],
  'goals-all': ['/goals/all'],
  'goals-all-kinds': ['/goals/all', '/goals/area/[areaId]'],
  'goals-all-passive': ['/goals/all', '/goals/area/[areaId]'],
  'goals-all-passive-empty': ['/goals/all', '/goals/area/[areaId]'],
  'goals-all-menu': ['/goals/all'],
  'goals-all-toast': ['/goals/all'],
  'goals-all-select': ['/goals/all', '/goals/area/[areaId]'],
  'goals-all-select-confirm': ['/goals/all'],
  'goals-all-select-toast': ['/goals/all'],
  'goals-page-top-menu': ['/goals/[goalId]'],
  'goals-page-top-archive': ['/goals/[goalId]'],
  'goals-area': ['/goals/area/[areaId]'],
  'goals-page-top': ['/goals/[goalId]'],
  'goals-page-top-passive': ['/goals/[goalId]'],
  'goals-page-top-passive-saving': ['/goals/[goalId]'],
  'goals-page-top-passive-error': ['/goals/[goalId]'],
  'goals-page-steps': ['/goals/[goalId]'],
  'goals-page-plan-apartment': ['/goals/[goalId]'],
  'goals-page-plan-apartment-later': ['/goals/[goalId]'],
  'goals-page-plan-stage': ['/goals/[goalId]'],
  'goals-page-plan-apartment-rooms': ['/goals/[goalId]'],
  'goals-page-plan-draft': ['/goals/[goalId]'],
  'goals-page-plan-done': ['/goals/[goalId]'],
  'goals-page-plan-empty': ['/goals/[goalId]'],
  'goals-page-close': ['/goals/[goalId]'],
  'goals-page-arrival': ['/goals/[goalId]'],
  'goals-page-dash-arrival': ['/goals/[goalId]'],
  'goals-page-activity': ['/goals/[goalId]'],
  'goals-file': ['/goals/files/[fileId]'],
  'goals-file-page': ['/goals/files/[fileId]'],
  'goals-page-bare': ['/goals/[goalId]'],
  'goals-page-linking': ['/goals/[goalId]'],
  'goals-info-one': ['/goals/[goalId]'],
  'goals-info-list': ['/goals/[goalId]'],
  'goals-info-list-open': ['/goals/[goalId]'],
  'goals-lists': ['/goals/[goalId]'],
  'goals-lists-panel': ['/goals/[goalId]'],
  'goals-lists-panel-linked': ['/goals/[goalId]'],
  'goals-lists-panel-error': ['/goals/[goalId]'],
  'goals-lists-panel-empty': ['/goals/[goalId]'],
  'goals-lists-panel-loading': ['/goals/[goalId]'],
  'goals-lists-tab': ['/goals/[goalId]'],
  'goals-lists-panel-gallery': ['/goals/[goalId]'],
  'goals-lists-panel-calendar': ['/goals/[goalId]'],
  'goals-lists-panel-calendar-day': ['/goals/[goalId]'],
  'goals-lists-panel-calendar-empty': ['/goals/[goalId]'],
  'goals-lists-panel-map': ['/goals/[goalId]'],
  'goals-lists-panel-map-pin': ['/goals/[goalId]'],
  'goals-lists-panel-map-empty': ['/goals/[goalId]'],
  'goals-lists-panel-map-failed': ['/goals/[goalId]'],
  'dev-ui': ['/dev/ui'],
  'dev-ui-corrections': ['/dev/ui'],
  'dev-ui-moments': ['/dev/ui'],
  'dev-ui-sent-back': ['/dev/ui'],
  'dev-ui-taste': ['/dev/ui'],
  'dev-surfaces': ['/dev/surfaces'],
  'dev-surfaces-changed': ['/dev/surfaces'],
  'jobs-pipeline-dense': ['/jobs/pipeline'],
  'jobs-company': ['/jobs/companies/[slug]'],
  'jobs-company-add-person': ['/jobs/companies/[slug]'],
  'jobs-company-about': ['/jobs/companies/[slug]'],
  'jobs-company-perspective': ['/jobs/companies/[slug]'],
  'jobs-settings': ['/jobs/settings'],
  'jobs-material': ['/jobs/material'],
  'jobs-material-evidence': ['/jobs/material'],
  'jobs-material-voice': ['/jobs/material'],
  'jobs-contacts': ['/jobs/contacts'],
  'jobs-contacts-add': ['/jobs/contacts'],
  'jobs-contacts-table': ['/jobs/contacts'],
  'jobs-contacts-table-column-menu': ['/jobs/contacts'],
  'jobs-contacts-table-empty': ['/jobs/contacts'],
  'jobs-contacts-table-no-linkedin': ['/jobs/contacts'],
  'jobs-contact': ['/jobs/contacts/[id]'],
  'jobs-contact-compose': ['/jobs/contacts/[id]'],
  'jobs-contact-draft-hover': ['/jobs/contacts/[id]'],
  'jobs-contact-draft-error': ['/jobs/contacts/[id]'],
  'jobs-contact-draft-undo': ['/jobs/contacts/[id]'],
  'jobs-find': ['/jobs/find'],
  'jobs-recommended-roles': ['/jobs/find'],
  'jobs-recommended-roles-decline': ['/jobs/find'],
  'jobs-roles-table': ['/jobs/pipeline'],
  'jobs-pipeline-filtered': ['/jobs/pipeline'],
  'jobs-pipeline-marks': ['/jobs/pipeline'],
  'jobs-today': ['/jobs'],
  'jobs-today-clear': ['/jobs'],
  'todo-calendar-month': ['/todo/calendar'],
  'todo-feed-event': ['/todo/calendar'],
  'vault-new-note': ['/vault'],
  'vault-quick-note': ['/vault'],
  'vault-quick-note-read-only': ['/vault'],
  'vault-triage': ['/vault'],
  'vault-triage-naming': ['/vault'],
  'vault-triage-empty': ['/vault'],
  'vault-triage-previous': ['/vault'],
  'vault-triage-read-only': ['/vault'],
  'vault-note': ['/vault/n/[...path]'],
  'vault-note-edit': ['/vault/n/[...path]'],
  'vault-note-editing': ['/vault/n/[...path]'],
  'vault-note-rename': ['/vault/n/[...path]'],
  'vault-note-attachments': ['/vault/n/[...path]'],
  'you-work-jobs': ['/you/work'],
  'you-work-linkedin': ['/you/work'],
  'you-work-linkedin-empty': ['/you/work'],
  'you-work-jobs-empty': ['/you/work'],
  'you-work-jobs-edit': ['/you/work'],
  'you-work-empty': ['/you/work'],
  'you-work-upload': ['/you/work'],
  'you-work-check': ['/you/work'],
  'you-work-list': ['/you/work'],
  'you-work-explain': ['/you/work'],
  'you-work-files': ['/you/work'],
  'you-work-files-remove': ['/you/work'],
  'you-work-files-summarise': ['/you/work'],
  'you-work-files-summary': ['/you/work'],
  'you-work-files-cost': ['/you/work'],
  'you-work-files-unread': ['/you/work'],
  'you-work-files-empty': ['/you/work'],
  'you-work-files-add': ['/you/work'],
  'you-work-files-uploading': ['/you/work'],
  'you-work-files-weeks': ['/you/work'],
  'you-work-files-week-edit': ['/you/work'],
  'you-work-files-weeks-add': ['/you/work'],
  'you-work-files-overview': ['/you/work'],
  'you-work-files-overview-ready': ['/you/work'],
  'you-work-files-overview-empty': ['/you/work'],
  'you-work-files-overview-pending': ['/you/work'],
  'you-work-files-overview-error': ['/you/work'],
  'learn-track-readings': ['/learn/t/[id]'],
  'dash-working-rows': ['/learn/t/[id]', '/vault', '/news/all'],
  'learn-track-header': ['/learn/t/[id]'],
  'learn-now-deck': ['/learn/now'],
  'learn-now-deck-predict': ['/learn/now'],
  'learn-now-deck-predict-answered': ['/learn/now'],
  'learn-now-page': ['/learn/now'],
  'learn-now-page-practice': ['/learn/now'],
  'learn-now-page-empty': ['/learn/now'],
  'learn-now-page-quiet': ['/learn/now'],
  'learn-now-page-loading': ['/learn/now'],
  'learn-now-deck-piece': ['/learn/now'],
  'learn-now-deck-piece-check': ['/learn/now'],
  'learn-now-deck-piece-done': ['/learn/now'],
  'learn-now-deck-piece-loading': ['/learn/now'],
  'learn-now-deck-piece-error': ['/learn/now'],
  'learn-now-deck-piece-none': ['/learn/now'],
  'learn-review-list': ['/learn/now'],
  'learn-review-list-folded': ['/learn/now'],
  'learn-review-list-hint': ['/learn/now'],
  'learn-now-subject-empty': ['/learn/now'],
  'learn-brief-quick': ['/learn/b/[id]/quick'],
  'learn-brief-quick-empty': ['/learn/b/[id]/quick'],
  'learn-brief-quick-end': ['/learn/b/[id]/quick'],
  'learn-now-research-card': ['/learn/now'],
  'learn-now-research-card-new': ['/learn/now'],
  'learn-courses-empty': ['/learn/know'],
  'learn-courses-list': ['/learn/know'],
  'learn-course-check': ['/learn/know'],
  'learn-goals-list': ['/goals/[goalId]', '/learn/goals'],
  'learn-read-home': ['/learn/read'],
  'learn-read-source': ['/learn/read/[id]'],
  'learn-read-copyright': ['/learn/read/[id]'],
  'learn-read-preparing': ['/learn/read/[id]'],
  'learn-read-section': ['/learn/read/[id]/[n]'],
  'learn-read-summary': ['/learn/read/[id]/[n]'],
  'learn-read-ideas': ['/learn/read/ideas'],
  'learn-digest-list': ['/learn/courses'],
  'learn-digest-building': ['/learn/courses/[id]'],
  'learn-digest-plan': ['/learn/courses/[id]'],
  'learn-digest-plan-under-way': ['/learn/courses/[id]'],
  'learn-digest-lectures': ['/learn/courses/[id]'],
  'learn-concept-lesson': ['/learn/courses/[id]/l/[key]'],
  'learn-concept-plays': ['/learn/courses/[id]/l/[key]'],
  'learn-digest-lesson': ['/learn/courses/[id]/l/[key]'],
  'learn-digest-lesson-branch': ['/learn/courses/[id]/l/[key]'],
  'learn-digest-lesson-drill': ['/learn/courses/[id]/l/[key]'],
  'learn-flow-scope': ['/learn/flow'],
  'learn-flow-summary': ['/learn/now', '/learn/flow'],
  'learn-cell-answer': ['/learn/now'],
  'learn-cell-answer-loading': ['/learn/now'],
  'learn-cell-answer-error': ['/learn/now'],
  'learn-cell-answer-reached': ['/learn/now'],
  'learn-cell-answer-quote': ['/learn/now'],
  'learn-cell-answer-case': ['/learn/now'],
  'learn-cell-answer-case-reached': ['/learn/now'],
  'learn-cell-answer-case-hint': ['/learn/now'],
  'learn-cell-answer-case-after-hint': ['/learn/now'],
  'learn-cell-answer-case-revealed': ['/learn/now'],
  'learn-practice-why': ['/learn/now'],
  'learn-go': ['/learn/go'],
  'learn-go-check': ['/learn/go'],
  'learn-go-level-lesson': ['/learn/go'],
  'learn-go-question': ['/learn/go'],
  'learn-go-review': ['/learn/go'],
  'learn-go-task': ['/learn/go'],
  'learn-go-loading': ['/learn/go'],
  'learn-go-end': ['/learn/go'],
  'learn-go-failed': ['/learn/go'],
  'learn-go-empty': ['/learn/go'],
  'learn-practice-run-end': ['/learn/now'],
  'learn-practice-run-end-offer': ['/learn/now'],
  'learn-practice-run-end-offer-long': ['/learn/now'],
  'learn-practice-run-end-empty': ['/learn/now'],
  'learn-practice-run-end-nothing-left': ['/learn/now'],
  'learn-practice-loading': ['/learn/now'],
  'learn-practice-no-topic': ['/learn/now'],
  'learn-practice-error': ['/learn/now'],
  'learn-placement-question': ['/learn/now'],
  'learn-placement-answered': ['/learn/now'],
  'learn-placement-end': ['/learn/now'],
  'learn-placement-end-none': ['/learn/now'],
  'learn-subject-chain': ['/learn/s/[id]'],
  'learn-subject-header': ['/learn/s/[id]'],
  'learn-subject-archived': ['/learn/s/[id]'],
  'learn-subjects-header': ['/learn/know'],
  'learn-archived': ['/learn/know/archived'],
  'learn-archived-empty': ['/learn/know/archived'],
  'learn-archived-loading': ['/learn/know/archived'],
  'learn-archived-error': ['/learn/know/archived'],
  'learn-lens': ['/learn/lens/[id]'],
  'learn-lens-fringe': ['/learn/lens/[id]'],
  'learn-lens-edit': ['/learn/lens/[id]'],
  'learn-lens-untouched': ['/learn/lens/[id]'],
  'learn-lens-empty': ['/learn/lens/[id]'],
  'learn-lens-loading': ['/learn/lens/[id]'],
  'learn-lens-error': ['/learn/lens/[id]'],
  'learn-know-lenses': ['/learn/know'],
  'learn-know-lenses-empty': ['/learn/know'],
  'learn-topics': ['/learn/topics'],
  'learn-topics-loading': ['/learn/topics'],
  'learn-topics-error': ['/learn/topics'],
  'learn-topics-sources': ['/learn/topics'],
  'learn-topic': ['/learn/topics/[id]'],
  'learn-topic-empty': ['/learn/topics/[id]'],
  'learn-topic-quotes': ['/learn/topics/[id]'],
  'learn-topic-edit': ['/learn/topics/[id]'],
  'learn-topic-loading': ['/learn/topics/[id]'],
  'learn-topics-review': ['/learn/topics/review'],
  'learn-topics-review-running': ['/learn/topics/review'],
  'learn-topics-review-empty': ['/learn/topics/review'],
  'learn-topic-draft': ['/learn/topics/[id]'],
  'learn-topic-draft-match': ['/learn/topics/[id]'],
  'learn-topic-draft-checks': ['/learn/topics/[id]'],
  'learn-topic-draft-comment': ['/learn/topics/[id]'],
  'learn-subject-add-source': ['/learn/s/[id]'],
  'learn-subject-add-source-open': ['/learn/s/[id]'],
  'learn-subject-add-source-fetching': ['/learn/s/[id]'],
  'learn-subject-add-source-error': ['/learn/s/[id]'],
  'shell-display-options': [
    '/jobs/pipeline',
    '/jobs/companies',
    '/shopping/orders',
    '/shopping/inventory',
  ],
  'shell-search-bar': ['/home'],
  'shell-go-to': ['/home'],
  'shell-capture': ['/home'],
  'shell-account-menu': ['/home'],
  'shell-account-menu-mail-problems': ['/home'],
  'shell-account-menu-mail-none': ['/home'],
  'shell-capture-aimed': ['/home'],
  'shell-capture-aimed-shopping': ['/shopping/orders', '/shopping/inventory', '/shopping/saved'],
  'shell-capture-aimed-camera': ['/shopping/orders', '/shopping/inventory'],
  'shell-capture-aimed-jobs-learn': ['/home'],
  'ask-dash-new': ['/chat/dash', '/chat/dash/[ref]'],
  // The sheet's row of chats (plan #2981), over any page; listed under the Messages routes it opens.
  'ask-dash-chat': ['/chat', '/chat/people/[key]'],
  'ask-dash-chat-speaking': ['/chat', '/chat/people/[key]'],
  'ask-dash-group': ['/chat', '/chat/groups/[id]'],
  'ask-dash-earlier': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-dash-chat-name': ['/chat', '/chat/people/[key]'],
  'ask-dash-answer': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-dash-writing': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-dash-failed': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-dash-at-work': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-page-at-work': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-dash-page': ['/goals', '/chat/dash'],
  'ask-dash-rows': ['/shopping/inventory', '/jobs/pipeline'],
  'ask-dash-proposal': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-dash-changes': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-dash-build': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-dash-build-refused': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-dash-delete-popup': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-dash-delete-popup-refused': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-dash-delete-popup-deleting': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-dash-paid': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-dash-paid-running': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-dash-paid-done': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-dash-paid-failed': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-dash-paid-declined': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-made-changes': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-dash-thread': ['/chat/dash/[ref]'],
  'ask-dash-charts': ['/chat/dash/[ref]'],
  'ask-dash-charts-full': ['/chat/dash/[ref]'],
  'ask-dash-made-files': ['/chat/dash/[ref]'],
  'ask-dash-attached': ['/chat/dash/[ref]'],
  'ask-dash-files': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-dash-waiting': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-dash-held': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-page': ['/chat/dash/[ref]'],
  'ask-page-speaking': ['/chat/dash/[ref]'],
  'ask-page-speak-paused': ['/chat/dash/[ref]'],
  'ask-page-new': ['/chat/dash'],
  'ask-page-empty': ['/chat/dash'],
  'ask-page-failed': ['/chat/dash'],
  'ask-page-reply-answering': ['/chat/dash/[ref]'],
  'ask-page-reply-failed': ['/chat/dash/[ref]'],
  'ask-page-loading': ['/chat/dash'],
  'chat-session': ['/chat/dash/session/[id]'],
  'chat-session-working': ['/chat/dash/session/[id]'],
  'chat-session-question': ['/chat/dash/session/[id]'],
  'chat-session-attach': ['/chat/dash/session/[id]'],
  'chat-session-empty': ['/chat/dash/session/[id]'],
  'chat-session-failed': ['/chat/dash/session/[id]'],
  'chat-session-comment': ['/chat/dash/session/[id]'],
  'chat-session-picked': ['/chat/dash/session/[id]'],
  'chat-people': ['/chat'],
  'chat-people-empty': ['/chat'],
  'chat-people-new': ['/chat'],
  'chat-people-failed': ['/chat'],
  'chat-people-loading': ['/chat'],
  'chat-people-search': ['/chat'],
  'chat-people-search-none': ['/chat'],
  'chat-people-thread': ['/chat/people/[key]'],
  'chat-people-thread-speak': ['/chat/people/[key]'],
  'chat-people-thread-speaking': ['/chat/people/[key]'],
  'chat-people-thread-speak-blocked': ['/chat/people/[key]'],
  'chat-people-thread-changes': ['/chat/people/[key]'],
  'chat-people-thread-watch': ['/chat/people/[key]'],
  'chat-people-thread-working': ['/chat/people/[key]'],
  'chat-people-thread-builds': ['/chat/people/[key]'],
  'chat-people-thread-typing': ['/chat/people/[key]'],
  'chat-people-thread-typing-moment': ['/chat/people/[key]'],
  'chat-people-arrives': ['/chat'],
  'chat-people-thread-older': ['/chat/people/[key]'],
  'chat-people-thread-failed': ['/chat/people/[key]'],
  'chat-people-thread-reply-failed': ['/chat/people/[key]'],
  'chat-people-thread-new': ['/chat/people/[key]'],
  'chat-people-thread-files': ['/chat/people/[key]'],
  'chat-people-thread-chart': ['/chat/people/[key]'],
  'chat-people-thread-made-files': ['/chat/people/[key]'],
  'chat-people-thread-attached': ['/chat/people/[key]'],
  'chat-people-thread-adding': ['/chat/people/[key]'],
  'chat-people-thread-not-ready': ['/chat/people/[key]'],
  'chat-people-thread-loading': ['/chat/people/[key]'],
  'chat-group': ['/chat/groups/[id]'],
  'chat-group-typing': ['/chat/groups/[id]'],
  'chat-group-new': ['/chat/groups/[id]'],
  'chat-group-reply-failed': ['/chat/groups/[id]'],
  'chat-group-made-files': ['/chat/groups/[id]'],
  'chat-group-speaking': ['/chat/groups/[id]'],
  'chat-group-settings': ['/chat/groups/[id]'],
  'chat-group-settings-delete': ['/chat/groups/[id]'],
  'chat-bots': ['/chat/bots'],
  'chat-bots-empty': ['/chat/bots'],
  'chat-bots-failed': ['/chat/bots'],
  'chat-person-add': ['/chat/bots'],
  'chat-person-add-drafting': ['/chat/bots'],
  'chat-person-add-failed': ['/chat/bots'],
  'chat-person-edit': ['/chat/bots/[key]'],
  'chat-person-edit-photo': ['/chat/bots/[key]'],
  'chat-person-edit-photo-uploading': ['/chat/bots/[key]'],
  'chat-person-edit-photo-failed': ['/chat/bots/[key]'],
  'chat-person-edit-voice': ['/chat/bots/[key]'],
  'chat-person-edit-voice-picker': ['/chat/bots/[key]'],
  'chat-person-edit-voice-picker-empty': ['/chat/bots/[key]'],
  'chat-person-edit-voice-gone': ['/chat/bots/[key]'],
  'chat-person-edit-voice-no-key': ['/chat/bots/[key]'],
  'chat-person-edit-versions': ['/chat/bots/[key]'],
  'chat-person-edit-drafting': ['/chat/bots/[key]'],
  'chat-person-edit-memory': ['/chat/bots/[key]'],
  'chat-person-edit-delete': ['/chat/bots/[key]'],
  'chat-person-edit-seat': ['/chat/bots/[key]'],
  'chat-person-edit-texts': ['/chat/bots/[key]'],
  'chat-person-edit-reach-out': ['/chat/bots/[key]'],
  'chat-person-edit-reach-out-empty': ['/chat/bots/[key]'],
  'chat-person-edit-reach-out-setting': ['/chat/bots/[key]'],
  'chat-person-edit-reach-out-failed': ['/chat/bots/[key]'],
  'chat-person-edit-reach-out-watch': ['/chat/bots/[key]'],
  'chat-person-edit-reach-out-partly': ['/chat/bots/[key]'],
  'chat-people-thread-next-text': ['/chat/people/[key]'],
  'chat-people-thread-text-first': ['/chat/people/[key]'],
  'ask-page-hidden': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-page-search': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-page-menu': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-page-rename': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-page-archived': ['/chat/dash/[ref]'],
  'ask-answer-actions': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-to-session': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-to-session-form': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-to-session-started': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-answer-actions-rated': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-answer-actions-note': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-answer-actions-error': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-answer-actions-tip': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-page-used': ['/chat/dash/[ref]'],
  'ask-page-used-sheet': ['/chat/dash/[ref]'],
  'ask-box-rows': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-box-commands': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-box-scope': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-think-on': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-think-mockup': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-think-cost': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-think-session': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-think-session-answered': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-think-fallback': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-box-workspaces': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-dash-new-models': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-dash-new-model-failed': ['/chat/dash', '/chat/dash/[ref]'],
  'ask-page-models': ['/chat/dash', '/chat/dash/[ref]'],
  'learn-clips': ['/learn/clips'],
  'learn-clips-empty': ['/learn/clips'],
  'learn-subject-clips': ['/learn/s/[id]/clips'],
  'learn-subject-clips-empty': ['/learn/s/[id]/clips'],
  'you-shell': ['/you/personality', '/you/work'],
  'you-details': ['/you/details'],
  'you-details-empty': ['/you/details'],
  'you-details-edit': ['/you/details'],
  'you-details-edit-adding': ['/you/details'],
  'you-details-edit-rename': ['/you/details'],
  'you-details-edit-remove': ['/you/details'],
  'you-details-error': ['/you/details'],
  'you-places': ['/you/places'],
  'you-places-empty': ['/you/places'],
  'you-places-map': ['/you/places'],
  'you-places-map-tooltip': ['/you/places'],
  'you-places-map-empty': ['/you/places'],
  'you-places-add': ['/you/places'],
  'you-place': ['/you/places/[id]'],
  'you-place-map': ['/you/places/[id]'],
  'you-place-map-placing': ['/you/places/[id]'],
  'you-place-map-error': ['/you/places/[id]'],
  'you-place-form': ['/you/places/[id]/edit'],
  'you-insights': ['/you/insights'],
  'you-insights-evidence': ['/you/insights'],
  'you-insights-look-again': ['/you/insights'],
  'you-insights-why': ['/you/insights'],
  'you-insights-chats': ['/you/insights'],
  'you-insights-now': ['/you/insights'],
  'you-insights-prediction': ['/you/insights'],
  'you-insights-fired': ['/you/insights'],
  'you-insights-fired-evidence': ['/you/insights'],
  'you-insights-earlier': ['/you/insights'],
  'you-insights-area': ['/you/insights'],
  'you-insights-area-empty': ['/you/insights'],
  'you-insights-running': ['/you/insights'],
  'you-insights-failed': ['/you/insights'],
  'you-insights-empty': ['/you/insights'],
  'you-insights-loading': ['/you/insights'],
  'you-ask': ['/you/ask'],
  'you-ask-tab': ['/you/ask'],
  'you-ask-hover': ['/you/ask'],
  'you-ask-empty': ['/you/ask'],
  'you-ask-answered': ['/you/ask'],
  'you-ask-edit': ['/you/ask'],
  'you-ask-skipped': ['/you/ask'],
  'you-ask-error': ['/you/ask'],
  'you-ask-loading': ['/you/ask'],
  'you-ask-running': ['/you/ask'],
  'you-ask-ask-failed': ['/you/ask'],
  'you-council': ['/you/council'],
  'you-council-empty': ['/you/council'],
  'you-council-held': ['/you/council'],
  'you-council-loading': ['/you/council'],
  'you-council-mentor': ['/you/council/mentors/[key]'],
  'you-council-mentor-waiting': ['/you/council/mentors/[key]'],
  'you-council-mentor-about': ['/you/council/mentors/[key]'],
  'you-board': ['/you/council/decisions'],
  'you-board-empty': ['/you/council/decisions'],
  'you-board-asks': ['/you/council/decisions'],
  'you-board-asks-error': ['/you/council/decisions'],
  'you-board-reviews': ['/you/council/decisions'],
  'you-board-reviews-error': ['/you/council/decisions'],
  'you-board-due': ['/you/council/decisions'],
  'you-board-meeting-reviewed': ['/you/council/[id]'],
  'you-board-running': ['/you/council/decisions'],
  'you-board-loading': ['/you/council/decisions'],
  'you-board-ask': ['/you/council/decisions'],
  'you-board-ask-error': ['/you/council/decisions'],
  'you-board-start': ['/you/council/decisions'],
  'you-board-start-error': ['/you/council/decisions'],
  'you-board-start-running': ['/you/council/decisions'],
  'you-board-advisors': ['/you/council/advisors'],
  'you-board-advisors-add': ['/you/council/advisors'],
  'you-board-advisors-building': ['/you/council/advisors'],
  'you-board-advisors-failed': ['/you/council/advisors'],
  'you-board-advisors-loading': ['/you/council/advisors'],
  'you-board-advisor': ['/you/council/advisors/[key]'],
  'you-board-advisor-record': ['/you/council/advisors/[key]'],
  'you-board-advisor-record-empty': ['/you/council/advisors/[key]'],
  'you-board-advisor-sources': ['/you/council/advisors/[key]'],
  'you-board-advisor-building': ['/you/council/advisors/[key]'],
  'you-board-advisor-failed': ['/you/council/advisors/[key]'],
  'you-board-advisor-avatar': ['/you/council/advisors/[key]'],
  'you-board-advisor-loading': ['/you/council/advisors/[key]'],
  'you-board-advisor-talk': ['/you/council/advisors/[key]'],
  'you-board-advisor-talk-empty': ['/you/council/advisors/[key]'],
  'you-board-advisor-talk-error': ['/you/council/advisors/[key]'],
  'you-board-advisor-talk-running': ['/you/council/advisors/[key]'],
  'you-board-advisor-talk-loading': ['/you/council/advisors/[key]'],
  'you-board-panel': ['/you/council/advisors/panels/[id]'],
  'you-board-panel-delete': ['/you/council/advisors/panels/[id]'],
  'you-board-panel-empty': ['/you/council/advisors/panels/[id]'],
  'you-board-meeting-called': ['/you/council/[id]'],
  'you-board-meeting': ['/you/council/[id]'],
  'you-board-meeting-memos': ['/you/council/[id]'],
  'you-board-meeting-running': ['/you/council/[id]'],
  'you-board-meeting-failed': ['/you/council/[id]'],
  'you-board-meeting-loading': ['/you/council/[id]'],
  'you-board-meeting-debate': ['/you/council/[id]'],
  'you-board-meeting-assumed': ['/you/council/[id]'],
  'you-board-meeting-debate-running': ['/you/council/[id]'],
  'you-board-decision': ['/you/council/[id]'],
  'you-board-decision-popover': ['/you/council/[id]'],
  'you-board-decision-running': ['/you/council/[id]'],
  'you-board-decision-empty': ['/you/council/[id]'],
  'you-board-decision-steelman': ['/you/council/[id]'],
  'you-board-meeting-decided': ['/you/council/[id]'],
  'you-board-meeting-decision-change': ['/you/council/[id]'],
  'you-board-meeting-decision-error': ['/you/council/[id]'],
  'you-board-make': ['/you/council/[id]'],
  'you-board-make-steps': ['/you/council/[id]'],
  'you-board-make-steps-error': ['/you/council/[id]'],
  'you-board-make-made': ['/you/council/[id]'],
  'you-personality-test': ['/you/personality/test'],
  'you-personality-scores': ['/you/personality/test'],
  'you-personality-add-type': ['/you/personality/test'],
  'you-personality': ['/you/personality'],
  'you-personality-reading': ['/you/personality'],
  'you-personality-empty': ['/you/personality'],
  'learn-idea-space': ['/learn/space'],
  'learn-idea-space-domains': ['/learn/space'],
  'learn-idea-space-card': ['/learn/space'],
  'learn-idea-space-dense': ['/learn/space'],
  'learn-idea-space-place': ['/learn/space'],
  'learn-idea-space-replay': ['/learn/space'],
  'learn-idea-space-lights': ['/learn/space'],
  'learn-idea-space-around': ['/learn/space'],
  'learn-idea-space-territory': ['/learn/space'],
  'learn-idea-space-territory-hover': ['/learn/space'],
  'learn-idea-space-territory-thin': ['/learn/space'],
  'learn-idea-space-territory-quote': ['/learn/space'],
  'learn-idea-space-layers': ['/learn/space'],
  'learn-idea-space-recording': ['/learn/space'],
  'learn-idea-space-recording-choose': ['/learn/space'],
  'learn-idea-pairs': ['/learn/space/pairs'],
  'learn-idea-pairs-pair': ['/learn/space/pairs/[a]/[b]'],
  'learn-idea-pairs-empty': ['/learn/space/pairs'],
  'learn-idea-pairs-loading': ['/learn/space/pairs'],
  'learn-idea-pairs-error': ['/learn/space/pairs'],
  'learn-idea-space-evidence': ['/learn/space'],
  'learn-idea-space-topics': ['/learn/space'],
  'learn-idea-space-goal': ['/learn/space'],
  'learn-idea-space-goal-next': ['/learn/space'],
  'learn-idea-space-fade': ['/learn/space'],
  'learn-idea-space-fade-empty': ['/learn/space'],
  'learn-idea-space-gaps': ['/learn/space'],
  'learn-idea-space-gaps-thin': ['/learn/space'],
  'learn-idea-space-gaps-empty': ['/learn/space'],
  'learn-idea-space-then': ['/learn/space'],
  'learn-idea-space-then-pick': ['/learn/space'],
  'learn-idea-space-then-thin': ['/learn/space'],
  'dev-inspiration': ['/dev/inspiration'],
  'dev-inspiration-list': ['/dev/inspiration'],
  'dev-inspiration-unread': ['/dev/inspiration'],
  'dev-posts': ['/dev/posts'],
  'dev-posts-wants': ['/dev/posts'],
  'dev-posts-wants-edit': ['/dev/posts'],
  'dev-posts-wants-saving': ['/dev/posts'],
  'dev-posts-drafting': ['/dev/posts'],
  'dev-posts-no-draft': ['/dev/posts'],
  'dev-posts-write': ['/dev/posts'],
  'dev-posts-x': ['/dev/posts'],
  'dev-posts-matched': ['/dev/posts'],
  'dev-posts-send': ['/dev/posts'],
  'dev-posts-thread': ['/dev/posts'],
  'dev-posts-comment': ['/dev/posts'],
  'home-page': ['/home'],
  'home-inbox': ['/home/inbox'],
  'home-watching': ['/home'],
  'home-dash-today': ['/home'],
  'now-dash-today': ['/home'],
  'goals-log-done': ['/home', '/goals/[goalId]'],
  'goals-suggestions': ['/goals/[goalId]'],
  'goals-metrics-props': ['/goals/[goalId]'],
  'goals-metrics-props-form': ['/goals/[goalId]'],
  'goals-metrics-props-form-steps': ['/goals/[goalId]'],
  'goals-metrics-props-form-applications': ['/goals/[goalId]'],
  'goals-metrics-props-menu': ['/goals/[goalId]'],
  'goals-metrics-props-empty': ['/goals/[goalId]'],
  'goals-metrics-props-pending': ['/goals/[goalId]'],
  'goals-metrics-props-error': ['/goals/[goalId]'],
  'timeline-page': ['/timeline'],
  'timeline-year': ['/timeline/year/[year]'],
  'shell-full': ['/home'],
  'shell-status-run': ['/home'],
  'shell-status-run-new': ['/home'],
  'news-issue-digest': ['/news/i/[id]'],
  'news-issue-digest-no-pictures': ['/news/i/[id]'],
  'news-issue-essay': ['/news/i/[id]'],
  'news-issue-original': ['/news/i/[id]'],
  'news-issue-failed': ['/news/i/[id]'],
  'news-issue-confirm': ['/news/i/[id]'],
  'news-issue-confirmed': ['/news/i/[id]'],
  'news-quick-story': ['/news'],
  'news-quick-in-shell': ['/news'],
  'news-quick-essay': ['/news'],
  'news-quick-page': ['/news'],
  'news-quick-page-full': ['/news'],
  'news-quick-caught-up': ['/news'],
  'news-story-grid': ['/news/i/[id]', '/news'],
  'news-story-grid-no-pictures': ['/news/i/[id]', '/news'],
  'shopping-recurring': ['/finances/recurring'],
  'shopping-recurring-empty': ['/finances/recurring'],
  'news-needs-confirming': ['/news/all'],
  'news-now-folds': ['/news'],
  'news-now-folds-failed': ['/news'],
  'news-saved': ['/news/saved'],
  'news-saved-empty': ['/news/saved'],
  'core-cost-hint': ['/shopping/sell', '/shopping/orders/review', '/account/spend'],
  // The $ naming the routine a button hands work to (plan #2459.1).
  'core-routine-hint': ['/dev/plan', '/goals', '/jobs', '/you'],
  'core-spend-estimates': ['/account/spend'],
  'account-spend-overview': ['/account/spend'],
  'account-spend-by-module': ['/account/spend'],
  'account-spend-by-module-open': ['/account/spend'],
  // Spoken replies this month against the voice cap (plan #3006.2), mid-month
  // and once the cap is reached.
  'account-spend-voice': ['/account/spend'],
  'account-spend-voice-paused': ['/account/spend'],
  // Nothing uses the Tooltip yet (plan #1985.1); /dev/ui is where it is reviewed.
  'core-tooltip': ['/dev/ui'],
  // A component surface (COMPONENT_SURFACES); the pages it opens on have their own.
  'core-later-menu': ['/dev/ui'],
  'core-close-buttons': ['/dev/ui'],
  'dev-status-tips': ['/dev/plan', '/dev/ideas', '/dev/inbox', '/dev/bugs'],
  'dev-motion-travel': ['/dev/ui'],
  'dev-motion-settle': ['/dev/ui'],
  'dev-motion-clear': ['/dev/ui'],
  'dash-mark': ['/dev/ui'],
  // The button that started a run, while the run goes (plan #1964.2.1).
  'dash-action-run': ['/dev/ui', '/goals', '/dev/plan'],
  'ui-kit': ['/dev/ui'],
  // A ref link's preview held open (plan #1931.4): in comments, Dash's
  // replies and plan details.
  'ref-preview': ['/dev/plan', '/dev/inbox', '/goals'],
  // The page's heading, path and widths (plan #2815.3), a component surface:
  // every page draws them, and each page has surfaces of its own.
  'shell-page-header': ['/dev/ui'],
  // The per-day bar chart (plan #2036.1), made for the two usage pages: drawn
  // with data, the readout held on a day, and a period with nothing in it.
  'usage-day-bars': ['/dev/usage', '/account/spend'],
  'usage-day-bars-readout': ['/dev/usage', '/account/spend'],
  'usage-day-bars-empty': ['/dev/usage', '/account/spend'],
  'todo-day-close': ['/todo'],
  'todo-day-closed': ['/todo'],
  'todo-agenda-header': ['/todo'],
  'todo-agenda-rows': ['/todo'],
  'todo-task-files': ['/todo', '/todo/all'],
  'todo-task-tags': ['/todo', '/todo/all'],
  'todo-task-tags-picker': ['/todo', '/todo/all'],
  'todo-task-tags-hover': ['/todo', '/todo/all'],
  // The agenda narrowed to one tag, and a tag nothing carries (plan #2340.3).
  'todo-agenda-tagged': ['/todo'],
  'todo-agenda-tagged-more': ['/todo', '/todo/all'],
  'todo-agenda-tagged-empty': ['/todo'],
  'todo-agenda-schedule': ['/todo'],
  'news-quick-got-through': ['/news'],
  'news-quick-got-through-loaded': ['/news'],
  'home-arrival': ['/home'],
  'home-finished-day': ['/home'],
  'home-finished-day-rest': ['/home'],
  'anatomy-list': ['/dev/ui'],
  'anatomy-detail': ['/dev/ui'],
  'anatomy-dashboard': ['/dev/ui'],
  'anatomy-settings': ['/dev/ui'],
  'anatomy-compose': ['/dev/ui'],
  'pattern-list': ['/dev/ui'],
  'pattern-detail': ['/dev/ui'],
  'pattern-deck': ['/dev/ui'],
  'pattern-thread': ['/dev/ui'],
  'pattern-tabbed': ['/dev/ui'],
  'pattern-rail': ['/dev/ui'],
  'pattern-sections': ['/dev/ui'],
  'pattern-conversation': ['/dev/ui'],
  'pattern-messaging': ['/dev/ui'],
  'pattern-messaging-list': ['/dev/ui'],
  'front-door': ['/'],
  'auth-login': ['/login'],
  'auth-signup': ['/signup'],
  'auth-reset-password': ['/reset-password'],
  'auth-code-error': ['/auth/auth-code-error'],
  'auth-consent': ['/oauth/consent'],
  'legal-privacy': ['/privacy'],
  'legal-terms': ['/terms'],
  'onboarding-welcome': ['/onboarding'],
  'onboarding-gmail': ['/onboarding'],
  'share-form': ['/s/[token]'],
  'open-missing': ['/open/[ref]'],
  // A workspace's not-found.tsx and error.tsx (plan #1923). They draw no page
  // of their own, so they stand on /open, the one page whose whole content is
  // a row that is no longer there.
  'route-not-found': ['/open/[ref]'],
  'route-error': ['/open/[ref]'],
  'account': ['/account'],
  'account-notifications': ['/account'],
  'account-notifications-finish': ['/account'],
  'account-notifications-finish-loading': ['/account'],
  'account-notifications-finish-error': ['/account'],
  'account-workspaces': ['/account'],
  'account-activity': ['/account'],
  'account-capture-token-made': ['/account'],
  'home-week': ['/home/week', '/home/week/[week]'],
  'home-week-none': ['/home/week', '/home/week/[week]'],
  'dev-bugs': ['/dev/bugs'],
  'dev-changelog': ['/dev/changelog'],
  'dev-changelog-screens': ['/dev/changelog'],
  'dev-ideas': ['/dev/ideas'],
  'dev-ideas-empty': ['/dev/ideas'],
  'dev-projects': ['/dev/projects'],
  'dev-projects-picker': ['/dev/projects'],
  'dev-projects-search-empty': ['/dev/projects'],
  'dev-projects-narrow-token': ['/dev/projects'],
  'dev-projects-add-error': ['/dev/projects'],
  'dev-projects-archive': ['/dev/projects'],
  'dev-projects-comments': ['/dev/projects'],
  'dev-projects-empty': ['/dev/projects'],
  'dev-project-plan': ['/dev/projects/[id]'],
  'dev-project-plan-unread': ['/dev/projects/[id]'],
  'dev-project-plan-failed': ['/dev/projects/[id]'],
  'dev-project-plan-no-token': ['/dev/projects/[id]'],
  'dev-project-plan-checks-only': ['/dev/projects/[id]'],
  'dev-project-plan-loading': ['/dev/projects/[id]'],
  'dev-now': ['/dev/plan', '/dev/projects/[id]'],
  'dev-now-waiting': ['/dev/plan', '/dev/projects/[id]'],
  'dev-now-stale': ['/dev/plan', '/dev/projects/[id]'],
  'dev-now-empty': ['/dev/plan', '/dev/projects/[id]'],
  'dev-raised': ['/dev/raised'],
  // Mockup pictures under a question's options (plan #2810.2).
  'dev-question-mockups': ['/dev/raised', '/dev/plan', '/dev/plan/[number]'],
  'dev-question-mockups-loading': ['/dev/raised', '/dev/plan', '/dev/plan/[number]'],
  'dev-question-mockups-failed': ['/dev/raised', '/dev/plan', '/dev/plan/[number]'],
  'dev-question-mockups-viewer': ['/dev/raised', '/dev/plan', '/dev/plan/[number]'],
  'dev-inbox': ['/dev/inbox'],
  'dev-settings': ['/dev/settings'],
  'goals-settings': ['/goals/settings'],
  'learn-settings': ['/learn/settings'],
  'dev-runner-crew': ['/dev/raised', '/dev/settings'],
  'dev-specs': ['/dev/specs'],
  'dev-specs-interview-empty': ['/dev/specs'],
  'dev-specs-interview-half': ['/dev/specs'],
  'dev-specs-interview-drafted': ['/dev/specs'],
  'dev-spec': ['/dev/specs/[slug]'],
  'dev-ui-review': ['/dev/ui/review'],
  'dev-usage': ['/dev/usage'],
  'dev-usage-empty': ['/dev/usage'],
  'dev-lookup-caps': ['/dev/usage/lookups'],
  'dev-lookup-caps-open': ['/dev/usage/lookups'],
  'dev-lookup-caps-empty': ['/dev/usage/lookups'],
  'dev-modules': ['/dev/modules'],
  'dev-module': ['/dev/modules/[id]'],
  'dev-module-ideas': ['/dev/modules/[id]'],
  'goals-run': ['/goals/runs/[runId]'],
  'dev-plan-run': ['/dev/plan/runs/[runId]'],
  'run-lines': ['/goals/runs/[runId]', '/dev/plan/[number]'],
  'jobs-activity': ['/jobs/activity'],
  'jobs-answers': ['/jobs/answers'],
  'jobs-thoughts': ['/jobs/settings'],
  'jobs-settings-linkedin': ['/jobs/settings'],
  'jobs-settings-linkedin-preview': ['/jobs/settings'],
  'jobs-settings-linkedin-applying': ['/jobs/settings'],
  'jobs-settings-linkedin-error': ['/jobs/settings'],
  'jobs-settings-linkedin-empty': ['/jobs/settings'],
  'jobs-onboarding': ['/jobs/onboarding'],
  'jobs-case-page': ['/jobs/p/[slug]'],
  'mail-message': ['/mail/[id]'],
  // A researched topic (plan #2023.4): ready, and its hidden parts.
  'learn-brief': ['/learn/b/[id]'],
  'learn-brief-new-sources': ['/learn/b/[id]'],
  'learn-brief-researching': ['/learn/b/[id]'],
  'learn-brief-failed': ['/learn/b/[id]'],
  'learn-brief-quote-source': ['/learn/b/[id]'],
  'learn-brief-short-answer-editor': ['/learn/b/[id]'],
  'learn-brief-topics': ['/learn/b/[id]'],
  'learn-brief-goal-empty': ['/learn/b/[id]'],
  'learn-brief-goal-pending': ['/learn/b/[id]'],
  'learn-brief-goal-error': ['/learn/b/[id]'],
  'learn-now-briefs': ['/learn/now'],
  'learn-concept': ['/learn/c/[id]'],
  'learn-concept-evidence': ['/learn/c/[id]'],
  'learn-concept-all-consumed': ['/learn/c/[id]'],
  // /learn/save opened empty is the save box this surface draws above the lists.
  'learn-lists': ['/learn/lists', '/learn/save'],
  'learn-vital': ['/learn/vital'],
  'learn-vital-empty': ['/learn/vital'],
  'learn-vital-section': ['/learn/vital/[section]'],
  'learn-vital-section-searched': ['/learn/vital/[section]'],
  'learn-opening': ['/learn/opening/[id]'],
  'learn-quiz': ['/learn/quiz/[id]'],
  'learn-quiz-take': ['/learn/quiz/[id]/take'],
  'learn-external': ['/learn/settings/external'],
  'learn-external-new': ['/learn/settings/external'],
  'learn-external-item': ['/learn/settings/external/[id]'],
  'learn-external-score': ['/learn/settings/external/[id]'],
  'learn-reading': ['/learn/r/[id]'],
  'learn-reading-text': ['/learn/r/[id]'],
  'learn-reading-summary': ['/learn/r/[id]'],
  'learn-reading-chat': ['/learn/r/[id]'],
  'learn-reading-unreadable': ['/learn/r/[id]'],
  'learn-reading-check': ['/learn/r/[id]'],
  'learn-reading-check-own': ['/learn/r/[id]'],
  'learn-piece': ['/learn/s/[id]/p/[piece]'],
  'learn-piece-predict': ['/learn/s/[id]/p/[piece]'],
  'learn-piece-predict-answered': ['/learn/s/[id]/p/[piece]'],
  'learn-piece-cell-check': ['/learn/s/[id]/p/[piece]'],
  'learn-piece-check-asked': ['/learn/s/[id]/p/[piece]'],
  'learn-piece-check-hint': ['/learn/s/[id]/p/[piece]'],
  'learn-piece-held': ['/learn/s/[id]/p/[piece]'],
  'learn-figure-table': ['/learn/s/[id]/p/[piece]'],
  'learn-figure-compare': ['/learn/s/[id]/p/[piece]'],
  'learn-figure-source-figure': ['/learn/s/[id]/p/[piece]'],
  'learn-figure-chart': ['/learn/s/[id]/p/[piece]'],
  'learn-figure-chart-missing': ['/learn/s/[id]/p/[piece]'],
  'learn-figure-wanted': ['/learn/s/[id]/p/[piece]'],
  'learn-figure-explorable': ['/learn/s/[id]/p/[piece]'],
  'learn-figure-explorable-supply-demand': ['/learn/s/[id]/p/[piece]'],
  'learn-figure-flow': ['/learn/s/[id]/p/[piece]'],
  'learn-figure-cycle': ['/learn/s/[id]/p/[piece]'],
  'learn-figure-tree': ['/learn/s/[id]/p/[piece]'],
  'learn-figure-two-by-two': ['/learn/s/[id]/p/[piece]'],
  'learn-figure-timeline': ['/learn/s/[id]/p/[piece]'],
  'learn-figure-map': ['/learn/s/[id]/p/[piece]'],
  'learn-figure-map-undated': ['/learn/s/[id]/p/[piece]'],
  'learn-figure-map-pressed': ['/learn/s/[id]/p/[piece]'],
  'learn-probe': ['/learn/s/[id]/probe'],
  'learn-probe-question': ['/learn/s/[id]/probe'],
  'learn-probe-answered': ['/learn/s/[id]/probe'],
  'learn-probe-dont-know': ['/learn/s/[id]/probe'],
  'learn-probe-hint': ['/learn/s/[id]/probe'],
  'learn-videos': ['/learn/videos'],
  'learn-video': ['/learn/videos/[videoId]'],
  'learn-youtube-channel': ['/learn/youtube/[slug]'],
  'learn-youtube-playlist': ['/learn/youtube/p/[id]'],
  'learn-youtube-video': ['/learn/youtube/v/[videoId]'],
  'learn-essays': ['/learn/essays'],
  'learn-essays-empty': ['/learn/essays'],
  'learn-essay': ['/learn/e/[id]'],
  'learn-essay-changed': ['/learn/e/[id]'],
  'learn-essay-rephrase': ['/learn/e/[id]'],
  'learn-essay-study-empty': ['/learn/e/[id]'],
  'learn-essay-research': ['/learn/e/[id]'],
  'learn-essay-finish': ['/learn/e/[id]'],
  'learn-essay-publish': ['/learn/e/[id]'],
  'learn-essay-marks': ['/learn/e/[id]'],
  'learn-essay-notes': ['/learn/e/[id]'],
  'learn-essay-brief': ['/learn/e/[id]'],
  'learn-essay-interview': ['/learn/e/[id]'],
  'learn-essay-notes-map': ['/learn/e/[id]'],
  'learn-essay-draft-from-notes': ['/learn/e/[id]'],
  'learn-essay-merge': ['/learn/e/[id]'],
  'learn-essay-merge-empty': ['/learn/e/[id]'],
  'learn-essay-merge-loading': ['/learn/e/[id]'],
  'learn-essay-merge-preview': ['/learn/e/[id]'],
  'learn-essay-merge-saving': ['/learn/e/[id]'],
  'learn-essay-merge-error': ['/learn/e/[id]'],
  'learn-plan-finished': ['/learn/s/[id]'],
  'learn-subject-plan': ['/learn/s/[id]'],
  'learn-subject-conversations': ['/learn/s/[id]'],
  'learn-subject-prepare': ['/learn/s/[id]'],
  'learn-subject-prepare-starting': ['/learn/s/[id]'],
  'learn-subject-prepare-failed': ['/learn/s/[id]'],
  'learn-subject-prepare-finished': ['/learn/s/[id]'],
  'learn-subject-prepare-empty': ['/learn/s/[id]'],
  'learn-subject-prepare-start': ['/learn/s/[id]'],
  'learn-subject-prepare-start-pending': ['/learn/s/[id]'],
  'learn-subject-prepare-sources-empty': ['/learn/s/[id]'],
  'learn-subject-prepare-sources-folded': ['/learn/s/[id]'],
  'learn-subject-sources-unbuilt': ['/learn/s/[id]'],
  'learn-subject-sources-unbuilt-none': ['/learn/s/[id]'],
  'learn-subject-prepare-direction': ['/learn/s/[id]'],
  'learn-subject-prepare-branch': ['/learn/s/[id]'],
  'news-all': ['/news/all'],
  'news-settings': ['/news/settings'],
  'todo-all': ['/todo/all'],
  'todo-all-tagged': ['/todo/all'],
  'todo-settings': ['/todo/settings'],
  'todo-waiting': ['/todo/waiting'],
  'shopping-dashboard': ['/finances/spending'],
  'shopping-dashboard-empty': ['/finances/spending'],
  'finances-spending': ['/finances/spending'],
  'finances-spending-month-held': ['/finances/spending'],
  'finances-spending-month-empty': ['/finances/spending'],
  'finances-spending-categories': ['/finances/spending'],
  'finances-spending-merchants': ['/finances/spending'],
  'finances-spending-merchant-open': ['/finances/spending'],
  'finances-spending-charges': ['/finances/spending'],
  'finances-spending-no-charges': ['/finances/spending'],
  'finances-spending-loading': ['/finances/spending'],
  'finances-spending-error': ['/finances/spending'],
  'shopping-recurring-from-charges': ['/finances/recurring'],
  'finances-accounts': ['/finances/accounts'],
  'finances-accounts-empty': ['/finances/accounts'],
  'finances-accounts-chart-hover': ['/finances/accounts'],
  'finances-accounts-stale': ['/finances/accounts'],
  'finances-accounts-sign-in': ['/finances/accounts'],
  'finances-accounts-read-failed': ['/finances/accounts'],
  'finances-accounts-loading': ['/finances/accounts'],
  'finances-accounts-error': ['/finances/accounts'],
  'finances-review': ['/finances/accounts'],
  'finances-review-charges': ['/finances/accounts'],
  'finances-review-account': ['/finances/accounts'],
  'finances-review-quiet': ['/finances/accounts'],
  'finances-review-failed': ['/finances/accounts'],
  'finances-review-first': ['/finances/accounts'],
  'finances-review-loading': ['/finances/accounts'],
  'finances-account-card': ['/finances/accounts/[id]'],
  'finances-account-loan': ['/finances/accounts/[id]'],
  'finances-account-brokerage': ['/finances/accounts/[id]'],
  'finances-settings': ['/finances/settings'],
  'finances-settings-empty': ['/finances/settings'],
  'finances-settings-link-menu': ['/finances/settings'],
  'finances-settings-row-menu': ['/finances/settings'],
  'finances-settings-import-preview': ['/finances/settings'],
  'finances-settings-import-empty': ['/finances/settings'],
  'finances-settings-import-error': ['/finances/settings'],
  'finances-settings-add-account': ['/finances/settings'],
  'finances-account-import': ['/finances/accounts/[id]'],
  'finances-account-manual': ['/finances/accounts/[id]'],
  'finances-account-manual-reading': ['/finances/accounts/[id]'],
  'finances-settings-near-limit': ['/finances/settings'],
  'finances-settings-saving': ['/finances/settings'],
  'finances-settings-error': ['/finances/settings'],
  'shopping-order': ['/shopping/orders/[id]'],
  'shopping-returns': ['/shopping/inventory/returns'],
  'shopping-saved': ['/shopping/saved'],
  'shopping-list-adds': ['/shopping/orders', '/shopping/inventory'],
  'shopping-saved-item': ['/shopping/saved/[id]'],
  'shopping-settings': ['/shopping/settings'],
  'shopping-shares': ['/shopping/share'],
  'shopping-share': ['/shopping/share/[id]'],
  'shopping-share-families': ['/shopping/share/families'],
  'vault-map': ['/vault/map'],
  'vault-map-ideas': ['/vault/map'],
  'vault-map-ideas-sort': ['/vault/map'],
  'vault-map-ideas-empty': ['/vault/map'],
  'vault-map-ideas-loading': ['/vault/map'],
  'vault-map-ideas-error': ['/vault/map'],
  'vault-theme': ['/vault/map/[id]'],
  'vault-maya': ['/vault/maya'],
  'vault-maya-thread': ['/vault/maya/[id]'],
  'vault-settings': ['/vault/settings'],
  'learn-cell-answer-figure-fill': ['/learn/now'],
  'learn-cell-answer-figure-fill-graded': ['/learn/now'],
  'learn-cell-answer-figure-predict': ['/learn/now'],
  'learn-cell-answer-figure-pick': ['/learn/now'],
  'learn-cell-answer-figure-pick-reasoning': ['/learn/now'],
  'learn-figure-explorable-bid-rent': ['/learn/s/[id]/p/[piece]'],
  'learn-figure-explorable-agglomeration': ['/learn/s/[id]/p/[piece]'],
  'learn-cell-answer-figure-move-bid-rent': ['/learn/now'],
  'learn-cell-answer-figure-move-agglomeration': ['/learn/now'],
};

/**
 * Shared components drawn by a surface of their own, which a change to them
 * is looked at in instead of every page that imports them (plan #1708).
 *
 * The Ask Dash thread is imported by the shell, so following its importers
 * reached the root layout and named nearly every surface in the gallery. Its
 * surface draws the thread in each state it has, and that is the check a
 * change to it needs. The walk up from a changed file stops at a file listed
 * here (lib/preview/importers.ts), so a file only it imports, such as a piece
 * of the reply, stops there too.
 *
 * A file that imports one of these is not covered by it. The Ask Dash sheet
 * (components/shell/ask-dash.tsx) is the shell's too, and reached every
 * surface in the gallery the same way (plan #1658); a change to the sheet is
 * looked at in ask-dash-rows, which draws it open over a page with the
 * newest thing it does.
 *
 * The shell is the widest of them. Every workspace's layout mounts it, so a
 * piece only the shell uses (the search bar, the Ask Dash button, the Dash
 * mark beside it) used to name all of the 189 surfaces under those layouts,
 * and a step that changed the mark waited on a check of each one (#1702).
 * `shell-full` draws the shell around a page, which is where such a change
 * shows. A piece a page imports for itself still reaches that page.
 */
export const COMPONENT_SURFACES: Readonly<Record<string, readonly string[]>> = {
  // A subject's preparation block (plan #2276.2), drawn at each stage of a run.
  'learn-subject-prepare': ['app/learn/s/[id]/prepare.tsx'],
  // The header and its presses (plan #2307.1).
  'learn-subject-header': ['app/learn/s/[id]/header.tsx'],
  'learn-subject-archived': ['app/learn/s/[id]/archive.tsx'],
  'learn-subjects-header': ['app/learn/know/subjects-header.tsx'],
  'learn-subject-prepare-starting': ['app/learn/s/[id]/prepare.tsx'],
  'learn-subject-prepare-failed': ['app/learn/s/[id]/prepare.tsx'],
  'learn-subject-prepare-finished': ['app/learn/s/[id]/prepare.tsx'],
  'learn-subject-prepare-empty': ['app/learn/s/[id]/prepare.tsx'],
  // What a finished preparation leaves (plan #2276.6): Start here and Sources.
  'learn-subject-prepare-start': ['app/learn/s/[id]/sources.tsx'],
  'learn-subject-prepare-start-pending': ['app/learn/s/[id]/sources.tsx'],
  'learn-subject-prepare-sources-empty': ['app/learn/s/[id]/sources.tsx'],
  'learn-subject-prepare-sources-folded': ['app/learn/s/[id]/sources.tsx'],
  'learn-subject-sources-unbuilt': ['app/learn/s/[id]/sources.tsx'],
  'learn-subject-sources-unbuilt-none': ['app/learn/s/[id]/sources.tsx'],
  // Add a source (plan #2307.4), closed, open, fetching and failed.
  'learn-subject-add-source': ['app/learn/s/[id]/add-source.tsx'],
  'learn-subject-add-source-open': ['app/learn/s/[id]/add-source.tsx'],
  'learn-subject-add-source-fetching': ['app/learn/s/[id]/add-source.tsx'],
  'learn-subject-add-source-error': ['app/learn/s/[id]/add-source.tsx'],
  'learn-subject-prepare-direction': ['app/learn/s/[id]/direction.tsx'],
  'learn-subject-prepare-branch': ['app/learn/s/[id]/prepare.tsx'],
  // The one thread (plan #1964.3), with a subject or none: a change to it is
  // looked at here and on the dev-comment-thread surfaces, rather than on
  // every page that draws a thread.
  'ask-dash-thread': ['components/thread/thread.tsx', 'components/talk/reply-chart.tsx'],
  // The charts an answer draws (plan #3050.2.1): lines, areas, a sortable
  // table, and a chart opened full screen with its tooltip showing.
  'ask-dash-charts': ['components/talk/reply-chart.tsx'],
  'ask-dash-charts-full': ['components/talk/reply-chart.tsx'],
  // The files an answer's code made, under it (plan #3050.3.2).
  'ask-dash-made-files': ['components/thread/thread.tsx', 'components/attachments/ask-turn-files.tsx'],
  // A saved page or file attached by reference, as a card under the answer (plan #3050.4).
  'ask-dash-attached': ['components/thread/thread.tsx', 'components/talk/attached-cards.tsx'],
  'chat-people-thread-attached': ['components/talk/attached-cards.tsx'],
  // The box open with files added and the $ beside Send (plan #1716).
  'ask-dash-files': ['components/thread/thread.tsx'],
  'ask-dash-waiting': ['components/thread/thread.tsx'],
  // A question sent while Dash answers, held under the answer (plan #2988.2).
  'ask-dash-held': ['components/thread/thread.tsx'],
  // A comment's body (plan #2815.3), which the thread draws on every row and
  // which reached 57 surfaces through it and the two pages that quote one.
  'dev-comment-thread': ['components/dev/comment-body.tsx'],
  'ask-dash-rows': ['components/shell/ask-dash.tsx'],
  // The sheet's row of chats and the chat open in it (plan #2981).
  'ask-dash-new': ['components/shell/ask-dash.tsx', 'components/shell/ask-dash-chats.tsx'],
  'ask-dash-chat': ['components/shell/ask-dash.tsx', 'components/shell/ask-dash-chats.tsx'],
  'ask-dash-group': ['components/shell/ask-dash-chats.tsx'],
  'ask-dash-earlier': ['components/shell/ask-dash.tsx'],
  'ask-dash-chat-name': ['components/shell/ask-dash-chats.tsx'],
  // Dash's box: @ rows, / commands and the scope chip (plan #1899.5).
  'ask-box-rows': ['components/talk/ask-box.tsx'],
  // The $ hint found by the action it prices: drawn on its own surface, as
  // every paid button in the app imports it (plan #1716).
  'core-cost-hint': ['components/ui/paid-hint.tsx'],
  // The shared tooltip (plan #1985.1).
  'core-tooltip': ['components/ui/tooltip.tsx'],
  // Later's one menu (plan #1957.2), which Todo, Goals and the Dev Inbox open.
  'core-later-menu': ['components/inbox/snooze-menu.tsx'],
  // The four words that close a row (plan #1957.3), which every workspace's
  // closing buttons draw.
  'core-close-buttons': ['components/inbox/close-button.tsx'],
  // The pictures under a question's options (plan #2810.2).
  'dev-question-mockups': ['components/dev/mockups.tsx'],
  // The agenda's borrowed rows (plan #1957.9), with the one Later menu.
  'todo-agenda-rows': ['components/todo/agenda-item-row.tsx'],
  // Tags on a todo row (plan #2340.2), at rest, picking and pointed at.
  'todo-task-tags': ['components/todo/task-tags.tsx'],
  'todo-task-tags-picker': ['components/todo/task-tags.tsx'],
  'todo-task-tags-hover': ['components/todo/task-tags.tsx'],
  // The tag filter's chips and its empty list (plan #2340.3).
  'todo-agenda-tagged': ['components/todo/tag-filter.tsx', 'components/todo/agenda-piles.tsx'],
  'todo-agenda-tagged-more': ['components/todo/tag-filter.tsx'],
  'todo-agenda-tagged-empty': ['components/todo/tag-filter.tsx'],
  // The agenda's days from the one schedule (plan #3027.1).
  'todo-agenda-schedule': ['components/todo/agenda-piles.tsx'],
  // A row's state with its tip (plan #1985.5), which every dev queue and
  // Goals draw through the same label.
  'dev-status-tips': ['components/dev/state-label.tsx'],
  // The count of comments on a row (plan #2815.3), drawn by the plan tree's
  // row on every page with a tree: 153 surfaces. The tree surface has a row
  // with two comments.
  'dev-plan-tree': ['components/dev/comment-count.tsx'],
  'shell-full': ['components/shell/app-shell.tsx'],
  // The frame every page draws (plan #2815.3). Each of these reached 700 to
  // 850 surfaces, so a change to one is looked at once, where the header is
  // drawn in each state and the page in both widths.
  'shell-page-header': [
    'components/shell/page-header.tsx',
    'components/shell/breadcrumb.tsx',
    'components/shell/back-link.tsx',
    'components/shell/page-width.tsx',
  ],
  'shell-account-menu': ['components/shell/account-menu.tsx', 'components/shell/mail-check.tsx'],
  // Check mail's other states (plans #3019, #3019.1).
  'shell-account-menu-mail-problems': ['components/shell/mail-check.tsx'],
  'shell-account-menu-mail-none': ['components/shell/mail-check.tsx'],
  // The status line while a run is going (plan #1964.2.3).
  'shell-status-run': ['components/shell/status-line.tsx', 'components/runs/use-going-run-line.ts'],
  'shell-status-run-new': ['components/shell/status-line.tsx'],
  // The one Inbox component (plan #1937.4), drawn from its row shape.
  'inbox-page': ['components/inbox/inbox-page.tsx'],
  // The capture panels, which every shell mounts: the one box, and capture
  // aimed at a kind by an Add button (plan #1950.1) or the header's notes
  // button (plan #1950.5).
  'shell-capture': ['components/shell/capture.tsx'],
  'shell-capture-aimed': ['components/shell/capture-aim.tsx', 'components/shell/feedback-button.tsx'],
  // Shopping's Add buttons and the capture they aim (plan #1950.3.1).
  'shopping-list-adds': ['app/shopping/list-adds.tsx', 'components/shell/aim-button.tsx'],
  'shell-capture-aimed-jobs-learn': ['components/shell/capture-aim.tsx'],
  // The receipt photo and barcode scan inside aimed capture (plan #1950.3.2).
  'shell-capture-aimed-camera': ['components/shell/capture-camera.tsx'],
  // The "What did you do?" box on Home and each goal's page (plan #1740),
  // drawn filed, empty and on a goal.
  'goals-log-done': ['components/goals/log-done.tsx'],
  // A goal's lists (plan #2330.3): the chips, the panel in each state and a list's tab.
  'goals-lists': ['app/goals/[goalId]/goal-lists.tsx'],
  'goals-lists-panel': ['app/goals/[goalId]/goal-lists.tsx'],
  'goals-lists-panel-linked': ['app/goals/[goalId]/goal-lists.tsx'],
  'goals-lists-panel-error': ['app/goals/[goalId]/goal-lists.tsx'],
  'goals-lists-panel-empty': ['app/goals/[goalId]/goal-lists.tsx'],
  'goals-lists-panel-loading': ['app/goals/[goalId]/goal-lists.tsx'],
  'goals-lists-tab': ['app/goals/[goalId]/goal-lists.tsx'],
  'goals-lists-panel-gallery': ['app/goals/[goalId]/goal-list-views.tsx'],
  'goals-lists-panel-calendar': ['app/goals/[goalId]/goal-list-views.tsx'],
  'goals-lists-panel-calendar-day': ['app/goals/[goalId]/goal-list-views.tsx'],
  'goals-lists-panel-calendar-empty': ['app/goals/[goalId]/goal-list-views.tsx'],
  'goals-lists-panel-map': ['app/goals/[goalId]/goal-list-views.tsx'],
  'goals-lists-panel-map-pin': ['app/goals/[goalId]/goal-list-views.tsx'],
  'goals-lists-panel-map-empty': ['app/goals/[goalId]/goal-list-views.tsx'],
  'goals-lists-panel-map-failed': ['app/goals/[goalId]/goal-list-views.tsx'],
  // A goal's Suggestions section (plan #1739), drawn full and empty.
  'goals-suggestions': ['app/goals/[goalId]/goal-suggestions.tsx'],
  // A goal's metrics in its properties column (plan #2084.3), drawn with
  // each part open on a surface of its own.
  'goals-metrics-props': ['app/goals/[goalId]/metrics-property.tsx'],
  // A goal's metrics as bar charts (plan #2084.2), drawn with each hidden part.
  'goals-metrics': ['app/goals/[goalId]/goal-metrics.tsx'],
  // A goal's dashboard tiles (plan #2778.2), drawn with each hidden part.
  'goal-dashboard-tiles': ['app/goals/[goalId]/dashboard-tiles.tsx'],
  'goal-dashboard-tiles-add': ['app/goals/[goalId]/dashboard-tiles.tsx'],
  'goal-dashboard-tiles-menu': ['app/goals/[goalId]/dashboard-tiles.tsx'],
  'goal-dashboard-tiles-empty': ['app/goals/[goalId]/dashboard-tiles.tsx'],
  'goal-dashboard-tiles-broken': ['app/goals/[goalId]/dashboard-tiles.tsx'],
  // The parts, slots, tracker and grid tiles (plan #2778.3).
  'goal-dashboard-tiles-apartment': ['app/goals/[goalId]/dashboard-tiles.tsx'],
  'goal-dashboard-tiles-apartment-open': ['app/goals/[goalId]/dashboard-tiles.tsx'],
  'goal-dashboard-tiles-programs': ['app/goals/[goalId]/dashboard-tiles.tsx'],
  // The goal page's Dashboard, its loading and error states (plan #2778.4).
  'goal-dashboard-page': ['app/goals/[goalId]/goal-dashboard.tsx'],
  'goal-dashboard-page-ask': ['app/goals/[goalId]/goal-dashboard.tsx'],
  'goal-dashboard-page-loading': ['app/goals/[goalId]/goal-skeleton.tsx', 'app/goals/[goalId]/loading.tsx'],
  'goal-dashboard-page-error': ['app/goals/[goalId]/error.tsx'],
  'goals-hours': ['app/goals/hours/hours-view.tsx', 'app/goals/hours/day-by-day.tsx'],
  'goals-hours-log': ['app/goals/hours/log-hours.tsx'],
  // A day's entries in the Hours page's drawer (plan #2907.2), with each hidden part.
  'goals-hours-day': ['app/goals/hours/day-drawer.tsx', 'app/goals/hours/entry-row.tsx'],
  'goals-hours-day-empty': ['app/goals/hours/day-drawer.tsx'],
  'goals-hours-day-loading': ['app/goals/hours/day-drawer.tsx'],
  'goals-hours-day-error': ['app/goals/hours/day-drawer.tsx'],
  'goals-hours-day-change': ['app/goals/hours/entry-row.tsx'],
  'goals-hours-day-undone': ['app/goals/hours/entry-row.tsx'],
  'goals-hours-day-row-error': ['app/goals/hours/entry-row.tsx'],
  // Every state of the mark, bare and in each hat, at every size.
  'dash-mark': ['components/ui/dash-mark.tsx'],
  // A ref link with its preview open, loading and gone (plan #1931.4).
  'ref-preview': ['components/ui/ref-link.tsx'],
  // The per-day bar chart in each state it has (plan #2036.1).
  'usage-day-bars': ['components/ui/day-bar-chart.tsx'],
  'account-spend-voice': ['components/talk/voice-usage.tsx'],
  'account-spend-voice-paused': ['components/talk/voice-usage.tsx'],
  // Every other primitive, in each state it has (app/preview/ui-kit-surface.tsx).
  // Without this a change to Button or Card reached every surface in the
  // gallery, and each had to be settled by hand. A new file in components/ui
  // belongs here or on a surface of its own (lib/preview/ui-kit.test.ts).
  'ui-kit': [
    'components/ui/action-menu.tsx',
    'components/ui/add-trigger.tsx',
    'components/ui/banner.tsx',
    'components/ui/burn-up-chart.tsx',
    'components/ui/button.tsx',
    'components/ui/card.tsx',
    'components/ui/chip.tsx',
    'components/ui/confirm-step.tsx',
    'components/ui/cost-hint.tsx',
    'components/ui/dash-action.tsx',
    'components/ui/disclosure.tsx',
    'components/ui/editable-prose.tsx',
    'components/ui/empty-state.tsx',
    'components/ui/field.tsx',
    'components/ui/figure.tsx',
    'components/ui/fold-details.tsx',
    'components/ui/folding-markdown.tsx',
    'components/ui/gmail-anchor.tsx',
    'components/ui/icon-button.tsx',
    'components/ui/kbd.tsx',
    'components/ui/link-pending.tsx',
    'components/ui/link.tsx',
    'components/ui/linked-text.tsx',
    'components/ui/live-dot.tsx',
    'components/ui/markdown.tsx',
    'components/ui/meter.tsx',
    'components/ui/module-mark.tsx',
    'components/ui/move-label.tsx',
    'components/ui/note.tsx',
    'components/ui/popover.tsx',
    'components/ui/rating.tsx',
    'components/ui/return-fuse.tsx',
    'components/ui/route-error.tsx',
    'components/ui/search-mark.tsx',
    'components/ui/section-heading.tsx',
    'components/ui/segmented.tsx',
    'components/ui/selection.tsx',
    'components/ui/sigil.tsx',
    'components/ui/skeleton.tsx',
    'components/ui/sparkline.tsx',
    'components/ui/stat.tsx',
    'components/ui/submit-button.tsx',
    'components/ui/status-glyph.tsx',
    'components/ui/table.tsx',
    'components/ui/tabs.tsx',
    'components/ui/timeline.tsx',
    'components/ui/timezone-field.tsx',
    'components/ui/toast.tsx',
    'components/ui/value-row.tsx',
  ],
  // The runner's card with its four Dashes, running and off (plan #1704).
  'dev-runner-crew': ['app/dev/plan/overnight-control.tsx', 'app/dev/plan/runner-crew.tsx'],
  // A run's lines in every state, on a plan step and a goal run (plan #1826).
  'run-lines': [
    'components/runs/run-lines.tsx',
    'components/runs/live-run-lines.tsx',
    'components/runs/acknowledge-run.tsx',
    // The presses that answer a waiting question (plan #1824).
    'components/runs/run-answer.tsx',
  ],
  // What every workspace's not-found.tsx and error.tsx draw (plan #1923).
  'route-not-found': ['components/shell/no-longer-there.tsx'],
  'route-error': ['components/ui/route-error.tsx'],
};

/** The surface that stands for a shared component, or null for any other file. */
export function surfaceOfComponent(file: string): string | null {
  const path = file.replace(/^\.\//, '');
  for (const [id, files] of Object.entries(COMPONENT_SURFACES)) {
    if (files.includes(path)) return id;
  }
  return null;
}

/** A route split into its segments; `/` is no segments. */
function segmentsOf(route: string): string[] {
  return route.split('/').filter(Boolean);
}

/** Whether one route segment can stand for another: `[id]` stands for any. */
function segmentMatches(a: string, b: string): boolean {
  return a === b || a.startsWith('[') || b.startsWith('[');
}

/**
 * Whether a surface's route is `route`, or, with `under`, any page beneath it.
 * Either side may hold a pattern (`/jobs/roles/[id]`) or a real path
 * (`/jobs/roles/42`); a catch-all (`[...path]`) takes the rest of the path.
 */
export function routeMatches(surfaceRoute: string, route: string, under = false): boolean {
  const s = segmentsOf(surfaceRoute);
  const r = segmentsOf(route);
  for (let i = 0; i < r.length; i++) {
    if (i >= s.length) return false;
    if (s[i].startsWith('[...') || r[i].startsWith('[...')) return true;
    if (!segmentMatches(s[i], r[i])) return false;
  }
  return s.length === r.length || under;
}

/**
 * The surfaces standing for `route`, or for any page beneath it with `under`.
 *
 * A route with no pattern in it that a surface lists exactly is that page and
 * no other: Next serves a static folder before a dynamic one, so
 * `/shopping/share/families` is never `/shopping/share/[id]` (plan #1783).
 */
export function surfacesForRoute(route: string, under = false): string[] {
  const entries = Object.entries(SURFACE_ROUTES);
  if (!under && !route.includes('[')) {
    const exact = entries.filter(([, routes]) => routes.includes(route)).map(([id]) => id);
    if (exact.length > 0) return exact;
  }
  return entries
    .filter(([, routes]) => routes.some((r) => routeMatches(r, route, under)))
    .map(([id]) => id);
}

/** Files a route can hold that frame every page beneath them. */
const FRAMES = new Set(['layout', 'template', 'loading']);

/**
 * Files that replace a page only when it fails or finds nothing, so they
 * change none of the pages beneath them as those are normally seen: each is
 * looked at on the surface that draws it (plan #1923).
 */
const STATE_SURFACES: Readonly<Record<string, string>> = {
  'not-found': 'route-not-found',
  error: 'route-error',
};

/**
 * The page a file under `app/` belongs to, as a route, or null for a file
 * that is not under `app/`, an API route or the gallery itself.
 *
 * Route groups (`(app)`) and parallel slots (`@modal`) are not in the URL. A
 * private folder (`_home`) is not routable, so its files belong to the page
 * of the folder that holds it.
 */
export function routeOfFile(file: string): string | null {
  const path = file.replace(/^\.\//, '');
  if (!path.startsWith('app/')) return null;
  const parts = path.split('/').slice(1, -1);
  const kept: string[] = [];
  for (const part of parts) {
    if (part.startsWith('_')) break;
    if (part.startsWith('(') || part.startsWith('@')) continue;
    kept.push(part);
  }
  if (kept[0] === 'api' || kept[0] === 'preview') return null;
  return `/${kept.join('/')}`;
}

/** The file's name without its folder or extension: `page`, `layout`, `panels`. */
function baseName(file: string): string {
  return (file.split('/').pop() ?? '').replace(/\.[^.]+$/, '');
}

/**
 * The surfaces one file under `app/` serves.
 *
 * A page serves its own route. A layout or loading file frames every page
 * beneath it, and an error or not-found file serves the surface that draws
 * it. Any other file is taken to serve the page of its folder; when that
 * folder is not a page of its own (`app/news/quick/`), the search
 * moves up a folder at a time until a surface answers, stopping short of `/`
 * so that a stray file does not claim the whole gallery.
 */
function surfacesForAppFile(file: string): string[] {
  const route = routeOfFile(file);
  if (route === null) return [];
  const base = baseName(file);
  if (base === 'page' || base === 'route') return surfacesForRoute(route);
  if (base in STATE_SURFACES) return [STATE_SURFACES[base]];
  if (FRAMES.has(base)) return surfacesForRoute(route, true);

  const segments = segmentsOf(route);
  for (let n = segments.length; n >= (segments.length === 0 ? 0 : 1); n--) {
    const found = surfacesForRoute(`/${segments.slice(0, n).join('/')}`);
    if (found.length > 0) return found;
  }
  return [];
}

/**
 * The gallery surfaces a list of changed files serves, by route, in gallery
 * order.
 *
 * Only `.tsx` files count: a screen is drawn in one, and a loader or a query
 * changes what a page shows without changing how it looks. A file outside
 * `app/` (a component under `components/`) reaches its pages through the
 * files that import it, which `importers` supplies when the caller can read
 * the file system (lib/preview/importers.ts); without it such a file serves
 * nothing. A shared component in COMPONENT_SURFACES, changed or reached on
 * the way up, serves its own surface in place of the pages above it.
 */
export function surfacesForFiles(
  files: readonly string[],
  importers?: (file: string) => readonly string[],
): string[] {
  const found = new Set<string>();
  for (const file of files) {
    const path = file.replace(/^\.\//, '');
    // The gallery's own files draw surfaces rather than serve a page; the
    // pages that import them (/dev/surfaces) are not what changed.
    if (!path.endsWith('.tsx') || path.startsWith('app/preview/')) continue;
    // A shared component with a surface of its own is looked at there, and
    // its importers are not followed (plan #1708).
    const own = surfaceOfComponent(path);
    if (own) {
      found.add(own);
      continue;
    }
    const reached = path.startsWith('app/') ? [path] : [];
    if (importers) reached.push(...importers(path));
    for (const file of reached) {
      const stop = surfaceOfComponent(file);
      if (stop) found.add(stop);
      else for (const id of surfacesForAppFile(file)) found.add(id);
    }
  }
  return Object.keys(SURFACE_ROUTES).filter((id) => found.has(id));
}

/**
 * The surfaces a piece of writing names: a gallery link (`/preview?s=…`),
 * a page's address (`/news/saved`, `/jobs/roles/42`) or a screen file
 * (`app/news/saved/saved-view.tsx`). Used to list the surfaces in a step's
 * brief before any file has changed. An address names only the surfaces of
 * that page, not those of the pages beneath it.
 */
export function surfacesInText(text: string): string[] {
  const found = new Set<string>();
  for (const m of text.matchAll(/\/preview\?s=([\w-]+)/g)) {
    if (m[1] in SURFACE_ROUTES) found.add(m[1]);
  }
  for (const m of text.matchAll(/(?:^|[\s(`'"])(\/[a-z][\w\-/[\].]*)/gm)) {
    const route = m[1].replace(/[.,)\]]+$/, '').replace(/\/$/, '');
    if (route.startsWith('/preview')) continue;
    for (const id of surfacesForRoute(route)) found.add(id);
  }
  const files = [...text.matchAll(/\bapp\/[\w\-/[\]().@]+\.tsx\b/g)].map((m) => m[0]);
  for (const id of surfacesForFiles(files)) found.add(id);
  return Object.keys(SURFACE_ROUTES).filter((id) => found.has(id));
}
