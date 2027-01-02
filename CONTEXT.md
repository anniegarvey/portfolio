# Domain Context

Shared vocabulary for this codebase. Use these terms when discussing architecture, naming modules, writing ADRs, and briefing agents.

---

## Energy Planner

An interactive planner for managing daily activities based on energy/spoon theory. Users track one-off and repeating activities with energy costs across configurable energy types and time-of-day zones.

### Terms

**Activity**
A user-defined task with a title, energy cost, and optional repeat configuration. The source of truth for what a task is — never duplicated into day plans.

**One-off activity**
An activity with no `repeatConfig`. Can be manually added to a single day plan. Once scheduled or completed anywhere, it is no longer available to plan again.

**Repeating activity**
An activity with a `repeatConfig` specifying a frequency, unit, and `nextDueDate`. Automatically appears on days it is due via projection. Completing or skipping advances `nextDueDate`. A monthly or yearly repeat on a day some months lack falls on their last day, and `dayOfMonth` remembers the day it aims for (the 31st, say) until a month that has it.

**Planned instance**
A lightweight reference linking an activity to a day plan. Holds only `sourceActivityId`, optional `zoneId`, and `completed` state. Activity data (title, energy cost) is resolved live from the activity store.

**Projected instance**
A transient planned instance generated at runtime for a repeating activity that is due on a given date. Never persisted — recreated on load. Distinguished by `isProjected: true`. Solidifies into a concrete instance on any user interaction (complete, skip, zone assign).

**Repeating activity projection lifecycle**
The full sequence of states a projected instance moves through: _due check_ → _projection_ → _complete_ (advances `nextDueDate` from the scheduled due date) or _skip_ (advances `nextDueDate` from the current date, records the source activity ID in `skippedSourceActivityIds`). Owned by `useProjectedActivities`. Moving an instance to a later day keeps the schedule, unless the user picks **Shift later repeats**, which restarts `nextDueDate` from the day it moved to.

**Day plan**
The persisted record for a single date. Contains concrete planned instances, daily capacity, persisted activity order, and skipped source activity IDs. Projected instances are merged in at runtime and excluded from storage.

**Daily capacity**
A per-energy-type limit set by the user for a given day. Used to calculate whether the day's activities exceed the user's energy budget. On today's plan it is the latest **Capacity reading**.

**Capacity reading**
One rating of each energy type at a moment in the day (`capacityReadings` on the **Day plan**), with optional reasons for what changed it. Readings are kept, not overwritten, so the wellness page can show how each day moved.

**Starting pace**
Today's first **Capacity reading**: provisional, taken while the user may still be groggy, and framed as "a starting pace, not a forecast".

**Recheck**
A later **Capacity reading**. The day plan offers one after the first completed activity or 90 minutes after the **Starting pace**, whichever comes first. "Still the same" records the starting pace again.

_Avoid_: "forecast", "score" (a reading describes now, not the whole day or the person).

**Energy type**
A user-configurable dimension of energy cost (e.g. Physical, Social, Executive). Each activity carries a cost per energy type; each day plan carries a capacity per energy type.

**Zone**
A named time-of-day slot (e.g. Morning, Afternoon, Evening). Activities and projected instances can be assigned a default zone; users can reassign zones per instance.

**First step**
An optional `firstStep` on an **Activity**: the smallest action that counts as starting it (e.g. "Open the folder"). Shown on the activity's card in the day plan until it is completed.

**Hard to start**
An **Activity** that was **Put off** on 7 or more days in the last 60 (both numbers set in Settings) (`isHardToStart`). Its card nudges the user to add a **First step**, then a **Reminder** time, and moving it to another day shows a kind note instead of nothing.

**Put off**
A day an **Activity** was skipped, moved to a later day, or left undone (brought forward or unplanned from a past day), kept in `putOffDates`. A **Repeating activity** left overdue also counts each day it was due (every 7th day for a weekly one). Each day counts once.

**Helper**
Something that makes starting an **Activity** easier, usually running in the background (e.g. "Audiobook", "Coffee"). An activity holds any number in `helpers`. The form offers the default ideas plus every helper used on any activity so far, and new ones can be typed in. The activity's card in the day plan lists its helpers, so activities sharing one can be planned back to back.

**Idea**
A **One-off activity** that hasn't been planned on any day yet. Often saved from the **Jot box** with only a title, with energy costs filled in later.

**Jot box**
The one-line field at the top of the day plan. Typing a title and pressing Enter saves it as an **Idea**. When the planner is opened (or returned to) as the installed app, the jot box takes focus.

**Ideas shelf**
The list of every **Idea** under the zones on today's and future day plans, showing how long each has waited. It can be sorted by age, total energy cost or a **Helper**. An idea is planned by dragging it into a **Zone**.

**Uncompleted activity**
A one-off activity that was planned on a past date but never marked complete. Surfaced across all stored day plans by `fetchOneOffPlanningState`.

**Carried-over repeat**
A **Repeating activity** with `repeatConfig.carryOver` whose last due day before today has no completed instance and no skip. It shows with the **Uncompleted activities** from that day, and completing, moving to today or skipping it settles that day, so the schedule carries on unchanged.

**Reminder**
An optional time of day (`reminderTime`) set on an **Activity**. On any day the activity is planned (concrete or projected) and not yet completed or skipped, a notification is sent at that time, at most once per activity per day and not more than an hour late. While the planner is open the page sends it itself. On a device subscribed to push, the planner also hands the server its upcoming reminders (as fixed times, for the next 30 days), and a scheduled job sends them while the planner is closed; reopening the planner refreshes that list.

---

## Wellness Check

A periodic self-tracking prompt within the Energy Planner. The user configures how often it appears and which subjective metrics it captures, building a longitudinal record of personal warning signs (tiredness, irritability, poor sleep, etc.). Distinct from an **Activity** — it captures structured data rather than being completed/skipped, and does not consume **Daily capacity** or award **Points** the same way.

### Terms

**Wellness check**
The single, user-configurable prompt. Holds a calendar-anchored schedule (`anchorDate`, `frequency`, `unit`) and an ordered list of **Metrics**. Unlike a **Repeating activity**, it has no mutable `nextDueDate` — due-ness is *derived* from the schedule plus the **Wellness entry** history. Borrows the frequency/unit vocabulary but not the projection machinery.

**Period**
One occurrence window in the check's schedule (e.g. each Mon–Sun for a weekly check), defined by the anchor date and frequency. The check is **pending** whenever the period containing today has no **Wellness entry**; the prompt carries forward through the whole period until filled, then closes when the next period begins. There is no skip action — an unfilled period simply ends with no entry.

**Metric**
A named dimension the user rates each check, on a fixed 1–5 scale, with optional free-text labels for the low and high ends (e.g. "1 = Exhausted … 5 = Energised"). User-defined; the source of truth for what is asked. Raw values only — no "good/bad direction" semantics.

**Wellness entry**
The captured record for one filled check, dated to the day it was filled in (the actual report day, even if the period started earlier). Snapshots each configured metric's id, label, and value at capture time (value may be null for an unanswered metric), plus an optional free-text note — making entries self-describing, immutable historical records that survive later edits or deletion of a **Metric**. Must contain at least one answered metric or a note to count as filled.

_Avoid_: "mood log", "journal entry" (a wellness entry is structured ratings, not prose).

**Burnout check-in**
An opt-in part of the **Wellness check**, set up once through a short guided flow. When on, each check also asks which **Warning signs** the user has noticed, and the count lands in a **Burnout zone**. Shares the check's schedule; it has no cadence of its own.

**Warning sign**
One item on the burnout checklist, in one of four categories (physical, emotional, cognitive, behavioural). Starts from a default list of 32 taken from a burnout early-warning sheet; the user can remove any and add their own.

**Burnout zone**
Green, amber or red, from how many **Warning signs** were ticked against two user-set thresholds (`amberAt`, `redAt`; defaults 5 and 11, matching the sheet's "under 5 / 5–10 / over 10"). Snapshotted on the **Wellness entry** with the ticked signs, so history doesn't shift when thresholds change.

**Recovery level**
The user's own self-care ideas at three depths: Level 1 daily recovery, Level 2 weekly recovery, Level 3 after burnout. Each **Burnout zone** points to one level (green → daily, amber → weekly, red → after burnout), and the check shows the user's ideas for it.

_Avoid_: "self-care tier", "traffic light score".

---

## Bonsai Garden

An idle-game-style tree collection. Users grow trees by watering daily, buy equipment and species with points, apply fertilizers, and prune branches.

### Terms

**Bonsai tree**
A single tree in the garden. Has a species, active-days count (growth stage), equipped pot/stand, applied fertilizers, pruned branches, and a garden position.

**Growth stage**
A label derived from a tree's `activeDaysCount`: Seed → Sapling → Young Tree → Mature → Ancient.

**Daily advance**
The action of ticking the game forward one day. Triggers growth for watered trees, cleans expired fertilizers, and updates `lastGrowthCheckDate`.

**Points**
A cross-cutting reward currency. Awarded by the Energy Planner (completing activities) and spent in the Bonsai shop and Creature Glade. Playground games never generate points (see ADR 0003).

---

## Creature Glade

A peaceful creature-collecting game. Wild creatures visit the glade; the player builds trust through real-life-inspired taming actions until each creature settles as a resident, growing an ecosystem where every resident contributes a daily benefit. No failure states — low skill means slower taming, never loss.

### Terms

**Species**
A catalog definition of a creature kind: name, rarity, real or fantastical, favourite treat, approach/petting preferences, and benefit role. The source of truth for creature behaviour — never duplicated into game state.

**Wild visitor**
An untamed creature visiting the glade today. Accepts a limited set of taming actions per day. Visitors rotate daily: each **Daily glade advance** draws a fresh set of one to three species, weighted by rarity and by banked **Trust** (see ADR 0004).

**Trust**
A per-species meter raised by taming actions, with the threshold set by rarity. When a visitor departs, its trust is banked and resumes on its next visit — progress is never lost, and higher banked trust makes the species more likely to return. Reaching full trust tames the visitor, converting it into a **Resident**.

**Resident**
A tamed creature living in the glade. Contributes its species' benefit each **Daily glade advance**.

**Taming action**
One of three interactions a wild visitor accepts each day: _offer treat_, _approach_ (body language), and _pet_. Approach and pet each involve a light choice (posture / petting spot) checked against the species' preference — a matching choice earns bonus trust, a mismatch earns reduced trust, never negative. Pet and offer treat are locked at first — see **Taming skill** for the unlock order.

**Preference**
A species' favoured treat, approach posture, and petting spot. Each of the three has its own vague hint, which becomes visible once its mapped **Taming skill** reaches tier 2 — independent of whether the player has actually guessed that preference yet, so the hint helps find the answer rather than only confirming it after the fact. A single shared toggletip appears on the card once the first of the three skills reaches tier 3; within it, each preference type reveals its confirmed answer once that type's own skill reaches tier 3, then upgrades to a full log of every specific option tried (right or wrong) once that skill reaches tier 4 — an elimination aid for finding preferences not yet discovered, not just a record of ones that are (see ADR 0006).

**Taming skill**
One of three player skills: _Treat Cooking_, _Body Language_, _Petting Technique_. Skills gain XP through use and advance in tiers. They unlock sequentially: Body Language is available from the start; reaching tier 2 unlocks Petting Technique (and the pet action); reaching tier 2 in Petting Technique unlocks Treat Cooking (and cooking/offering treats). A locked skill neither earns XP nor accepts a lesson (see ADR 0005).

**Skill tier**
A skill's level. Advancing requires both a full XP bar and buying a **Lesson** with points. Higher tiers raise trust gains, sharpen preference hints, and unlock recipes.

**Lesson**
A points purchase that advances a skill to its next tier once the XP threshold is met. The primary points sink alongside ingredients.

**Ingredient**
A cooking input, bought with points or foraged by resident creatures.

**Recipe**
A combination of ingredients producing a **Treat**. Unlocked by Treat Cooking tier.

**Treat**
A cooked consumable offered to a wild visitor for trust. A species' **favourite treat** earns bonus trust.

**Benefit role**
The daily contribution a species makes as a resident: _Forager_ (gathers ingredients), _Soother_ (passively builds trust with wild visitors), _Beacon_ (attracts rarer visitors), or _Muse_ (boosts skill XP gains).

**Another round**
An **Extra** that lets a **Wild visitor** accept all three **Taming actions** again today. Offered once every action the player has unlocked has been taken.

**Invitation**
An **Extra** that brings one more **Wild visitor** for today, drawn with the same weights as the morning's visitors but never a species already here.

**Daily glade advance**
The once-per-calendar-day tick: yesterday's wild visitors depart (banking trust), a fresh set of one to three visitors is drawn, and resident benefits apply. Mirrors the Bonsai **Daily advance** pattern.

---

## Meadowmere

A smallholding sim in the Stardew Valley mould. The player walks a farmer around a single map, growing crops, foraging materials, and befriending its neighbours by giving them things they like. A chain of quests ties the loops together and gates every unlock. No failure states — crops never wither and friendship never decays.

### The world

**Vale**
The one map everything happens on: a grid of **Tiles** with a terrain layer and a set of **Features** standing on it. Nothing about it is persisted — it is derived from a fixed layout plus game state.

**Tile**
One square of the Vale. Its terrain decides whether the **Farmer** can stand on it.

**Farmer**
The player character. Has a position and a **Facing**.

**Facing**
Which of the four directions the farmer is looking. The tile in front is where every interaction happens.

**Feature**
Something standing on a tile that the farmer can act on: a **Plot**, a **Site**, a **Cottage**, the **Seed stall**, the **Barn cat**, an **Animal**, the **Otter**, or a **Keepsake**. Every feature blocks movement, so the rule is the same for all of them — stand beside it, face it, act on it.

**Cottage**
Where a **Neighbour** lives. Calling on one is how gifts are given and quests handed in.

**Seed stall**
Where seed packets and **Grow tonic** are bought with points (see ADR 0007, ADR 0009).

**Barn cat**
A cat that takes a different perch each day, there to be found and petted. Its perch is derived from the date of the last **Daily Meadowmere advance**, and only ever falls on hedge or rock — ground the farmer could never stand on — so a feature that moves every morning can never wall off a loop.

**Otter**
Floats on a different stretch of river each day once its quest is done, there to be found and greeted. Its perch comes from the same date as the **Barn cat**'s, and is always open water.

**Keepsake**
Something a neighbour gives the farm to keep — a scarecrow, a well, a windmill — as a **Quest reward**. It stands on a fixed tile in the Vale from then on, with nothing to do but look at it. Never stored: a keepsake is on the map exactly when the quest that gives it is in `completedQuestIds`.

**Animal**
Someone who lives in the yard between the beds and the lane: the hens, the goat or the sheep. Each arrives as a **Quest reward** and, like a **Keepsake**, is read off `completedQuestIds` rather than stored. Every so many calendar days it has one item waiting to be collected; only the date it last gave is stored, so time away costs nothing. With nothing waiting it can be petted. Every animal has open ground all the way round it.

**Interaction**
The action available on a feature given current state, plus the wording for it ("Water Parsnip in Plot 4"). Derived, never stored, so the prompt under the map and the feature's button can never disagree. Carries an optional **Detail**.

**Detail**
The second, quieter line of an **Interaction**: what a **Site** yields, whose quest opens a shut one, or how many days a **Planting** has left. Shown in the prompt and deliberately left out of the feature button's accessible name, which is recited on every pass over the map.

**Remark**
What the valley says back when the farmer is sent somewhere they can't go — the river, the hedge, the rocks, their own front door — or when the **Barn cat**, the **Otter** or an **Animal** is petted. Belongs to no feature, so unlike a **Detail** it is held in the world until the player does something else.

### The loops

**Crop**
A catalog definition of a plantable kind: seed cost in points, days to mature, base yield, and the **Produce** it gives. The source of truth for growing behaviour — never duplicated into game state.

**Plot**
One bed on the farm. Either bare or holding a **Planting**. The farm starts with six and grows to at most sixteen through quest rewards: a row at a time to twelve, then a bed at the end of each row.

**Planting**
A crop sown in a plot. Holds its `cropId`, `plantedDate`, and how many days it has been watered.

**Growth stage**
A label derived from days since `plantedDate`: Seed → Sprout → Budding → Ripe. Derived on every read, never counted up day by day, so time away from the game ripens crops correctly (see ADR 0007).

**Watering**
Once per plot per calendar day. Each watered day adds one to the eventual harvest — watering is a bonus that raises yield, never a requirement for growth.

**Produce**
What harvesting a ripe planting yields. Spent on **Gifts** and **Quest** deliveries; never sold.

**Material**
An item gathered from the **Wilds**. Interchangeable with produce as gift and quest currency — both are **Items** in one vocabulary.

**Item**
Anything that can sit in the **Larder**: produce, material, or what an **Animal** gives.

**Larder**
The player's item store. (Distinct from the Creature Glade's **Pantry**, which holds ingredients and treats.)

**Wilds**
The land beyond the farm, made up of **Sites**. Named "wilds" rather than "zones" — **Zone** already means a time-of-day slot in the Energy Planner.

**Site**
A named place in the wilds (The Hedgerow, The Riverbank, Stonewood, The Old Orchard, Misty Fen, The Old Jetty) with its own material pool. Only the hedgerow is open at the start; the rest are unlocked by quests, and stand behind a shut gate on the map until then.

**Forage trip**
One visit to an unlocked site, turning up one or two of a material. Three trips a day, refilled by the **Daily Meadowmere advance**.

**Neighbour**
One of five villagers, each with a set of liked **Items**, a **Friendship** meter, and a **Cottage** on the map. Nessa, Bram, Marigold and Wren are there from the start; Isla moors her houseboat (which is her **Cottage**) when the quest that brings her is done.

**Friendship**
A per-neighbour meter from 0–100, raised by **Gifts** and quest rewards, never lowered. Crossing a threshold advances the **Friendship tier**.

**Friendship tier**
A label derived from friendship: Stranger → Acquaintance → Friend → Confidant → Dear Friend. Some quests require reaching a tier.

**Gift**
One item given to one neighbour, once per neighbour per calendar day. A liked item earns more friendship than a neutral one, and every gift earns less the higher the **Friendship tier** already reached, so closeness takes weeks rather than days; nothing a neighbour receives ever loses them any. Which items are favourites is never listed: the player finds them by giving, and the neighbour's gift hints keep track of what has been tried and which turned out to be favourites.

**Quest**
An objective set by a neighbour. Auto-unlocks when its prerequisites are met — there is no accept step — and is handed in by calling on whoever set it. Only `completedQuestIds` is stored; a quest's status (_locked_ → _active_ → _ready_ → _completed_) and its progress checklist are derived from current state, so progress can't desync from the larder it is counted against.

**Quest journal**
A read-only account of the whole chain, opened from above the map. Quests are handed in at a **Cottage**, not here.

**Quest requirement**
What a quest asks for: items to hand in, and/or a friendship tier to have reached. Both are checked against current state. Handing in consumes the items; friendship is a standing relationship, not a cost.

**Quest reward**
What a quest pays out: seeds, items, a crop unlock, a site unlock, extra plots, a **Keepsake**, an **Animal**, a new **Neighbour**, the **Otter**, or friendship — never points (see ADR 0003 and ADR 0007).

**Errand**
A small repeatable ask, one a day once the first quest is done: one neighbour wants two or three of something the player can already grow, forage or collect, preferring something they like. Handed in at their **Cottage** for seeds and friendship. Derived from the date and what is unlocked; only `lastErrandDate` is stored, to allow one hand-in a day. Keeps something to aim for after the quest chain runs out.

**Extra trip**
A forage trip bought with points once the day's free trips are spent. Its price climbs with each one bought that day, up to a daily cap. An **Extra** (see Shared Infrastructure).

**Grow tonic**
An **Extra** from the **Seed stall** that moves every growing planting a day further along, by moving its `plantedDate` a day earlier. Only sold while something is growing.

**Extra gift**
An **Extra** that lets a neighbour already given today's **Gift** take one more. Once per neighbour per day.

**Daily Meadowmere advance**
The once-per-calendar-day tick: forage trips refill and the digest reports what ripened while the player was away. Growth needs no work here because it is derived. Watering and gifting limits expire on their own, being date-stamped. Mirrors the Bonsai **Daily advance** and **Daily glade advance** pattern.

---

## Trait Map

A public map of neurodivergent traits, for the Neurodiversity section. Its reference data is in `data/trait-map` and is checked by `loadTraitMap`. For reflection, never diagnosis.

### Terms

**Trait**
One experience, such as Hyperactivity, named so that a higher score means "this applies to me more". Its name and `id` both say what stands out about the person, and never just name a skill or sense that everyone has: "Trouble Finding Words", not "Finding Words", and "Strong Pattern Recognition", not "Pattern Recognition". Its `id` is permanent once the map launches. Two other kinds of entry share its format: an **overview**, which points to other traits and isn't scored, and a **related experience**, such as Masking, which traits feed into.

**Neurotype**
A label that traits are linked with, such as ADHD or autism. A neurotype missing from a trait means "not looked at yet", never "not linked". Anything specific to one neurotype goes in that link's note, not the trait's description, unless the trait can't be described without it.

**Health note**
One note in the map's own description (`HealthNote`), saying that the map isn't health advice, only collects strategies recommended elsewhere, and when to get medical help: something new, getting worse, affecting your health or starting suddenly. Don't repeat it in a trait. Only add a warning to a trait when it names something the general one would miss, such as gasping in your sleep.

**Evidence level**
How official one trait's link with one neurotype is: _diagnostic_ (part of the DSM-5-TR or ICD-11 criteria), _research_ or _reported_ (mostly lived experience).

**Domain**
The group a trait is listed under, such as Sensory or Attention.

**Can help** / **Can be hard**
Two separate lists on every trait of ways it can be useful or difficult, each with an optional "when". Either can be empty on purpose. No trait is labelled a strength or a struggle: that's for each person to say.
_Avoid_: "strength" as a property of a trait.

**My map** / **Shared map**
My map is the visitor's own answers, kept only in their browser. A shared map is a copy of someone's answers held in a **share link**, after the `#`, so the site never receives or stores it. Opening one never changes the visitor's own map until they choose to save it. See `docs/my-trait-map-file.md`.

**Strategies**
What people do to make a trait's hard parts easier, such as having routines. Kept apart from how the trait itself can help. Include anything with a source that people can do without a diagnosis or prescription, such as exercise or caffeine. It doesn't have to help everyone: if it makes things worse for some people, say so in its caveat. A strategy that several traits use is **shared**: written once with its caveat, while each trait cites its own sources for it. Therapy and coaching count too, with a note that they need a professional but often not a diagnosis. Leave out prescription medication, and drugs or activities that may be illegal.

**Connection**
How two traits relate: they overlap, contrast, or one feeds into the other. Listed once and shown on both.

**Draft** / **Reviewed**
A trait is a draft until every claim it makes cites a source that someone has checked.

**Notes to check**
A trait's open questions (`to_check`). Readable in the repo, but never sent to the site.

**My map**
One visitor's own answers, kept only in their browser and in files they export (see `docs/my-trait-map-file.md`). Never mixed with the reference data, left out of the planner's backups, and never added up or matched to a neurotype.
_Avoid_: results, profile, test.

**Score**
How much a trait applies to a visitor, from 0 to 4. They can answer "not sure" or skip instead. Spiky Profile isn't scored, as it describes the shape of a whole map.

**Effect**
A visitor's optional answer on whether a trait mostly helps, mostly gets in the way, both, depends or neither. Never changes the score.

**Constellation**
A visitor's answers drawn as stars on one big map that they can zoom and move. A star is bigger the higher its score, and choosing one lets them score it there. Every trait has a permanent place, the same for everyone, so that maps are easy to compare.

**Lines**
The other way to see a visitor's answers: a thickening line for each score, grouped by domain with the highest first. Easier to read and compare than the constellation, but it doesn't show how traits connect.

**Star number** / **Seat**
What fixes those places. A trait's `star` is its place in its domain's circle, counting outwards from the middle, and a domain's `seat` is its circle's place in the ring. Related experiences go in the middle of the ring. New traits and domains take the next free number, and nobody else's stars move.

**Scale version**
Goes up when a description of 0, 2 or 4 changes meaning, so that My map can ask people whether their answer still fits. A unit test flags any change of wording.

---

## Shared Infrastructure

**Extra**
A speedup bought with points inside a Playground game. Its price climbs with each one bought that day and stops at a daily cap; the record of what was bought (`extrasBought`) counts as nothing once its date has passed (see ADR 0009).

**Restart**
Trading a Meadowmere or Creature Glade game's progress for a **Restart bonus**. Offered from 13 quests or 11 residents. What was learned stays: Meadowmere's gift hints, Glade's discovered and tried preferences. Points are never touched.

**Restart bonus**
What a **Restart** adds to the **Points multiplier**, in whole percent: 4 per Meadowmere quest completed; 3, 5, 10, 15 or 25 per Glade resident by rarity.

**Points multiplier**
One plus every **Restart bonus** from both games. Scales every points award from the Energy Planner, so a restart in either game speeds up every game. Stored on its own (`points-prestige`), never in a game's save.

**Points system**
The cross-cutting module that manages the points currency shared between the Energy Planner and the Playground games (Bonsai Garden, Creature Glade, Meadowmere). Handles awarding, spending, particle animations, and localStorage persistence.

**Colour theme**
A **preset** (Violet, the site's own colours, or one of six others) plus the person's optional main colour and background tint. It replaces the primary and grey ramps and the tokens under "Colour theme" in `globals.css`, keeping each shade's brightness. Separate from the light, dark or system **theme**. Saved per device. Colours that carry meaning (energy types, points, burnout zones) and game scenery never follow it.
