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
