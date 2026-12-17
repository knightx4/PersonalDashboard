-- learn 0204: the map of the subject for Tax Fundamentals: Concept by Concept
-- (docs/LEARN-DIGEST-SPEC.md, "Where this fits").
--
-- A concept's page draws this picture of a corporate return, from the ground
-- rules through the books to the tax and back to the balance sheet, with the
-- places that concept is about lit. Data, not schema: one update to the
-- owner's course, written against core.dev_owner_id() as CLAUDE.md requires.
-- Applying it twice writes the same map again.

update learn.courses
set digest = jsonb_set(digest, '{map}', $mp${"title": "Where this fits", "places": [{"id": "rules", "row": 0, "label": "Ground rules", "note": "Who pays, which entity, which other taxes, and where the rules come from"}, {"id": "books", "row": 1, "label": "The books", "note": "Trial balance and book profit, on the company's tax year and accounting method"}, {"id": "adjust", "row": 2, "label": "Book to tax", "note": "Permanent and timing differences that turn book profit into taxable income (Schedule M-1, M-3)"}, {"id": "income", "row": 3, "label": "Income", "note": "Sales, plus gains on selling property (Form 4797)"}, {"id": "deduct", "row": 3, "label": "Deductions", "note": "Costs, asset recovery (Form 4562) and the limits on them"}, {"id": "ti", "row": 4, "label": "Taxable income", "note": "Income less deductions, then losses carried forward (page 1, line 30)"}, {"id": "tax", "row": 5, "label": "Tax", "note": "21% of taxable income, less credits and payments (Schedule J)"}, {"id": "tie", "row": 6, "label": "Back to the books", "note": "The balance sheet and retained earnings agree with the books (Schedule L, M-2)"}], "concepts": {"A.1": ["books", "adjust", "ti"], "A.2": ["rules", "tax"], "A.3": ["rules"], "A.4": ["books", "tax"], "A.5": ["rules"], "B.1": ["rules"], "B.2": ["rules", "tax"], "B.3": ["rules"], "B.4": ["rules"], "C.1": ["books"], "C.2": ["books", "adjust"], "C.3": ["books", "adjust"], "D.1": ["adjust"], "D.2": ["adjust"], "D.3": ["tie"], "E.1": ["deduct", "income"], "E.2": ["deduct"], "E.3": ["deduct", "adjust"], "E.4": ["deduct"], "E.5": ["deduct", "adjust"], "F.1": ["deduct"], "F.2": ["ti"], "G.1": ["income"], "G.2": ["income"], "G.3": ["income"], "G.4": ["income"], "G.5": ["income", "deduct"], "H.1": ["rules", "books", "adjust", "income", "deduct", "ti", "tax", "tie"]}}$mp$::jsonb),
    updated_at = now()
where user_id = core.dev_owner_id()
  and title = 'Tax Fundamentals: Concept by Concept'
  and digest->>'format' = 'concepts';
