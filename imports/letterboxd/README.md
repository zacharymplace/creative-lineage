# Letterboxd Import Adapter

This lane treats Letterboxd as an external signal source.

The adapter reads a Letterboxd ratings CSV and converts rows into Creative Lineage rating candidates without mutating core data directly.

## Input

Expected CSV columns:

- `Date`
- `Name`
- `Year`
- `Letterboxd URI`
- `Rating`

## Output

- `reports/letterboxd-import-preview.json`
- `reports/letterboxd-import-preview.md`

## Command

```bash
npm run import:letterboxd -- samples/letterboxd/ratings.csv
```
