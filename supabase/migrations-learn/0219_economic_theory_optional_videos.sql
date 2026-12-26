-- Optional YouTube videos for the economic theory course.
--
-- The owner asked on 26 December 2026 whether it had any: "I feel like there
-- would be some decent ones no?" Each of these 33 lessons gets one whole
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
  "why": "Ha-Joon Chang, a Cambridge economist, argues that economics is too important to leave to economists. A cartoon version of his talk and a good warm-up, though it is one critic's case against the mainstream.",
  "layer": "extra"
 },
 "A.6": {
  "type": "watch",
  "videoId": "ulyVXa-u4wE",
  "title": "The Invisible Hand",
  "channel": "The Open University",
  "minutes": 1,
  "why": "The popular version of the idea in about a minute: leave people alone and it all works out. Watch it after the lesson and see what it leaves out of Smith.",
  "layer": "extra"
 },
 "A.7": {
  "type": "watch",
  "videoId": "DTDUzd6_6Vw",
  "title": "Adam Smith, Theory of Moral Sentiments",
  "channel": "Marginal Revolution University",
  "minutes": 8,
  "why": "A lecturer walks through this book: sympathy, the spectator in your head, and the planner who moves people like chess pieces. The talk leans toward small government and skips the roads and schools Smith wanted it to pay for.",
  "layer": "extra"
 },
 "B.4": {
  "type": "watch",
  "videoId": "4rUfoU04QJM",
  "title": "Comparative Advantage",
  "channel": "Marginal Revolution University",
  "minutes": null,
  "why": "Bob and Ann, two people trading fish and bananas, make the sum very clear. Skip lightly over the opening story about Tasmania, which historians dispute, and notice that nobody in the video loses from trade.",
  "layer": "extra"
 },
 "C.1": {
  "type": "watch",
  "videoId": "B3u4EFTwprM",
  "title": "Capitalism and Socialism: Crash Course World History #33",
  "channel": "CrashCourse",
  "minutes": 14,
  "why": "A quick, jokey history of how factory capitalism began and why socialism rose to answer it. It leaves out Robert Owen, whom you meet in the next lesson.",
  "layer": "extra"
 },
 "C.5": {
  "type": "watch",
  "videoId": "xzqm9QHls60",
  "title": "Fundamentals of Marx: Surplus Labor and Value",
  "channel": "The Marxist Project",
  "minutes": 10,
  "why": "Works through surplus value with a T-shirt factory: where the wage is earned in the day and where the profit is. It is made by Marxists and gives no objections, which are in the lesson.",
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
  "why": "An introduction to Adorno and what he had against films and pop music. It covers only his part of this lesson, not Gramsci, and the advice at the end is the channel's own.",
  "layer": "extra"
 },
 "E.6": {
  "type": "watch",
  "videoId": "00HPak2RLlQ",
  "title": "The Coase Theorem",
  "channel": "Marginal Revolution University",
  "minutes": null,
  "why": "Bees and orchards show how bargaining can settle a spillover when the deal is cheap to make. It makes the case for Coase; Pigou's side is in the lesson.",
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
  "why": "A jokey, clear case for taxing land, with examples from London. It is openly on George's side and gives almost none of the objections, so read the critics in this lesson too.",
  "layer": "extra"
 },
 "F.5": {
  "type": "watch",
  "videoId": "CpGupes7NvI",
  "title": "The Protestant Ethic and The Spirit of Capitalism",
  "channel": "University of Amsterdam",
  "minutes": 6,
  "why": "A sociology lecturer explains why fear about heaven might have made people work and save. The end clears up a common mistake: Weber was adding to Marx, and did not claim that religion alone created capitalism.",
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
  "why": "Follows a Valentine's Day rose to a snowy city to show how many strangers it takes to get it there. It tells the story without naming Hayek; how prices do the work is in the lesson.",
  "layer": "extra"
 },
 "G.6": {
  "type": "watch",
  "videoId": "d0nERTFo-Sk",
  "title": "Fear the Boom and Bust: Keynes vs. Hayek",
  "channel": "Radical Discourse",
  "minutes": 6,
  "why": "The famous rap battle between Keynes and Hayek over what causes slumps. Watch it after the lesson, since the lyrics assume you know the theory. Its makers favor Hayek, and Keynes gets his full say in the next topic.",
  "layer": "extra"
 },
 "H.2": {
  "type": "watch",
  "videoId": "qrHyDztQlBY",
  "title": "The Paradox of Thrift",
  "channel": "The Open University",
  "minutes": 1,
  "why": "One minute on whether a government should cut back or spend when everyone else is cutting. It is really about budgets in a slump, so take the paradox itself from the lesson.",
  "layer": "extra"
 },
 "H.5": {
  "type": "watch",
  "videoId": "qtAeINU3FKM",
  "title": "Political Theory: John Maynard Keynes",
  "channel": "The School of Life",
  "minutes": null,
  "why": "His life and main ideas together. Two cautions: there is no good evidence he said the line about changing his mind when the facts change, and the IMF and World Bank followed the American plan more than his.",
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
  "why": "Stephanie Kelton, the best-known defender of the theory, makes the case herself. The talk came before the inflation of 2022, and the critics are only in the lesson.",
  "layer": "extra"
 },
 "I.1": {
  "type": "watch",
  "videoId": "BHw4NStQsT8",
  "title": "Recession, Hyperinflation, and Stagflation: Crash Course Economics #13",
  "channel": "CrashCourse",
  "minutes": null,
  "why": "Stagflation, the puzzle behind this topic, is the last part, after hyperinflation and the Depression. It says the Fed cut interest rates to zero after 1929. It did not, and in 1931 it raised them.",
  "layer": "extra"
 },
 "I.7": {
  "type": "watch",
  "videoId": "GPOv72Awo68",
  "title": "How it Happened: The 2008 Financial Crisis",
  "channel": "CrashCourse",
  "minutes": null,
  "why": "How home loans turned into a crisis, step by step, told from the American side. One slip: the insurer AIG had sold hundreds of billions of dollars of cover on these loans, not tens of millions.",
  "layer": "extra"
 },
 "J.3": {
  "type": "watch",
  "videoId": "5-JQ17X6VNg",
  "title": "Political Theory: John Rawls",
  "channel": "The School of Life",
  "minutes": null,
  "why": "A short introduction to the man and the veil of ignorance. It stops at the veil, so his two principles are only in the lesson.",
  "layer": "extra"
 },
 "J.4": {
  "type": "watch",
  "videoId": "VcL66zx_6No",
  "title": "Justice, Episode 08: What's a Fair Start?",
  "channel": "Harvard University",
  "minutes": null,
  "why": "Michael Sandel's Harvard class argues over Rawls: are talent and luck earned? The best of these on Rawls, and it covers his two principles. It is a full class, so save it for when you have time.",
  "layer": "extra"
 },
 "J.5": {
  "type": "watch",
  "videoId": "4yqgXuAycpg",
  "title": "Robert Nozick: Anarchy, State, & Utopia",
  "channel": "Then & Now",
  "minutes": 15,
  "why": "Goes step by step from people with no government to the minimal state, then to Wilt Chamberlain. It is fair to Nozick and gives critics a few minutes at the end.",
  "layer": "extra"
 },
 "K.3": {
  "type": "watch",
  "videoId": "qOP2V_np2c0",
  "title": "RSA Animate: Crises of Capitalism",
  "channel": "Royal Society of Arts",
  "minutes": 11,
  "why": "David Harvey goes through the usual explanations of the 2008 crash, then argues for the Marxist one, while an artist draws it. The figures are from about 2010.",
  "layer": "extra"
 },
 "K.6": {
  "type": "watch",
  "videoId": "JKsHhXwqDqM",
  "title": "New thoughts on capital in the twenty-first century",
  "channel": "TED",
  "minutes": 21,
  "why": "Piketty presents his own data and his case for a tax on wealth, then takes questions from the host. It is technical and full of charts, so read the lesson first.",
  "layer": "extra"
 },
 "K.7": {
  "type": "watch",
  "videoId": "mXlDsBOLKz4",
  "title": "Episode 7: Feminist Economics, Explained",
  "channel": "Rethinking Economics",
  "minutes": 7,
  "why": "What the field looks at and how its methods differ, with two professors who work in it. It is made by supporters, so the objections are only in the lesson.",
  "layer": "extra"
 },
 "K.8": {
  "type": "watch",
  "videoId": "Rhcrbcg8HBw",
  "title": "A healthy economy should be designed to thrive, not grow",
  "channel": "TED",
  "minutes": 16,
  "why": "Kate Raworth explains her doughnut: a floor nobody should fall below and a ceiling the planet sets. She is arguing a case, and nobody answers it in the talk.",
  "layer": "extra"
 },
 "L.2": {
  "type": "watch",
  "videoId": "mScpHTIi-kM",
  "title": "This game theory problem will change the way you see the world",
  "channel": "Veritasium",
  "minutes": 27,
  "why": "The prisoner's dilemma, Axelrod's computer tournaments and why being nice can win. It covers the game theory half of this lesson and ends with an ad you can skip.",
  "layer": "extra"
 },
 "L.3": {
  "type": "watch",
  "videoId": "dqxQ3E1bubI",
  "title": "Behavioral Economics: Crash Course Economics #27",
  "channel": "CrashCourse",
  "minutes": null,
  "why": "Covers nudges, how prices shape what we think of things, and the ultimatum game. It never names Kahneman, Tversky or Thaler, whose work this is.",
  "layer": "extra"
 },
 "L.4": {
  "type": "watch",
  "videoId": "OEcMLEwaltc",
  "title": "Elinor Ostrom and the Theory of Governing the Commons Explained",
  "channel": "Vanya Bisht",
  "minutes": null,
  "why": "How villages share water, pasture and fish without a state or an owner. It calls Ostrom the only woman to win the economics Nobel, but Esther Duflo won in 2019 and Claudia Goldin in 2023.",
  "layer": "extra"
 },
 "L.5": {
  "type": "watch",
  "videoId": "1mXBg-BVrJ0",
  "title": "The Economics of Ideas",
  "channel": "Marginal Revolution University",
  "minutes": 4,
  "why": "Two inventors, one driven out of his country and one made rich, show why good rules bring more ideas. It takes up the problem of reward in this lesson and does not cover Romer by name.",
  "layer": "extra"
 },
 "L.6": {
  "type": "watch",
  "videoId": "0zvrGiPkVcs",
  "title": "Social experiments to fight poverty",
  "channel": "TED",
  "minutes": null,
  "why": "Esther Duflo explains why she tests aid the way doctors test medicines, nine years before her Nobel. The figures are from 2010, and the striking one on deworming was later disputed.",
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
