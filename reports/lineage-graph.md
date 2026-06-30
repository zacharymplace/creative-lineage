# Creative Lineage Graph Report

## Graph Counts

- Film nodes: **11**
- Contributor nodes: **92**
- Total nodes: **103**
- Contributor-to-film edges: **129**

## Edge Counts by Role

- Producer: **36**
- Production Company: **24**
- Writer: **17**
- Composer: **16**
- Editor: **14**
- Cinematographer: **11**
- Director: **11**

## Most Connected Contributors

- **A24** — Production Company; 4 edge(s)
- **Denis Villeneuve** — Director; 4 edge(s)
- **Alex Garland** — Director; 3 edge(s)
- **Alex Garland** — Writer; 3 edge(s)
- **Allon Reich** — Producer; 3 edge(s)
- **Andrew Macdonald** — Producer; 3 edge(s)
- **Ben Salisbury** — Composer; 3 edge(s)
- **DNA Films** — Production Company; 3 edge(s)
- **Geoff Barrow** — Composer; 3 edge(s)
- **Jóhann Jóhannsson** — Composer; 3 edge(s)
- **Rob Hardy** — Cinematographer; 3 edge(s)
- **Adele Romanski** — Producer; 2 edge(s)
- **Barry Jenkins** — Director; 2 edge(s)
- **Barry Jenkins** — Writer; 2 edge(s)
- **Dede Gardner** — Producer; 2 edge(s)
- **Film4** — Production Company; 2 edge(s)
- **James Laxton** — Cinematographer; 2 edge(s)
- **Jeremy Kleiner** — Producer; 2 edge(s)
- **Joe Walker** — Editor; 2 edge(s)
- **Joi McMillon** — Editor; 2 edge(s)

## Visualization Contract

`reports/lineage-graph.json` contains `nodes` and `edges` for future graph visualization. Contributor nodes connect to film nodes through `contributed_to` edges. Edges include role category, film metadata, and rating when available.
