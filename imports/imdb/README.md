# IMDb Import Adapter

This lane treats IMDb as an external signal source.

The adapter reads an IMDb ratings CSV and converts rows into Creative Lineage rating candidates without mutating core data directly.

## Command

```bash
npm run import:imdb -- samples/imdb/ratings.csv
```

## Output

- `reports/imdb-import-preview.json`
- `reports/imdb-import-preview.md`
