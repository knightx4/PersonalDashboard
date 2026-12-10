/**
 * The design laws, as far as a machine can hold them.
 *
 *   npm run check:ui                  # check
 *   npm run check:ui -- --list        # check, and print every violation
 *   npm run check:ui -- --module vault  # check one workspace's files only
 *   npm run check:ui -- --update      # re-record the baseline
 *
 * Written after an audit found eighty-six hand-rolled boxes and one bug that
 * had been shipping silently for months, both by grep. That is the argument
 * for this file: everything findable that way should be found by a script that
 * runs on every push, not by whoever happens to look. A review finds a
 * violation once; a gate finds it forever.
 *
 * It only holds the laws that are *mechanical*. "Does this feel like a form"
 * is not in here and cannot be -- that is the residue a person reads. What is
 * in here is the majority by count, which is what clears the ground so the
 * residue is visible.
 *
 * -- The ratchet --
 * The codebase did not pass on the day this was written, and waiting until it
 * did would have meant landing the gate after the cleanup it exists to
 * measure. So violations are counted per file per rule and compared against
 * scripts/ui-baseline.json: a count going *up*, or a violation in a file with
 * no entry, fails. A count going down is reported and asks for --update, which
 * is how the number only ever moves one way. New code is held to zero from its
 * first line, because a new file has no baseline entry.
 *
 * -- The pressure valve --
 * A `ui-ok:` comment on the offending line, or on the line above it,
 * suppresses that line. For something that is right across a whole block --
 * the four brand hexes inside a Google logo, say -- `ui-ok-file: <rule-id>`
 * anywhere in the file suppresses that one rule in that one file. It has to
 * name the rule, so it is an exemption rather than an amnesty: a file excused
 * for its logo is still held to every other law.
 *
 * A rule that cannot be escaped gets worked around by whoever is in a hurry,
 * and a worked-around rule is worse than no rule because it also lies. The
 * reason after the colon is not checked -- it is there so the next reader
 * knows it was a decision rather than an oversight.
 */
import { readFileSync, readdirSync, writeFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { MODULE_IDS, isModuleId, type ModuleId } from '../lib/modules';
import { scopeForFile, UI_SCOPES } from '../lib/ui-review/scope';

const ROOT = process.cwd();
const BASELINE = join(ROOT, 'scripts/ui-baseline.json');
const ROOTS = ['app', 'components'];

/**
 * The primitives are where the app is allowed to write the thing everywhere
 * else must not. `Card` has to say `rounded-card border` somewhere, or there
 * is no Card for anyone to use instead.
 */
const EXEMPT = ['components/ui/'];

// -- The one rule that reads the real CSS -----------------------------------
/**
 * Which `--color-*` are unsafe to read through `var()`.
 *
 * A custom property inherits its *computed* value. The scoped tokens are given
 * their value below :root -- at <body>, at [data-workspace], again at anything
 * painting a sheet -- so `var(--color-accent)` read at :root computes to
 * nothing and every descendant inherits that nothing, whatever scope surrounds
 * it. The utility class resolves at the element and is correct; the var is
 * silently empty. Not a hypothetical: four checkboxes shipped with
 * `accent-[var(--color-accent)]` and no accent colour at all.
 *
 * Derived, not listed. A token is unsafe when its `--c-*` source is never
 * declared at :root or in a theme block, and that is a fact about
 * app/globals.css which this reads rather than remembers -- so a token that
 * gains or loses a root value moves in and out of this set on its own.
 */
function unsafeTokens(): Set<string> {
  const css = readFileSync(join(ROOT, 'app/globals.css'), 'utf8');

  // The names `@theme inline` exposes, and the raw variable each points at.
  const exposed = new Map<string, string>();
  for (const [, name, source] of css.matchAll(/--color-([\w-]+):\s*var\(--(c-[\w-]+)\)/g)) {
    exposed.set(name, source);
  }

  // Every raw variable given a value at :root or under a theme -- everything
  // that has resolved before any scope gets involved.
  const rooted = new Set<string>();
  for (const block of css.matchAll(/(:root|\[data-theme='[\w-]+'\])[^{]*\{([\s\S]*?)\n\}/g)) {
    // Capture without the leading `--`, to match the shape `exposed` holds.
    for (const [, name] of block[2]!.matchAll(/^\s*--(c-[\w-]+):/gm)) rooted.add(name);
  }

  const unsafe = new Set<string>();
  for (const [name, source] of exposed) if (!rooted.has(source)) unsafe.add(name);
  return unsafe;
}

const UNSAFE = unsafeTokens();

/** Every colour name the @theme block exposes as a utility (`--color-<name>`). */
const COLOURS = new Set(
  [...readFileSync(join(ROOT, 'app/globals.css'), 'utf8').matchAll(/--color-([\w-]+):/g)].map((m) => m[1]!),
);

// -- The rules --------------------------------------------------------------
export type Rule = {
  id: string;
  law: string;
  says: string;
  instead: string;
  /**
   * Paths this one rule does not ask about. Absent means everywhere under
   * ROOTS, which is what nearly every rule wants.
   *
   * Separate from EXEMPT above, which excuses the primitives from every rule
   * at once. This is for a rule whose subject has a home: the place the thing
   * is *defined* has to be allowed to write it, or there is nothing for
   * everywhere else to use instead.
   */
  skip?: RegExp;
  /**
   * Paths this rule asks about, and no others. Absent means everywhere under
   * ROOTS.
   *
   * The inverse of `skip`, for a rule whose subject only exists in one kind of
   * file: a server action lives in an actions file, and a rule about actions
   * asked of every component would be a rule about nothing.
   */
  only?: RegExp;
  /** Every offending span on this line, or nothing. */
  find: (line: string, context: RuleContext) => string[];
};

/**
 * What a rule can see besides the line it is on.
 *
 * Most rules need nothing here: a hex or an off-scale size is settled by the
 * line it is written on. The shape rules are not. A card drawn per row opens on
 * the `.map(` and names `<Card` three lines down; a composer left open is
 * recognised by what is *not* above it. Both are still line-anchored -- the hit
 * is reported where the offending markup starts -- they just need to look
 * around before deciding.
 */
type RuleContext = {
  /** The six lines below, for a shape that opens on one line and lands on another. */
  after: string[];
  /** Every line above, for walking out to what encloses this one. */
  before: string[];
  /** The whole file, for asking what kind of surface this is. */
  source: string;
};

/** A condition that can keep the markup beneath it off the screen. */
const GATE = /\{\s*\w[\w.]*\s*&&|\?\s*\(|\)\s*:\s*\(|\{editing|\{open|\{isOpen|\{show/;

/** `if (!composing) return …` -- a guard beside the JSX rather than around it. */
const EARLY_RETURN = /\bif\s*\(![\w.]+\)\s*(?:\{|return)/;

/** Where a block ends, for the walk below: the function this line lives in. */
const FUNCTION_START = /^\s*(?:export\s+)?(?:default\s+)?function\s|^\s*const\s+\w+\s*=\s*\(/;

/** How deep a line is indented, which stands in for how deeply it is nested. */
function indentOf(line: string): number {
  return line.length - line.trimStart().length;
}

/**
 * Whether any block enclosing this line matches `pattern`.
 *
 * Walks outward by indentation: each successively shallower line above is an
 * ancestor of this one, near enough, in a codebase formatted this consistently.
 * Stops at the enclosing function, because past that the question is about a
 * different component and the answer would be a coincidence.
 */
function encloses(line: string, before: string[], pattern: RegExp): boolean {
  let level = indentOf(line);
  for (let i = before.length - 1; i >= 0; i -= 1) {
    const candidate = before[i]!;
    if (!candidate.trim() || indentOf(candidate) >= level) continue;
    level = indentOf(candidate);
    if (pattern.test(candidate)) return true;
    if (FUNCTION_START.test(candidate)) return false;
  }
  return false;
}

/**
 * Whether a trimmed line is comment text.
 *
 * `{/*` is in the list because JSX comments open that way, and leaving it out
 * silently broke the valve for every rule that fires on markup rather than on a
 * class string: the marker sat directly above the offending line, the walker
 * did not recognise the line it was on as a comment, and stopped before
 * reading it. Found by trying to excuse a card-per-row that was genuinely
 * right and being unable to.
 */
function isCommentLine(trimmed: string): boolean {
  return (
    trimmed.startsWith('//') ||
    trimmed.startsWith('*') ||
    trimmed.startsWith('/*') ||
    trimmed.startsWith('{/*')
  );
}

/**
 * `border` on its own. `border-t` is a rule drawn between things rather than a
 * frame drawn around one, and law 11 is about frames.
 *
 * The lookbehind is what stops `bg-border` counting as a border. `border` is
 * both a utility and the name of a colour token, so `bg-border`, `divide-border`
 * and `ring-border` all contained the word and none of them draws an edge --
 * which is how a 1px progress track spelled `h-1 flex-1 rounded-full bg-border`
 * came to be reported as a hand-rolled box in three files. A false positive is
 * worse than a miss here: the only ways to clear one are to write `ui-ok:` on a
 * line that never broke the law, which turns the gate into a lie, or to mangle
 * correct code until the grep stops matching.
 *
 * That was first fixed with a lookbehind, which stopped `bg-border` but left a
 * subtler one: the lookahead excluding `border-t` and `border-2` let
 * `border-<colour>` through, so `border-t border-border` -- a top rule with a
 * colour, and no frame anywhere -- would have been reported as a box. Nothing
 * in the tree was spelled that way, so it never fired, but a latent false
 * positive in a gate is a trap laid for whoever writes that line next.
 *
 * So this stopped being a pattern with exceptions and became what it always
 * meant: the token is exactly `border`, on its own. Everything hyphenated is
 * something else -- a side, a width, a colour -- and none of those is a frame.
 */
const FULL_BORDER = /(?:^|\s)border(?=\s|$)/;

/**
 * Every shape a class list is written in.
 *
 * The first two are the obvious ones. The third is here because a sweep found
 * two boxes this missed: a class list spelled inside a ternary, a `cn()` call
 * or a concatenation is still a class list, and reading only `className="…"`
 * meant a box drawn conditionally was invisible while the identical box drawn
 * unconditionally was caught. That is the worst kind of gap in a gate -- not
 * that it misses things, but that what it misses correlates with the code
 * being complicated, which is where the mistakes are.
 *
 * So the third alternative takes any single- or double-quoted string that
 * looks like a class list, anywhere on the line. It is looser than the first
 * two on purpose: the two rules that consume it both require a `rounded-` and
 * a bare `border` in the same string, which prose does not contain.
 */
const CLASS_STRING =
  /className=(?:"([^"]*)"|\{`([^`]*)`\})|'([^']*\b(?:rounded|border|bg)-[^']*)'/g;

/**
 * The element that opens at `column` on the line after `before`: the text of
 * its opening tag and what sits between it and its closing tag. Null when it
 * is self-closing or its closing tag is not found.
 *
 * Reads the opening tag by counting braces and quotes, so `onClick={() => a > b}`
 * does not end the tag early. Not a parse; enough for the shapes JSX is written
 * in here.
 */
function elementAt(
  source: string,
  before: string[],
  column: number,
  name: string,
): { open: string; children: string } | null {
  const start = before.reduce((sum, line) => sum + line.length + 1, 0) + column;
  let at = start;
  let depth = 0;
  let quote = '';
  for (; at < source.length; at += 1) {
    const ch = source[at]!;
    if (quote) {
      if (ch === quote) quote = '';
    } else if (ch === '"' || ch === "'" || (ch === '`' && depth > 0)) quote = ch;
    else if (ch === '{') depth += 1;
    else if (ch === '}') depth -= 1;
    else if (ch === '>' && depth === 0) break;
  }
  if (at >= source.length || source[at - 1] === '/') return null;
  const close = source.indexOf(`</${name}>`, at);
  if (close === -1) return null;
  return { open: source.slice(start, at + 1), children: source.slice(at + 1, close) };
}

/** Components that draw an icon in this codebase besides the lucide imports. */
const ICON_NAME = /^(?:\w*Icon|Icon\w*|\w*Glyph|\w*Mark)$/;

/** What names a control to a screen reader and to a mouse, or may, through a spread. */
const LABELLED = /\b(?:aria-label|aria-labelledby|title|label)\s*=|\{\s*\.\.\./;

/**
 * Whether the children are one icon and nothing else: no text, no sr-only span,
 * no second element. `lucide` is the names the file imports from lucide-react.
 */
function onlyAnIcon(children: string, lucide: Set<string>): boolean {
  const text = children.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').trim();
  if (/^<svg\b[\s\S]*<\/svg>$/.test(text)) return !/aria-label|<title/.test(text);
  const icon = /^<(\w+)\b([^<]*)\/>$/.exec(text);
  if (!icon) return false;
  if (!lucide.has(icon[1]!) && !ICON_NAME.test(icon[1]!)) return false;
  return !/\b(?:aria-label|title)\s*=/.test(icon[2]!);
}

/**
 * The opening tag that starts at `column` on the line after `before`, read to
 * its `>` the way elementAt reads it, self-closing or not.
 */
function openingTagAt(source: string, before: string[], column: number): string {
  const start = before.reduce((sum, line) => sum + line.length + 1, 0) + column;
  let depth = 0;
  let quote = '';
  for (let at = start; at < source.length; at += 1) {
    const ch = source[at]!;
    if (quote) {
      if (ch === quote) quote = '';
    } else if (ch === '"' || ch === "'" || (ch === '`' && depth > 0)) quote = ch;
    else if (ch === '{') depth += 1;
    else if (ch === '}') depth -= 1;
    else if (ch === '>' && depth === 0) return source.slice(start, at + 1);
  }
  return source.slice(start);
}

/** Words alone, for comparing two pieces of text: "Choose files." is "choose files". */
function words(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** The sentence an empty section is left saying: "Nothing filed yet.", "None named yet", "No notes yet". */
const EMPTY_LINE = /^(?:Nothing|None|No)\b[^<>{}'"]{0,60}\byet\b\.?$/;

/** What a heading ends in, for asking whether a paragraph sits directly under one. */
const HEADING_END = /(?:<\/h[23]>|<(?:SectionHeading|SectionLabel)\b[^<]*\/>)\s*$/;

export const RULES: Rule[] = [
  {
    id: 'hand-rolled-box',
    law: '11',
    says: 'a rounded box with a full border, drawn by hand',
    instead: 'Card, CardSection, or Group where the grouping needs no frame at all',
    find: (line) => {
      const out: string[] = [];
      for (const match of line.matchAll(CLASS_STRING)) {
        const value = match[1] ?? match[2] ?? match[3] ?? '';
        if (/\brounded-/.test(value) && FULL_BORDER.test(value)) out.push(value.slice(0, 64));
      }
      return out;
    },
  },
  {
    id: 'fixed-control-height',
    law: '9',
    says: 'a control height written as a number',
    instead: 'h-(--control-h), so it follows the density dial and the controls beside it',
    /**
     * `h-9`, and not `min-h-9`.
     *
     * This is FULL_BORDER's mistake in a second rule and it was found the same
     * way -- by reading what the gate was reporting rather than trusting the
     * count. The pattern was `\b(h-(?:9|10|11)|min-h-24)\b`, and `\b` matches
     * between the hyphen and the `h`, so every `min-h-9` and `max-h-10` in the
     * tree was reported as a control written at a fixed height. It was
     * reporting exactly two things, and neither was a control: an hour lane in
     * the week grid (`min-h-9`, the floor an empty hour keeps so a day does
     * not collapse) and a day square in the month grid (`sm:min-h-24`).
     *
     * `min-h-24` was in the list on purpose, aimed at a hand-sized textarea.
     * But it is the same category error as the one it let through: the rule's
     * own name and its own message say *a control height*, and a min-height is
     * a floor on a container -- what a calendar cell, a drop target or an empty
     * lane needs so it stays clickable when it holds nothing. There is no dial
     * variable for that and nothing beside it to agree with, so there is
     * nothing for the rule to be asking.
     *
     * So it means what it says: an exact height, on its own, which is the
     * shape a control is written in. Everything with a prefix is a different
     * property.
     */
    find: (line) => [...line.matchAll(/(?<![\w-])(h-(?:7|8|9|10|11|12))\b/g)].map((m) => m[1]!),
  },
  {
    id: 'scoped-token-in-var',
    law: '-',
    says: 'a scoped token read through var(), which computes to nothing at :root and inherits that nothing',
    instead: 'the utility class, which resolves at the element instead',
    find: (line) => {
      const out: string[] = [];
      for (const match of line.matchAll(/var\(--color-([\w-]+)\)/g)) {
        if (UNSAFE.has(match[1]!)) out.push(match[0]);
      }
      return out;
    },
  },
  {
    id: 'raw-hex',
    law: '4',
    says: 'a colour written as a hex',
    instead: 'a token: four themes cannot follow a literal',
    find: (line) => [...line.matchAll(/#[0-9a-fA-F]{6}\b/g)].map((m) => m[0]),
  },
  {
    id: 'off-scale-text',
    law: '-',
    says: 'a font size outside the named scale',
    instead: 'text-micro | text-small | text-ui | text-body | text-title | text-figure',
    find: (line) => [...line.matchAll(/\btext-\[[\d.]+(?:px|rem|em)\]/g)].map((m) => m[0]),
  },
  {
    id: 'card-per-row',
    law: '13',
    says: 'a Card drawn once per item in a list',
    instead: 'one surface with divide-y between rows, so a row costs 36px instead of 95',
    /**
     * A `.map(` in JSX with a `<Card` a few lines under it.
     *
     * Two lines of context rather than one, because the pattern is spread over
     * both -- and the map has to be inside JSX, or `new Map(people.map(...))`
     * and a `days.map()` filter both report as lists of cards. Requiring the
     * `{` in front dropped exactly those two from eleven candidates to nine,
     * and all nine were real.
     *
     * This rule is fuzzier than the other five, which is what the baseline and
     * the valve are for: a chooser of four cards side by side is law 13 obeyed,
     * not broken, and says so on the line.
     */
    find: (line, { after }) => {
      if (!/\{\s*[\w.[\]()\s,...]*\.map\(/.test(line)) return [];
      return after.some((next) => /<Card\b/.test(next)) ? ['<Card> per mapped row'] : [];
    },
  },
  {
    id: 'stage-tint-without-glyph',
    law: '4',
    says: 'a stage tint painted as the ground of a chip, where the shape should be saying the state',
    instead: 'StatusGlyph in the stage ink, which still says the state in a greyscale screenshot',
    /**
     * `bg-status-*-tint`, anywhere but where the stage chip is drawn.
     *
     * Eleven statuses were told apart by hue alone until the glyphs landed,
     * which meant anybody who cannot separate amber from red read the same
     * chip for "in process" and "rejected". The glyph is what carries the
     * state now, and StatusBadge is the only thing that draws it — so a tint
     * appearing anywhere else is a surface that copied a class list from an
     * older one and left the shape behind.
     *
     * Three places are allowed to write it: components/ui, which is exempt
     * from every rule and is where the glyph itself lives; the badge, which is
     * the one map from a status to a colour; and /dev/ui, which is the page
     * showing the reader what the tints are.
     */
    skip: /^(?:components\/jobs\/ui\/status-badge\.tsx|app\/dev\/ui\/)/,
    find: (line) => [...line.matchAll(/\bbg-status-[\w-]+-tint\b/g)].map((m) => m[0]),
  },
  {
    id: 'composer-always-open',
    law: '14',
    says: 'a compose box standing open in a section that lists what is already there',
    instead: 'AddTrigger, and render the composer when it is pressed',
    /**
     * A `Textarea` or `ComposeBody` with nothing above it that could be hiding
     * it, in a component that also renders a list.
     *
     * The list is what makes this checkable. A create form is allowed to open
     * in edit mode -- law 14 says so, and a new-role page is nothing but a
     * form -- so a rule that only asked "is this composer ungated" reported 27
     * sites of which a third were creates doing the right thing. Requiring the
     * component to also render existing items narrows it to the case AddTrigger
     * was written for: a section whose job is to show what you have written,
     * leading with an empty box for writing more. That is 19, of which about
     * four are still creates that happen to list something, and those say so on
     * the line.
     *
     * "Nothing above it that could be hiding it" walks the enclosing blocks by
     * indentation rather than reading a fixed window, which is the difference
     * between a rule worth having and one worth ignoring. The window version
     * read fourteen lines up and was wrong seven times out of nine: the settings
     * page hides five composers behind one `{!editing ? (` fifty lines above
     * them, and a rule that cannot see that reports the page every time it is
     * already right.
     *
     * Two signals, because a composer is hidden in two different shapes:
     *
     *   - An ancestor holds a condition -- `&&`, either half of a ternary, or a
     *     state name this codebase uses for open-ness. Found by walking out to
     *     each successively shallower line until the enclosing function.
     *   - The function returns early -- `if (!composing) return <AddTrigger …>`.
     *     That guard is a sibling of the JSX, not an ancestor of it, so the walk
     *     steps straight past. Scanned for separately.
     *
     * Still not a parse. It cannot see across a component boundary: a form
     * component rendered only when editing looks bare from inside, which is
     * what the plan view's two are. Excuse those where they stand.
     */
    find: (line, { before, source }) => {
      // `textarea` too: the raw element is the same open box, and four were
      // written that way where the rule could not see them (plan #2966.1).
      if (!/<(?:Textarea|ComposeBody|textarea)\b/.test(line)) return [];
      if (!/\{\s*[\w.[\]()]*\.map\(/.test(source)) return [];
      if (encloses(line, before, GATE) || before.some((l) => EARLY_RETURN.test(l))) return [];
      return ['composer open on arrival'];
    },
  },
  {
    id: 'unlinked-text',
    law: '-',
    says: 'text printed with its line breaks kept and its web addresses left as plain text',
    instead: '<LinkedText text={…} />, or <RefText> where step numbers should link too',
    /**
     * A `whitespace-pre-wrap` or `whitespace-pre-line` block with no
     * LinkedText or RefText in it.
     *
     * Kept line breaks are the mark of text somebody wrote: a note, a run's
     * summary, an email, a raise. That is the text that carries addresses, and
     * forty-odd places printed it as it came, so a link in it could be read and
     * not opened (plan #1430). The block is the class line and the six below
     * it, which is where the children of every such element in the tree start.
     * A textarea keeps line breaks for the opposite reason and is left alone.
     */
    find: (line, { after }) => {
      if (!/\bwhitespace-pre-(?:wrap|line)\b/.test(line)) return [];
      if (/<(?:textarea|Textarea|input|Input)\b/.test(line)) return [];
      const block = [line, ...after];
      if (block.some((next) => /<(?:LinkedText|RefText)\b/.test(next))) return [];
      return ['pre-wrapped text without links'];
    },
  },
  {
    id: 'own-markdown',
    law: '-',
    says: 'react-markdown set up outside the shared renderer',
    instead: '<Markdown markdown={…} /> from components/ui/markdown.tsx, with an option for what differs',
    /**
     * Six surfaces each configured react-markdown for themselves, so links,
     * images and headings behaved differently from page to page (plan #1431).
     * They now share one component, and a seventh setup is what this catches.
     */
    find: (line) => (/from\s+['"]react-markdown['"]/.test(line) ? ['react-markdown imported'] : []),
  },
  {
    id: 'hand-rolled-fold',
    law: '10',
    says: 'a fold written as a raw <details>, with its own summary and chevron',
    instead:
      'Disclosure, SectionFold or Group from components/ui/disclosure.tsx, or CardSection with `fold`; pass `remember` so it stays folded next visit',
    /**
     * A `<details>` element anywhere but components/ui.
     *
     * Each page that folded something wrote its own summary, its own chevron
     * and its own idea of whether the fold should be remembered, so a box
     * folded on one page sprang open on the next visit while the same box on
     * another page stayed shut (plan #1432). The primitives in
     * components/ui/disclosure.tsx now carry the fold and the memory, and a
     * new raw `<details>` is what this catches. Only where an element can
     * start -- the head of a line, or after `(`, `{`, `&&` or `?` -- because
     * the word in prose, a string or a JSX comment's running text is not the
     * element.
     */
    only: /\.tsx$/,
    find: (line) =>
      /(?:^\s*|[({]\s*|&&\s*|\?\s*)<details\b/.test(line) ? ['raw <details>'] : [],
  },
  {
    id: 'fixed-radius',
    law: '-',
    says: 'a corner radius that does not follow the theme',
    instead:
      'rounded-control for anything pressed or typed in, rounded-card for anything holding content, rounded-pill for chips and dots',
    /**
     * `rounded-md`, `rounded-lg`, `rounded-xl` and friends are fixed sizes.
     * The theme moves only the three named radii, so in Aurora and Dawn a
     * `rounded-lg` button sat less round than the controls beside it, and in
     * Poster, where everything is square, it stayed rounded. Eleven radius
     * names were in use when this was written (the component overhaul,
     * October 2026). Plain `rounded` is left alone: it is the keycap and the
     * focus ring, and too common in prose to read safely.
     */
    find: (line) =>
      [...line.matchAll(/(?<![\w-])rounded(?:-[tblrse]{1,2})?-(?:sm|md|lg|xl|2xl|3xl|\[[^\]]+\])(?![\w-])/g)].map(
        (m) => m[0],
      ),
  },
  {
    id: 'undefined-colour',
    law: '-',
    says: 'a colour utility no token defines, which draws nothing',
    instead: 'a token from the @theme block in app/globals.css',
    /**
     * Tailwind generates nothing for a colour it does not know, silently. So
     * `bg-accent-soft` gave the "What you selected" chip in Learn no ground at
     * all, and `text-page-ink` on the gallery index fell back to whatever it
     * inherited. Asked only of names that start like one of this app's
     * colours, so a size such as `text-small` is not mistaken for one.
     */
    find: (line) => {
      const out: string[] = [];
      for (const m of line.matchAll(
        /(?<![\w-])(?:[\w-]+:)*(?:bg|text|border|ring|fill|stroke|divide|decoration|outline|from|to|via|accent|caret|placeholder)-((?:accent|ink|page|sheet|surface|sunken|canvas|raised|caution|danger|positive|shell|fill)[\w-]*)(?:\/\d+)?(?![\w-])/g,
      )) {
        if (!COLOURS.has(m[1]!)) out.push(m[0]);
      }
      return out;
    },
  },
  {
    id: 'hand-rolled-chip',
    law: '4',
    says: 'a chip written by hand',
    instead: 'Chip (a label) or ToggleChip (a choice) from components/ui/chip.tsx',
    find: (line) => {
      const out: string[] = [];
      for (const match of line.matchAll(CLASS_STRING)) {
        const value = match[1] ?? match[2] ?? match[3] ?? '';
        if (
          /\brounded(?:-full|-pill|-md)?\b/.test(value) &&
          /\bpx-(?:1\.5|2|2\.5)\b/.test(value) &&
          /\bpy-(?:0\.5|1)(?![.\d])/.test(value) &&
          /\btext-(?:micro|small)\b/.test(value) &&
          /\bbg-/.test(value)
        )
          out.push(value.slice(0, 64));
      }
      return out;
    },
  },
  {
    id: 'hand-rolled-icon-button',
    law: '-',
    says: 'an icon button sized and shaped by hand',
    instead: 'IconButton (sm or md) from components/ui/icon-button.tsx',
    find: (line) => {
      const out: string[] = [];
      for (const match of line.matchAll(CLASS_STRING)) {
        const value = match[1] ?? match[2] ?? match[3] ?? '';
        if (
          /\bsize-(?:4|5|6|7|8)\b/.test(value) &&
          /\bitems-center\b/.test(value) &&
          /\bjustify-center\b/.test(value) &&
          /\bhover:(?:bg|text)-/.test(value)
        )
          out.push(value.slice(0, 64));
      }
      return out;
    },
  },
  {
    id: 'hand-rolled-label',
    law: '-',
    says: 'the small uppercase label, written by hand',
    instead: 'SectionLabel from components/ui/section-heading.tsx',
    find: (line) => {
      const out: string[] = [];
      for (const match of line.matchAll(CLASS_STRING)) {
        const value = match[1] ?? match[2] ?? match[3] ?? '';
        if (/\buppercase\b/.test(value) && /\btracking-(?:wide|wider|widest)\b/.test(value))
          out.push(value.slice(0, 64));
      }
      return out;
    },
  },
  {
    id: 'hand-rolled-link',
    law: '-',
    says: 'an underlined link or text action styled by hand',
    instead: 'linkVariants({ tone }) from components/ui/link.tsx, or Button variant="link"',
    find: (line) => {
      const out: string[] = [];
      for (const match of line.matchAll(CLASS_STRING)) {
        const value = match[1] ?? match[2] ?? match[3] ?? '';
        if (/(?<![\w:-])underline\b/.test(value) && /\bunderline-offset-\d\b/.test(value))
          out.push(value.slice(0, 64));
      }
      return out;
    },
  },
  {
    id: 'raw-checkbox',
    law: '-',
    says: 'a checkbox drawn by hand',
    instead: 'Checkbox, CheckRow or Switch from components/ui/field.tsx',
    only: /\.tsx$/,
    find: (line) => (/type=["']checkbox["']/.test(line) ? ['<input type="checkbox">'] : []),
  },
  {
    id: 'raw-kbd',
    law: '-',
    says: 'a keycap drawn by hand',
    instead: 'Kbd from components/ui/kbd.tsx (`announce` when it is part of a sentence)',
    only: /\.tsx$/,
    find: (line) => (/(?:^\s*|[({>]\s*)<kbd\b/.test(line) ? ['raw <kbd>'] : []),
  },
  {
    id: 'pulsing-dot',
    law: '-',
    says: 'a status dot that fades itself in and out',
    instead: 'LiveDot from components/ui/live-dot.tsx, which stays solid and stops under reduced motion',
    find: (line) =>
      /\banimate-pulse\b/.test(line) && /\brounded-(?:full|pill)\b/.test(line) && /\bsize-(?:1|1\.5|2|2\.5)\b/.test(line)
        ? ['animate-pulse dot']
        : [],
  },
  {
    id: 'dashed-without-width',
    law: '-',
    says: 'border-dashed with no border width, so no outline draws',
    instead: 'EmptyState size="box", or `border border-dashed`',
    find: (line) => {
      const out: string[] = [];
      for (const match of line.matchAll(CLASS_STRING)) {
        const value = match[1] ?? match[2] ?? match[3] ?? '';
        if (/\bborder-dashed\b/.test(value) && !FULL_BORDER.test(value) && !/\bborder-(?:[trblxy]|\d)\b/.test(value))
          out.push(value.slice(0, 64));
      }
      for (const m of line.matchAll(/'([^']*\bborder-dashed\b[^']*)'/g)) {
        const value = m[1]!;
        if (!FULL_BORDER.test(value) && !/\bborder-(?:[trblxy]|\d)\b/.test(value) && !out.length) out.push(value.slice(0, 64));
      }
      return out;
    },
  },
  {
    id: 'heavy-stroke',
    law: '-',
    says: 'an icon drawn at stroke 2',
    instead: 'strokeWidth={1.75}, the stroke every icon in the app is drawn at',
    find: (line) =>
      /strokeWidth=\{2\}/.test(line) && !/<(?:path|circle|line|polyline|polygon|rect|svg|ellipse)\b/.test(line)
        ? ['strokeWidth={2}']
        : [],
  },
  {
    id: 'next-link',
    law: '-',
    says: 'next/link imported directly, so the link shows nothing while its page loads',
    instead: "import Link from '@/components/ui/link'",
    find: (line) => (/from\s+['"]next\/link['"]/.test(line) ? ["from 'next/link'"] : []),
  },
  {
    id: 'action-without-tier',
    law: '-',
    says: 'an action with no latency tier',
    instead: '// latency: instant | optimistic | pending directly above it',
    /**
     * An exported action with no `// latency:` line above it.
     *
     * /dev/ui gives every write one of three tiers and the app predated the
     * table, so a tier that lives anywhere but beside the action drifts from it
     * -- which is why it is a comment on the function (#171) and why this is
     * what makes somebody write one. The gate can only see that a tier is
     * there; whether it is the right one is a reading, not a grep.
     *
     * The tag has to be in the comment block directly above, which is where
     * the eye looks and the only place that cannot end up describing a
     * different function. A blank line between the tag and the export breaks
     * the block, so the tag has to be the line above -- after any doc comment,
     * not before it.
     */
    only: /actions\.tsx?$/,
    find: (line, { before }) => {
      const declared = /^export async function (\w+)\(/.exec(line);
      if (!declared) return [];

      for (let above = before.length - 1; above >= 0; above -= 1) {
        const previous = before[above]!.trim();
        if (!isCommentLine(previous)) break;
        if (/^\/\/\s*latency:\s*(?:instant|optimistic|pending)\b/.test(previous)) return [];
      }

      return [`${declared[1]}() has no tier`];
    },
  },
  {
    id: 'pending-without-words',
    law: '-',
    says: 'a submit button that is shut while its write runs but says the same words',
    instead:
      'pendingLabel="Saving…" beside pending, or SubmitButton (components/ui/submit-button) inside the form',
    /**
     * A `<Button>` or `<DashAction>` of type submit whose opening tag passes
     * `pending` (or disables on a pending flag) with no `pendingLabel`, and
     * whose children neither hold a "…" string nor test a pending flag
     * (docs/LATENCY-PENDING.md).
     * A dimmed button tells a screen reader it is busy and tells everyone
     * else nothing, so the words have to change.
     */
    only: /\.tsx$/,
    find: (line, { before, source }) => {
      const out: string[] = [];
      for (const match of line.matchAll(/<(Button|DashAction)\b/g)) {
        const element = elementAt(source, before, match.index!, match[1]!);
        if (!element || !/\btype="submit"/.test(element.open)) continue;
        if (/\bpendingLabel=/.test(element.open)) continue;
        const flagged =
          /\bpending=/.test(element.open) || /\bdisabled=\{[^}]*\b\w*(?:pending|Pending)\w*\b[^}]*\}/.test(element.open);
        if (!flagged) continue;
        // Children that swap to a "…" string while the flag is up already say so.
        if (/\?[^:]*…|…['"`]\s*:/.test(element.children)) continue;
        if (/\{[^{}?]*\b\w*(?:pending|Pending)\w*[^{}?]*\?/.test(element.children)) continue;
        out.push(`<${match[1]} type="submit"> with no pending words`);
      }
      return out;
    },
  },
  {
    id: 'icon-button-without-label',
    law: '-',
    says: 'a button or link whose only child is an icon, with no aria-label, title or Tooltip',
    instead:
      'aria-label on the control and a <Tooltip> around it (components/ui/tooltip), so a mouse and a screen reader both get the name',
    /**
     * `<button>`, `<Button>`, `<IconButton>`, `<a>` or `<Link>` whose children
     * are one icon (plan #1985.2).
     *
     * An icon alone says nothing to a screen reader and little to a person who
     * has not met it, and the written rules ask for a tooltip on every new
     * control. The control is labelled when its opening tag has `aria-label`,
     * `aria-labelledby` or `title`, when it spreads props that may carry one,
     * or when a `<Tooltip>` encloses it. An icon is a name imported from
     * lucide-react, an `<svg>`, or a component named *Icon, *Glyph or *Mark.
     * An icon beside text, or with an sr-only span, is not icon-only.
     *
     * Existing ones sit in scripts/ui-baseline.json under this rule's id. A
     * step that labels a file's controls lowers its count with
     * `npm run check:ui -- --update`.
     */
    only: /\.tsx$/,
    find: (line, { before, source }) => {
      const out: string[] = [];
      for (const match of line.matchAll(/<(button|Button|IconButton|a|Link)\b/g)) {
        const element = elementAt(source, before, match.index!, match[1]!);
        if (!element || LABELLED.test(element.open)) continue;
        const lucide = new Set(
          [...source.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"]lucide-react['"]/g)].flatMap((m) =>
            m[1]!.split(',').map((name) => name.split(/\s+as\s+/).pop()!.trim()),
          ),
        );
        if (!onlyAnIcon(element.children, lucide)) continue;
        if (encloses(line, before, /<Tooltip\b/)) continue;
        out.push(`<${match[1]}> with only an icon`);
      }
      return out;
    },
  },
  {
    id: 'heading-hint',
    law: '15',
    says: 'a sentence under a section heading, passed as CardSection hint',
    instead:
      'a heading that names the thing well enough alone; put the explanation in the empty state, where a first visit is',
    /**
     * `hint=` on a CardSection (plan #2966.1).
     *
     * The prop draws a muted sentence directly under the section's heading,
     * which is the shape law 15 rules out, and the critic cited that shape more
     * than two hundred times in sixty days ("Where orders are read from." under
     * Sources, "Yours, in the order they are offered." under Accounts). A new
     * hint is where the gate can stop it. The opening tag is read to its end,
     * since the prop is often on the third line of it.
     */
    only: /\.tsx$/,
    find: (line, { before, source }) => {
      const out: string[] = [];
      for (const match of line.matchAll(/<CardSection\b/g)) {
        if (/\shint=/.test(openingTagAt(source, before, match.index!))) out.push('<CardSection hint=…>');
      }
      return out;
    },
  },
  {
    id: 'heading-explained',
    law: '15',
    says: 'a muted paragraph directly under a heading, explaining it',
    instead:
      'name the thing in the heading; a fact the reader needs goes in the content, and the explanation in the empty state',
    /**
     * A `<p>` set in a muted ink as the first thing after a heading: an
     * `</h2>`, an `</h3>` or a self-closing SectionHeading or SectionLabel.
     *
     * That is how the hint is written when it is not passed as a prop, and the
     * same sentence the critic keeps finding: "Notes you wrote in the last
     * seven days that come back to something you wrote before" under its
     * heading, read once and skipped after. The muted ink is what makes it a
     * caption rather than content, which is why a plain paragraph under a
     * heading is left alone.
     */
    only: /\.tsx$/,
    find: (line, { before, after }) => {
      const open = /<p\b[^>]*\btext-ink-(?:muted|subtle|faint)\b[^>]*>(.*)$/.exec(line);
      // A failure said in place is law 2 at work, not a caption.
      if (!open || /\brole=["'](?:alert|status)["']/.test(line)) return [];
      // A written sentence of four words or more. A line built from values,
      // `{meta.join(' · ')}` under a video's title, is the subline law 18
      // asks for, not an explanation, and starts with a brace.
      const text = (open[1]!.trim() || after[0]?.trim() || '').replace(/<\/p>.*$/, '');
      if (!/^[A-Z][^{<]*?(?:\s+[^\s{<]+){3}/.test(text)) return [];
      const above: string[] = [];
      for (let i = before.length - 1; i >= 0 && above.length < 8; i -= 1) {
        const previous = before[i]!.trim();
        if (!previous || isCommentLine(previous)) continue;
        above.unshift(previous);
        if (/^<[A-Za-z]/.test(previous)) break;
      }
      return HEADING_END.test(above.join(' ')) ? ['muted line under a heading'] : [];
    },
  },
  {
    id: 'caption-repeats-control',
    law: '15',
    says: 'a caption that says the same words as the control under it',
    instead: 'the control alone: its placeholder or its label already says it',
    /**
     * A caption whose words are the next control's placeholder or label, or a
     * field whose `label` and `placeholder` are the same words.
     *
     * "Choose files" over a button that says "Choose files", "Find a note by
     * name" over a search box whose placeholder reads the same: the critic
     * found both, and law 15 names the case outright ("Never put a caption
     * above a box whose placeholder says the same words"). Compared as words,
     * so a full stop or a capital does not hide a repeat. Two words or more
     * only: a one-word caption matching a one-word button is a coincidence as
     * often as it is a repeat.
     */
    only: /\.tsx$/,
    find: (line, { after }) => {
      const out: string[] = [];
      const same = /\blabel=["']([^"']+)["'][^>]*\bplaceholder=["']([^"']+)["']/.exec(line);
      if (same && words(same[1]!) === words(same[2]!)) out.push(`label and placeholder both "${same[1]}"`);
      const below = after.join('\n');
      for (const caption of line.matchAll(/>([^<>{}]+)</g)) {
        const said = words(caption[1]!);
        if (said.split(' ').length < 2) continue;
        const repeats =
          [...below.matchAll(/\bplaceholder=["']([^"']+)["']/g)].some((m) => words(m[1]!) === said) ||
          [...below.matchAll(/<(?:Button|button)\b[^>]*>\s*([^<>{}]+?)\s*</g)].some((m) => words(m[1]!) === said);
        if (repeats) out.push(`"${caption[1]!.trim()}" said twice`);
      }
      return out;
    },
  },
  {
    id: 'centred-reading-text',
    law: '18',
    says: 'a paragraph or heading set centred, so every line starts in a different place',
    instead:
      'text on the left edge; centre only what nobody reads, such as a mark, and use EmptyState for an empty page',
    /**
     * `text-center` on a `<p>` or a heading (plan #2966.1).
     *
     * Law 18: text starts on the left edge, and only a mark or an empty-state
     * picture is centred. A centred paragraph was cited under laws 17 and 18
     * alike, and it is the one alignment fault a class list shows: whether a
     * value ends on the right edge or a row lines up with the one above it is
     * a question about the rendered page, and stays with the critic. EmptyState
     * is in components/ui and centres its own title, which is the case the law
     * allows.
     */
    only: /\.tsx$/,
    find: (line) =>
      [...line.matchAll(/<(p|h[1-6])\b[^>]*\btext-center\b/g)].map((match) => `centred <${match[1]}>`),
  },
  {
    id: 'empty-section-line',
    law: '1',
    says: 'a section drawn only to say it is empty',
    instead:
      'leave the section out when it has nothing ({items.length > 0 && …}); a wholly empty page gets EmptyState',
    /**
     * "Nothing filed yet.", "None named yet.", "No notes yet." written as a
     * line of text or passed as a section's `empty` prop.
     *
     * Law 1: an empty section is not rendered. The critic found sections kept
     * on the page to hold exactly this line, four in a row on one page
     * ("Nothing kept for this week yet." under each empty week), and the
     * sentence is what gives them away. An EmptyState title is left alone:
     * that is the empty page the law allows, and whether a page is wholly
     * empty is the critic's reading.
     */
    only: /\.tsx$/,
    find: (line) => {
      if (/<EmptyState\b/.test(line)) return [];
      const out: string[] = [];
      for (const match of line.matchAll(/<(?:p|span|div|li)\b[^>]*>\s*([^<>{}]+?)\s*</g)) {
        if (EMPTY_LINE.test(match[1]!)) out.push(match[1]!);
      }
      for (const match of line.matchAll(/\bempty=["']([^"']+)["']/g)) {
        if (EMPTY_LINE.test(match[1]!.trim())) out.push(match[1]!);
      }
      return out;
    },
  },
  {
    id: 'dash-press-unpriced',
    law: '16',
    says: 'a press that hands work to Dash with no cost hint beside it',
    instead:
      'DashAction with `paid` (the server action), `estimate`, `costText`, or `routine` for work a routine does',
    /**
     * A DashAction with none of `paid`, `estimate`, `costText` or `routine`,
     * or Dash's mark drawn inside a Button by hand (plan #2966.1).
     *
     * Law 16: a press that costs money says so first. DashAction draws the $
     * from whichever of the four it is given and draws nothing with none, so
     * an unpriced one carries the mark that says Dash will work and nothing
     * that says what it costs. That is the case the critic cited fifty-four
     * times in sixty days ("Try again carries the Dash mark, so it sends the
     * brief to a paid model again, but nothing beside it says what that
     * costs"). A Button with the mark inside it is the same press built
     * without DashAction, with no way to carry a hint at all. A spread is
     * trusted to carry the price.
     */
    only: /\.tsx$/,
    find: (line, { before, source }) => {
      const out: string[] = [];
      for (const match of line.matchAll(/<DashAction\b/g)) {
        const open = openingTagAt(source, before, match.index!);
        if (!/\s(?:paid|estimate|costText|routine)=|\{\s*\.\.\./.test(open)) out.push('<DashAction> with no price');
      }
      if (/<DashMark\b/.test(line) && encloses(line, before, /<(?:Button|button)\b/)) {
        out.push('Dash mark in a hand-built button');
      }
      return out;
    },
  },
];

// -- The walk ---------------------------------------------------------------
export type Hit = { file: string; line: number; rule: Rule; text: string };

function files(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) files(full, out);
    else if (/\.tsx?$/.test(entry)) out.push(full);
  }
  return out;
}

function scan(target: ModuleId | null): Hit[] {
  const hits: Hit[] = [];
  for (const root of ROOTS) {
    for (const path of files(join(ROOT, root))) {
      const file = relative(ROOT, path);
      if (EXEMPT.some((prefix) => file.startsWith(prefix))) continue;
      if (target && scopeForFile(file) !== target) continue;
      hits.push(...scanSource(file, readFileSync(path, 'utf8')));
    }
  }
  return hits;
}

/**
 * Every violation in one file's source, as the gate would report it.
 *
 * Split from the walk so tests/check-ui-rules.test.ts can hand a rule a few
 * lines of JSX and see what it reports, without a file on disk.
 */
export function scanSource(file: string, source: string): Hit[] {
  const hits: Hit[] = [];
  const lines = source.split('\n');
  const excused = new Set(
    [...source.matchAll(/ui-ok-file:\s*([\w-]+)/g)].map((match) => match[1]!),
  );
  lines.forEach((line, index) => {
    // Prose, not code. A doc comment explaining why not to write
    // `var(--color-accent)` should not be reported for writing it, and the
    // file that documents these rules is the file most likely to quote
    // them. Continuation lines of a block comment and whole-line `//`
    // comments are the two shapes that carry prose; a real declaration
    // never starts a line with `*`.
    const trimmed = line.trimStart();
    if (isCommentLine(trimmed)) return;

    // The valve: on this line, or anywhere in the comment block directly
    // above it.
    //
    // It used to read exactly one line up, which quietly made the valve
    // unusable for the reasons this codebase actually writes. Every
    // justification here is a paragraph -- that is the house style and the
    // point of it -- so a four-line explanation put `ui-ok:` on its first
    // line and the marker fell out of range. The only way to be excused
    // was to give a one-line reason, which is the opposite of what the
    // valve is for.
    if (line.includes('ui-ok:')) return;
    let above = index - 1;
    while (above >= 0) {
      const previous = lines[above]!.trim();
      if (!isCommentLine(previous)) break;
      if (previous.includes('ui-ok:')) return;
      above -= 1;
    }
    for (const rule of RULES) {
      if (excused.has(rule.id)) continue;
      if (rule.skip?.test(file)) continue;
      if (rule.only && !rule.only.test(file)) continue;
      const context: RuleContext = {
        after: lines.slice(index + 1, index + 7),
        before: lines.slice(0, index),
        source,
      };
      for (const text of rule.find(line, context)) {
        hits.push({ file, line: index + 1, rule, text });
      }
    }
  });
  return hits;
}

/** `rule file` -> count. Flat, so a diff of the baseline reads as a list. */
function tally(hits: Hit[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const hit of hits) {
    const key = `${hit.rule.id} ${hit.file}`;
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

/**
 * The workspace this run is about, from `--module <id>`.
 *
 * A run narrowed to one module scans that module's files, compares them
 * against their own baseline entries and fails on a new violation there, so
 * "is the vault in line" is a question with an answer rather than a share of
 * one number for the whole app.
 */
function targetModule(): ModuleId | null {
  const at = process.argv.indexOf('--module');
  if (at === -1) return null;
  const id = process.argv[at + 1];
  if (!id || !isModuleId(id)) {
    console.error(`--module takes one of: ${MODULE_IDS.join(', ')}`);
    process.exit(1);
  }
  return id;
}

// -- The report -------------------------------------------------------------
/**
 * Run only as the script. The test file imports the rules and scanSource from
 * here, and importing must not walk the tree, print the standings or exit.
 */
if (/check-ui\.ts$/.test(process.argv[1] ?? '')) main();

function main() {
  const target = targetModule();
  const hits = scan(target);
  const counts = tally(hits);

  if (process.argv.includes('--update')) {
    // A narrowed run has only looked at one module, so recording it would drop
    // every other module's entry and quietly reset the ratchet.
    if (target) {
      console.error('--update records the whole baseline, so it cannot be narrowed to --module.');
      process.exit(1);
    }
    const ordered = Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)));
    writeFileSync(BASELINE, `${JSON.stringify(ordered, null, 2)}\n`);
    console.log(`Recorded ${hits.length} violations across ${Object.keys(ordered).length} file/rule pairs.`);
    process.exit(0);
  }

  let baseline: Record<string, number> = {};
  try {
    baseline = JSON.parse(readFileSync(BASELINE, 'utf8')) as Record<string, number>;
  } catch {
    console.error('No baseline yet. Record one with: npm run check:ui -- --update');
    process.exit(1);
  }

  if (process.argv.includes('--list')) {
    for (const hit of hits) console.log(`${hit.file}:${hit.line}  ${hit.rule.id}  ${hit.text}`);
    console.log('');
  }

  const regressions = hits.filter((hit) => {
    const key = `${hit.rule.id} ${hit.file}`;
    return (counts[key] ?? 0) > (baseline[key] ?? 0);
  });

  if (regressions.length > 0) {
    console.error(`\n✗ ${regressions.length} new UI violation(s).\n`);
    const explained = new Set<string>();
    for (const hit of regressions) {
      console.error(`  ${hit.file}:${hit.line}`);
      console.error(`    ${hit.text}`);
      if (!explained.has(hit.rule.id)) {
        explained.add(hit.rule.id);
        // The id as well as the law, because the id is what a file-wide
        // exemption has to name and there is nowhere else to read it off.
        console.error(`    law ${hit.rule.law} · ${hit.rule.id}: ${hit.rule.says}`);
        console.error(`    use ${hit.rule.instead}`);
      }
      console.error('');
    }
    console.error('If it is genuinely right, say so on the line: /* ui-ok: why */');
    console.error('The laws are at /dev/ui, and in app/dev/ui/laws.ts.\n');
    process.exit(1);
  }

  /** `  ·  name`, or the count if there is one. */
  function standing(n: number, name: string): string {
    return `  ${n === 0 ? '  ·' : String(n).padStart(3)}  ${name}`;
  }

  // Per-rule standings, so the number that is meant to fall is visible.
  const byRule = new Map<string, number>();
  for (const hit of hits) byRule.set(hit.rule.id, (byRule.get(hit.rule.id) ?? 0) + 1);
  for (const rule of RULES) console.log(standing(byRule.get(rule.id) ?? 0, rule.id));

  // Per-module standings, which is what says where the work is. Every scope is
  // listed, including the ones at zero: a module missing from the list reads as
  // a module nobody has counted.
  const byScope = new Map<string, number>();
  for (const hit of hits) {
    const scope = scopeForFile(hit.file);
    byScope.set(scope, (byScope.get(scope) ?? 0) + 1);
  }
  console.log('');
  for (const scope of target ? [target] : UI_SCOPES) {
    console.log(standing(byScope.get(scope) ?? 0, scope));
  }

  // What the baseline says about the files this run actually looked at.
  const known = Object.entries(baseline)
    .filter(([key]) => !target || scopeForFile(key.slice(key.indexOf(' ') + 1)) === target)
    .reduce((sum, [, n]) => sum + n, 0);
  const fixed = known - hits.length;
  if (fixed > 0) {
    console.log(`\n✓ No new violations, and ${fixed} fewer than the baseline.`);
    console.log('  Lock the gain in: npm run check:ui -- --update\n');
  } else {
    console.log(`\n✓ No new UI violations. ${hits.length} known, none added.\n`);
  }
}
