# Writing drills

A drill is a block the learner answers in the page and has marked at once,
with the reason beside every answer (`lib/learn/courses/drill.ts`). It is
what turns reading about a rule into using it. Write it for the person this
course was made for, at the level the step teaches.

## What makes a drill worth doing

- **Every part is a decision or a calculation with a trap in it.** The trap
  is the mistake the step warns about, or the one a practitioner makes in
  the first year: the wrong line, the wrong year, the limit applied before
  the other limit, the item that looks deductible and is not. A part a
  careful reader gets right without thinking is filler; cut it.
- **Never data entry.** Copying a figure from the facts into a box teaches
  nothing. A number part asks for a figure that takes two or more moves to
  reach.
- **The reasons teach.** Every option, item and wrong row says why, in a
  sentence or two that names the rule (the section, the form line, the
  principle). A wrong pick should leave the learner knowing what they
  confused.
- **One set of facts, several parts.** The setup is a short case, two to
  five sentences, with every figure the parts need and nothing else. Two to
  four parts, building on each other where they can: sort the items, then
  compute with them, then choose the treatment, then review someone else's
  work.
- **Real figures, stated tax years.** Use the course's own rules as of the
  year it teaches; every indexed amount carries its year. The figures are
  illustrative and the case company is invented; say neither.
- **A drill goes after the teaching it tests**, usually near the end of a
  step, in place of nothing. Keep the step's `check` too when it asks for an
  explanation a drill cannot mark.

## The four kinds

```json
{
  "type": "drill",
  "title": "From book income to taxable income at Maple Robotics",
  "setup": "The facts, with every figure the parts need.",
  "parts": [
    {
      "kind": "sort",
      "prompt": "Sort each difference between the books and the return.",
      "bins": ["Permanent", "Temporary"],
      "items": [{ "text": "Fines paid to a state agency", "bin": 0, "why": "§162(f) bars it for good." }]
    },
    {
      "kind": "number",
      "prompt": "What is taxable income?",
      "answer": 362000,
      "unit": "$",
      "working": "Each move, with its figure, ending in **$362,000**."
    },
    {
      "kind": "choose",
      "prompt": "Where on Schedule M-1 does the reserve go?",
      "options": [
        { "text": "Line 5", "right": true, "why": "Why it is right." },
        { "text": "Line 8", "right": false, "why": "What line 8 is for, and why this is not it." }
      ]
    },
    {
      "kind": "spot",
      "prompt": "A preparer drafted these entries. Flag every one that is wrong.",
      "columns": ["Line", "Item", "Amount"],
      "rows": [
        { "cells": ["5a", "Depreciation", "120,000"], "wrong": true, "why": "What is wrong and what it should be." },
        { "cells": ["5", "Fines", "12,000"], "wrong": false, "why": null }
      ]
    }
  ]
}
```

- **sort**: 2 to 4 bins, 2 to 10 items, `bin` counts from 0, and the items
  use at least two bins. Good for classifications that drive treatment:
  permanent or temporary, capital or ordinary, separately stated or not,
  deductible now, later or never.
- **number**: `answer` is a plain number (362000, not "$362,000"); `unit`
  is `"$"`, `"%"` or left out. Right within a dollar, or a tenth of a
  percentage point, unless `tolerance` says otherwise. The learner may try
  again before seeing the working, so the working walks every move with its
  figure and bolds the answer.
- **choose**: 2 to 6 options, at least one right and at least one wrong.
  With several right, the page asks for every one that applies. Wrong
  options are the plausible mistakes, never jokes.
- **spot**: a schedule, a workpaper or a return extract as a table of 1 to 5
  columns and 3 to 14 rows, with one to three rows wrong. A wrong row says
  what is wrong and what it should be; a right row may say why it holds,
  where the learner is likely to doubt it. This is the reviewer's job, and
  the most valuable kind for a preparer: plant the errors a reviewer
  actually finds (a wrong line, a sign flipped, a limit missed, a figure
  that does not tie to another schedule).

At most six parts. Prose fields are markdown and follow the course's rules:
no em dashes, no stage or step keys, `$` as a dollar sign unless the course
sets maths. The check refuses a drill that cannot be answered: no right
option, an item in a bin that does not exist, a row with the wrong number of
cells, nothing to flag.

## Before you keep it

Work every part yourself from the setup alone, in Python, and confirm that
the right answer is the only right answer: no second option that is also
defensible, no item that could go in two bins, no row marked right that a
careful reviewer would flag. A drill that marks a right answer wrong does
more harm than no drill.
