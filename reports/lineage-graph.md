# Creative Lineage Graph Report

## Graph Counts

- Film nodes: **12**
- Contributor nodes: **102**
- Total nodes: **114**
- Contributor-to-film edges: **140**

## Edge Counts by Role

- Producer: **38**
- Production Company: **26**
- Writer: **20**
- Composer: **17**
- Editor: **15**
- Cinematographer: **12**
- Director: **12**

## Most Connected Contributors

- **Denis Villeneuve** — Director; 5 edge(s)
- **A24** — Production Company; 4 edge(s)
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
