# Creative Lineage Operating Loop

Creative Lineage is a local-first creative recommendation engine.

It recommends films by following creative lineage signals: production companies, producers, directors, writers, cinematographers, editors, composers, tags, and repeated collaborators.

## Loop

```text
film data
  → ratings
  → lineage profile
  → recommendations
  → watchlist
  → promote/unpromote
  → activity log
  → contributor index
  → lineage graph
  → state summary
```

## Core commands

```bash
npm run lineage:validate
npm run lineage:profile
npm run lineage:recommend
npm run linease:suggest
npm run lineage:watchlist
npm run lineage:activity
npm run lineage:summary
npm run lineage:contributors
npm run lineage:graph
npm test
```

## Add a candidate

```bash
npm run lineage:intake -- intake/prisoners-example.json
npm test
```

Candidate intake validates a film JSON file, appends it to `data/films.json`, and creates a watchlist item.

## Promote a watched candidate

```bash
npm run lineage:promote -- civil-war-2024 4
npm test
```

Promotion adds the film to `data/ratings.json`, marks the watchlist entry as rated, and records activity.

## Correct a mistaken promotion

```bash
npm run lineage:unpromote -- civil-war-2024
npm test
```

Unpromotion removes the rating, returns the film to candidate status, and records activity.

## Look up a contributor

```bash
npm run lineage:contributor -- "Alex Garland"
```

Contributor lookup writes `reports/contributor-detail.md` and `reports/contributor-detail.json`.

## Sources

A **source** is an upstream surface that feeds lanes and owns no outcomes. This is
deliberately not the same thing as an `externalSystem`:

| | externalSystem | source |
|---|---|---|
| Owns data | yes | no |
| Scores / recommends / resolves | yes | no |
| Produces a status report | yes | no — it is reported *on* |
| Example | TasteGraph | Cosmos, Mymind |

Sources are registered in `interest-lanes/sources/data/registry.json` against
`interest-lanes/schemas/source.schema.json`. Each source declares:

- `captureRule` — what belongs in it, written so an item can be judged in or out
- `promotionCriteria` — what earns an item passage out of it
- `promotesTo` — the source or lane an item moves to, or `null` when terminal
- `cadenceDays` — how often the source is swept
- `domains[].feeds` — which interest lanes each internal cluster supplies

Roles describe where material originates:

- `capture` — arrives unfiltered from outside
- `authored` — originates in the source itself, and is canonical the moment it is written
- `canonical` — arrives only by promotion

Only `canonical` may be terminal. A `capture` or `authored` source with no
`promotesTo` fails validation, because material that promotes nowhere accumulates
and never reaches a lane.

The `authored` role exists because Cosmos turned out to hold both kinds of thing.
Fourteen items sat in one collection: two external saves and roughly ten
principles written in place, structured Core / Rules / Goal. Routing written
principles through a canonical store is a step that does nothing — they are
already the canonical artifact — so the surface is registered twice, once as
`cosmos` for what is pulled in and once as `cosmos-notes` for what is written
there. The notes promote straight to their lane.

### Commands

```bash
npm run sources:validate
npm run sources:status
npm run sources:review -- cosmos
```

`sources:review` stamps `lastReviewedAt`, which moves the source's due date.

### Reports

- `interest-lanes/sources/reports/status.md`

The report is deterministic: `dueAt` is derived from `lastReviewedAt + cadenceDays`,
never from the clock, so it changes only when the registry changes. Whether a source
is *overdue* is evaluated by the reader at read time, and the operator brief is that
reader — it carries a `## Sources` section listing every sweep currently due, so an
unswept source competes for attention alongside lane rotation instead of sitting in
a report nobody opens.

Lane supply is three-valued, and the distinction matters: a lane is fed by a
`source`, backed by an `engine` (an `externalSystem` that owns its material
outright), or has neither. Only the third case is starved.

The report surfaces two structural gaps nothing else in the system reports:
domains that feed no lane, and lanes with no upstream supply at all.

Note that the `imports/` adapters are sources in everything but name — the
Letterboxd README already describes Letterboxd as "an external signal source",
and import-status already holds the rule that external account data should feed
Creative Lineage as signals rather than own its core data. Registering them here
puts that existing idea under one contract.

## Reports

Primary reports:

- `reports/state-summary.md`
- `reports/recommendations.md`
- `reports/watchlist.md`
- `reports/lineage-profile.md`
- `reports/contributor-index.md`
- `reports/lineage-graph.md`
- `reports/activity-log.md`

## Guardrail

Every meaningful change should pass:

```bash
npm test
```

GitHub branch protection requires the `npm test` CI check before normal merges into `main`.
