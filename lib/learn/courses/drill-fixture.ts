/**
 * A drill as a build writes it, for the gallery's drill step: one of each
 * kind, on one small corporation's book-tax differences. The sums are real:
 * 480,000 + 12,000 + 15,000 - 50,000 - 120,000 + 25,000 = 362,000.
 */
export const DRILL_FIXTURE = {
  type: 'drill',
  title: 'From book income to taxable income at Maple Robotics',
  setup:
    'Maple Robotics Inc., a calendar-year C corporation, reports book income before tax of $480,000 for 2026. Its books include $12,000 of fines paid to a state agency, $30,000 of business meals, $50,000 of municipal bond interest, book depreciation of $90,000 against tax depreciation of $210,000, and a $25,000 warranty reserve booked but not yet paid.',
  parts: [
    {
      kind: 'sort',
      prompt: 'Sort each difference between the books and the return.',
      bins: ['Permanent', 'Temporary'],
      items: [
        {
          text: 'Fines paid to the state agency',
          bin: 0,
          why: '§162(f) bars the deduction for good. No later year ever deducts it, so no deferred tax arises.',
        },
        {
          text: 'The nondeductible half of business meals',
          bin: 0,
          why: '§274(n) disallows 50% for good; the other half is deducted now, the same as in the books.',
        },
        {
          text: 'Municipal bond interest',
          bin: 0,
          why: 'Exempt under §103. It is book income that is never taxable.',
        },
        {
          text: 'Tax depreciation above book depreciation',
          bin: 1,
          why: 'The same cost is deducted on both sides over the asset’s life; only the timing differs, so it reverses and creates a deferred tax liability.',
        },
        {
          text: 'The warranty reserve',
          bin: 1,
          why: 'Deducted for tax only when the work is done (§461(h) economic performance), so it reverses when paid and creates a deferred tax asset.',
        },
      ],
    },
    {
      kind: 'number',
      prompt: 'What is Maple’s 2026 taxable income before any NOL or special deductions?',
      answer: 362000,
      unit: '$',
      working:
        'Start at $480,000. Add back the fines (+$12,000), the disallowed half of meals (+$15,000) and the reserve (+$25,000). Take out the exempt interest (-$50,000) and the extra tax depreciation ($210,000 - $90,000 = -$120,000). That leaves **$362,000**.',
    },
    {
      kind: 'choose',
      prompt: 'On Schedule M-1, where does the warranty reserve go?',
      options: [
        {
          text: 'Line 5, expenses recorded on books this year not deducted on this return',
          right: true,
          why: 'It was expensed in the books and is not yet deductible, so it is added back on line 5.',
        },
        {
          text: 'Line 8, deductions on this return not charged against book income',
          right: false,
          why: 'Line 8 runs the other way: deductions the return takes that the books did not, such as extra tax depreciation.',
        },
        {
          text: 'Line 7, income recorded on books not included on this return',
          right: false,
          why: 'The reserve is an expense, not income. Line 7 is where the municipal interest goes.',
        },
        {
          text: 'Line 4, income subject to tax not recorded on books',
          right: false,
          why: 'Line 4 is for income taxed before the books record it, such as rent received in advance.',
        },
      ],
    },
    {
      kind: 'spot',
      prompt: 'A preparer drafted these Schedule M-1 entries. Flag every one that is wrong.',
      columns: ['Line', 'Item', 'Amount'],
      rows: [
        {
          cells: ['5a', 'Depreciation', '120,000'],
          wrong: true,
          why: 'Tax depreciation is the larger figure here, so the $120,000 is a deduction the books did not take: it belongs on line 8a, not 5a.',
        },
        { cells: ['5', 'Fines paid to the state agency', '12,000'], wrong: false, why: null },
        { cells: ['5c', 'Meals, nondeductible half', '15,000'], wrong: false, why: null },
        { cells: ['5', 'Warranty reserve', '25,000'], wrong: false, why: null },
        {
          cells: ['7', 'Tax-exempt interest', '5,000'],
          wrong: true,
          why: 'The books show $50,000 of municipal interest, so line 7 should be $50,000. A dropped zero like this is what a tie-out of line 10 to the return catches.',
        },
      ],
    },
  ],
};
