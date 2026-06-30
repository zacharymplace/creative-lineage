# Creative Lineage Graph Report

## Graph Counts

- Film nodes: **15**
- Contributor nodes: **135**
- Total nodes: **150**
- Contributor-to-film edges: **184**

## Edge Counts by Role

- Producer: **54**
- Production Company: **35**
- Writer: **27**
- Composer: **20**
- Editor: **18**
- Cinematographer: **15**
- Director: **15**

## Most Connected Contributors

- **A24** — Production Company; 6 edge(s)
- **Denis Villeneuve** — Director; 5 edge(s)
- **Alex Garland** — Director; 3 edge(s)
- **Alex Garland** — Writer; 3 edge(s)
- **Allon Reich** — Producer; 3 edge(s)
- **Andrew Macdonald** — Producer; 3 edge(s)
- **Ben Salisbury** — Composer; 3 edge(s)
- **DNA Films** — Production Company; 3 edge(s)
- **Film4** — Production Company; 3 edge(s)
- **Geoff Barrow** — Composer; 3 edge(s)
- **Jóhann Jóhannsson** — Composer; 3 edge(s)
- **Rob Hardy** — Cinematographer; 3 edge(s)
- **Adele Romanski** — Producer; 2 edge(s)
- **Barry Jenkins** — Director; 2 edge(s)
- **Barry Jenkins** — Writer; 2 edge(s)
- **Christine Vachon** — Producer; 2 edge(s)
- **David Hinojosa** — Producer; 2 edge(s)
- **Dede Gardner** — Producer; 2 edge(s)
- **James Laxton** — Cinematographer; 2 edge(s)
- **James Wilson** — Producer; 2 edge(s)

## Visualization Contract

`reports/lineage-graph.json` contains `nodes` and `edges` for future graph visualization. Contributor nodes connect to film nodes through `contributed_to` edges. Edges include role category, film metadata, and rating when available.
