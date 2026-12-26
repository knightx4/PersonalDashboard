-- Optional YouTube videos for the economic theory course.
--
-- The owner asked on 26 December 2026 whether it had any: "I feel like there
-- would be some decent ones no?" Each of these 32 lessons gets one whole
-- video as its last block (a `watch` block, docs/LEARN-DIGEST-SPEC.md,
-- "Optional videos"), and the layer they sit in is named "Worth watching".
-- Nothing else in the course changes: a video is left out of a lesson's
-- minutes and of Listen, so the totals and the recordings stay as they are.
--
-- It runs once, on the course as learn 0218 left it: 13 topics, and no video.

with videos as (
  select $vid${
 "A.1": {
  "type": "watch",
  "videoId": "NdbbcO35arw",
  "title": "Economics is for Everyone!",
  "channel": "Royal Society of Arts",
  "minutes": null,
  "why": "Ha-Joon Chang, a Cambridge economist, argues that economics is too important to leave to economists. A cartoon version of his talk, and a good warm-up for the course.",
  "layer": "extra"
 },
 "A.6": {
  "type": "watch",
  "videoId": "ulyVXa-u4wE",
  "title": "The Invisible Hand",
  "channel": "The Open University",
  "minutes": 1,
  "why": "The idea in about a minute, drawn as a cartoon. Watch it after the lesson and see what it leaves out.",
  "layer": "extra"
 },
 "A.7": {
  "type": "watch",
  "videoId": "ejJRhn53X2M",
  "title": "Political Theory: Adam Smith",
  "channel": "The School of Life",
  "minutes": null,
  "why": "Presents Smith as someone asking how a rich society could also be a good one, which is the side of him this lesson covers.",
  "layer": "extra"
 },
 "B.4": {
  "type": "watch",
  "videoId": "4rUfoU04QJM",
  "title": "Comparative Advantage",
  "channel": "Marginal Revolution University",
  "minutes": null,
  "why": "Works the sum through with two people, Bob and Ann, and tells the story of Tasmania, an island cut off from trade.",
  "layer": "extra"
 },
 "C.1": {
  "type": "watch",
  "videoId": "B3u4EFTwprM",
  "title": "Capitalism and Socialism: Crash Course World History #33",
  "channel": "CrashCourse",
  "minutes": 14,
  "why": "A quick history lesson on how factory capitalism began and why socialism rose to answer it.",
  "layer": "extra"
 },
 "C.2": {
  "type": "watch",
  "videoId": "fSQgCy_iIcc",
  "title": "Political Theory: Karl Marx",
  "channel": "The School of Life",
  "minutes": null,
  "why": "A short tour of Marx for people who are not Marxists. It rates him higher on what is wrong with capitalism than on what to do about it.",
  "layer": "extra"
 },
 "C.7": {
  "type": "watch",
  "videoId": "PZ4VzhIuKCQ",
  "title": "Karl Marx on Alienation",
  "channel": "BBC Radio 4",
  "minutes": null,
  "why": "This one idea, drawn and read by Gillian Anderson from a script by the philosopher Nigel Warburton.",
  "layer": "extra"
 },
 "D.6": {
  "type": "watch",
  "videoId": "4YGnPgtWhsw",
  "title": "Sociology: Theodor Adorno",
  "channel": "The School of Life",
  "minutes": null,
  "why": "An introduction to Adorno, from the Frankfurt School half of this lesson.",
  "layer": "extra"
 },
 "E.6": {
  "type": "watch",
  "videoId": "00HPak2RLlQ",
  "title": "The Coase Theorem",
  "channel": "Marginal Revolution University",
  "minutes": null,
  "why": "Bees and pollination show how bargaining can settle a spillover when the deal is cheap to make.",
  "layer": "extra"
 },
 "E.7": {
  "type": "watch",
  "videoId": "agZVLfpscco",
  "title": "Essential Coase: Why Do Firms Exist?",
  "channel": "The Fraser Institute",
  "minutes": 3,
  "why": "The argument of the lesson in under three minutes. The Fraser Institute is a free-market think tank.",
  "layer": "extra"
 },
 "F.2": {
  "type": "watch",
  "videoId": "smi_iIoKybg",
  "title": "The Best Idea That Will Never Happen: Georgism 101",
  "channel": "BritMonkey",
  "minutes": null,
  "why": "The modern case for taxing land, made by a fan of the idea. Keep the critics in this lesson in mind.",
  "layer": "extra"
 },
 "F.5": {
  "type": "watch",
  "videoId": "ICppFQ6Tabw",
  "title": "Sociology: Max Weber",
  "channel": "The School of Life",
  "minutes": null,
  "why": "An introduction to Weber and his account of where capitalism came from.",
  "layer": "extra"
 },
 "F.6": {
  "type": "watch",
  "videoId": "xDtZQqTXn64",
  "title": "Karl Polanyi, Market Embeddedness and the Double Movement",
  "channel": "Noah Zerbe",
  "minutes": null,
  "why": "A lecturer explains the three fictitious commodities and the double movement, then applies them to recent decades.",
  "layer": "extra"
 },
 "G.5": {
  "type": "watch",
  "videoId": "t3QMC_TeP-Q",
  "title": "I, Rose",
  "channel": "Marginal Revolution University",
  "minutes": null,
  "why": "Follows a Valentine's Day rose to a snowy city to show prices coordinating people who never meet. Hayek's point as a story.",
  "layer": "extra"
 },
 "G.6": {
  "type": "watch",
  "videoId": "d0nERTFo-Sk",
  "title": "Fear the Boom and Bust: Keynes vs. Hayek",
  "channel": "EconStories",
  "minutes": 6,
  "why": "The famous rap battle between Keynes and Hayek over what causes slumps. Hayek's half is the theory in this lesson, and Keynes's is the next topic.",
  "layer": "extra"
 },
 "H.2": {
  "type": "watch",
  "videoId": "qrHyDztQlBY",
  "title": "The Paradox of Thrift",
  "channel": "The Open University",
  "minutes": 1,
  "why": "About a minute on why everyone saving more at once can leave everyone poorer.",
  "layer": "extra"
 },
 "H.5": {
  "type": "watch",
  "videoId": "qtAeINU3FKM",
  "title": "Political Theory: John Maynard Keynes",
  "channel": "The School of Life",
  "minutes": null,
  "why": "His life and his main ideas together, including his part in creating the IMF and the World Bank.",
  "layer": "extra"
 },
 "H.6": {
  "type": "watch",
  "videoId": "H_LHFs_Htak",
  "title": "The Phillips Curve",
  "channel": "The Open University",
  "minutes": 1,
  "why": "About a minute on the trade-off between jobs and inflation, and what later went wrong with it.",
  "layer": "extra"
 },
 "H.8": {
  "type": "watch",
  "videoId": "FATQ0Yf0Fhc",
  "title": "The big myth of government deficits",
  "channel": "TED",
  "minutes": 14,
  "why": "Stephanie Kelton, the best-known defender of the theory, makes the case herself. The critics are in this lesson, since they are not in the talk.",
  "layer": "extra"
 },
 "I.1": {
  "type": "watch",
  "videoId": "BHw4NStQsT8",
  "title": "Recession, Hyperinflation, and Stagflation: Crash Course Economics #13",
  "channel": "CrashCourse",
  "minutes": null,
  "why": "Explains stagflation, the puzzle of the 1970s, beside the other ways an economy can go wrong.",
  "layer": "extra"
 },
 "I.7": {
  "type": "watch",
  "videoId": "GPOv72Awo68",
  "title": "How it Happened: The 2008 Financial Crisis",
  "channel": "CrashCourse",
  "minutes": null,
  "why": "How home loans turned into a world crisis, step by step. Useful if you want the events behind this lesson.",
  "layer": "extra"
 },
 "J.3": {
  "type": "watch",
  "videoId": "5-JQ17X6VNg",
  "title": "Political Theory: John Rawls",
  "channel": "The School of Life",
  "minutes": null,
  "why": "A short introduction to Rawls and the veil of ignorance.",
  "layer": "extra"
 },
 "J.4": {
  "type": "watch",
  "videoId": "VcL66zx_6No",
  "title": "Justice, Episode 08: What's a Fair Start?",
  "channel": "Harvard University",
  "minutes": null,
  "why": "Michael Sandel's Harvard class argues over Rawls: are talent and luck earned? A full class, so save it for when you have time.",
  "layer": "extra"
 },
 "K.3": {
  "type": "watch",
  "videoId": "qOP2V_np2c0",
  "title": "RSA Animate: Crises of Capitalism",
  "channel": "Royal Society of Arts",
  "minutes": 11,
  "why": "David Harvey goes through the usual explanations of the 2008 crash, then gives the Marxist one, while an artist draws it.",
  "layer": "extra"
 },
 "K.6": {
  "type": "watch",
  "videoId": "JKsHhXwqDqM",
  "title": "New thoughts on capital in the twenty-first century",
  "channel": "TED",
  "minutes": 21,
  "why": "Piketty presents his own data and the argument that wealth tends to grow faster than the economy.",
  "layer": "extra"
 },
 "K.7": {
  "type": "watch",
  "videoId": "mXlDsBOLKz4",
  "title": "What is Feminist Economics?",
  "channel": "Rethinking Economics",
  "minutes": 7,
  "why": "What the field looks at and how its methods differ, with two professors who work in it. It links to the climate, which the next lesson takes up.",
  "layer": "extra"
 },
 "K.8": {
  "type": "watch",
  "videoId": "Rhcrbcg8HBw",
  "title": "A healthy economy should be designed to thrive, not grow",
  "channel": "TED",
  "minutes": 16,
  "why": "Kate Raworth explains her doughnut: a floor nobody should fall below and a ceiling the planet sets.",
  "layer": "extra"
 },
 "L.2": {
  "type": "watch",
  "videoId": "mScpHTIi-kM",
  "title": "Once you understand game theory, you understand the world",
  "channel": "Veritasium",
  "minutes": 27,
  "why": "The prisoner's dilemma, the best-known problem in game theory, and why it turns up everywhere. It covers the game theory half of this lesson.",
  "layer": "extra"
 },
 "L.3": {
  "type": "watch",
  "videoId": "dqxQ3E1bubI",
  "title": "Behavioral Economics: Crash Course Economics #27",
  "channel": "CrashCourse",
  "minutes": null,
  "why": "Covers nudges, how prices shape what we think of things, and the ultimatum game.",
  "layer": "extra"
 },
 "L.4": {
  "type": "watch",
  "videoId": "OEcMLEwaltc",
  "title": "Elinor Ostrom and the Theory of Governing the Commons Explained",
  "channel": "Vanya Bisht",
  "minutes": null,
  "why": "How villages share water, pasture and fish without a state or an owner. It won a prize from the association that studies the commons.",
  "layer": "extra"
 },
 "L.5": {
  "type": "watch",
  "videoId": "-yPDlowSL1w",
  "title": "The Solow Model and Ideas",
  "channel": "Marginal Revolution University",
  "minutes": null,
  "why": "Shows what ideas do to growth once adding more machines stops helping. It uses the graph from the Solow model.",
  "layer": "extra"
 },
 "L.6": {
  "type": "watch",
  "videoId": "0zvrGiPkVcs",
  "title": "Social experiments to fight poverty",
  "channel": "TED",
  "minutes": null,
  "why": "Esther Duflo explains why she tests aid the way doctors test medicines, nine years before her Nobel.",
  "layer": "extra"
 }
}$vid$::jsonb as by_lesson
)
update learn.courses as course
set digest = jsonb_set(
      jsonb_set(
        course.digest,
        '{plan,stages}',
        (
          select jsonb_agg(
            jsonb_set(
              stage.value,
              '{steps}',
              (
                select jsonb_agg(
                  case
                    when videos.by_lesson ? (step.value->>'key') then jsonb_set(
                      step.value,
                      '{blocks}',
                      (step.value->'blocks')
                        || jsonb_build_array(videos.by_lesson->(step.value->>'key'))
                    )
                    else step.value
                  end
                  order by step.ordinality
                )
                from jsonb_array_elements(stage.value->'steps') with ordinality as step
              )
            )
            order by stage.ordinality
          )
          from jsonb_array_elements(course.digest->'plan'->'stages') with ordinality as stage
        )
      ),
      '{labels,extra}',
      '"Worth watching"'::jsonb
    ),
    updated_at = now()
from videos
where course.user_id = core.dev_owner_id()
  and course.title = 'Economic Theory: Concept by Concept'
  and course.digest->>'format' = 'concepts'
  and jsonb_array_length(course.digest->'plan'->'stages') = 13
  and jsonb_array_length(course.digest->'plan'->'stages'->4->'steps') = 7
  and not jsonb_path_exists(course.digest, '$.plan.stages[*].steps[*].blocks[*] ? (@.type == "watch")');
