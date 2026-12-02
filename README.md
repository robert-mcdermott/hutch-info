# Hutch Info Dashboard

A research explorer for **Fred Hutch Cancer Center** — the latest papers from our
researchers, our active NIH-funded grants, and the clinical trials we lead and
support. Built with data from the
[pubmed-fetch](https://github.com/robert-mcdermott/pubmed-fetch),
[nihreporter-fetch](https://github.com/robert-mcdermott/nihreporter-fetch), and
[trials-fetch](https://github.com/robert-mcdermott/trials-fetch) tools.

## What's inside

| View | Data |
| --- | --- |
| **Overview** | Headline stats, publication activity, NIH funding history, trial status, research focus areas |
| **Publications** | Past-year papers with a Fred Hutch affiliation, with iCite citation metrics, open-access status, and links to the grants and trials behind them |
| **Grants** | Active NIH awards (parent awards, subprojects flagged), funding by institute and mechanism, linked publications |
| **Clinical Trials** | Trials where Fred Hutch is lead sponsor, collaborator, or a study site — filterable by status, phase, and role |

## Project layout

```
pipeline/
  fetch_data.py        # runs the three *-fetch tools -> data/raw/
  build_dashboard.py   # normalizes raw output -> web/public/data/*.json
data/raw/              # raw tool output (gitignored)
web/                   # Vite + React + TypeScript + Tailwind dashboard
  public/data/         # compact JSON the site loads
  src/pages/           # Overview, Publications, Grants, Trials
```

## Refresh the data

Requires [uv](https://docs.astral.sh/uv/). The three fetch tools are declared as
git dependencies in `pyproject.toml`.

```bash
uv sync                                   # install the fetch tools
uv run python pipeline/fetch_data.py      # fetch everything (or: publications | grants | trials)
uv run python pipeline/build_dashboard.py # normalize into web/public/data/
```

The fetches are incremental-friendly: re-running overwrites the raw files with
fresh data. Each tool records provenance and completeness in its `search_info`
block, which is surfaced in `web/public/data/summary.json`.

## Run the dashboard

```bash
cd web
npm install
npm run dev      # development server at http://localhost:5173
npm run build    # production build into web/dist
npm run preview  # serve the production build at http://localhost:4173
```

**Serving the production build:** the files in `web/dist` must be served from
the server's root, because the built app references absolute paths like
`/assets/index-*.js` and `/data/*.json`. Do **not** open `dist/index.html`
directly in a browser (`file://` breaks those paths) and do not point a static
server at `web/` (that serves the source, not the build). Either use
`npm run preview`, or serve the `dist` directory itself:

```bash
cd web/dist && python3 -m http.server 8000   # http://localhost:8000
```

## Deploy to GitHub Pages

The repo's Pages site is served from a subpath
(`https://robert-mcdermott.github.io/hutch-info/`), so the build must know the
base path. `web/vite.config.ts` sets `base: '/hutch-info/'`, and the app reads
`import.meta.env.BASE_URL` for data and logo URLs.

```bash
cd web
npm run build
cd ..
rm -rf docs && cp -R web/dist docs
git add docs web/vite.config.ts web/index.html web/src
git commit -m "Rebuild dashboard for GitHub Pages"
git push
```

In the repository settings, set **Pages → Build and deployment → Source** to
"Deploy from a branch" and select the branch with `/docs`. If you rename the
repository, update `base` in `web/vite.config.ts` to match.

## Data notes

- **Publications** — PubMed affiliation search for "Fred Hutchinson", past 365
  days. Includes preprints (e.g. bioRxiv/medRxiv). Citation metrics come from
  NIH iCite; very recent papers may not have metrics yet.
- **Grants** — NIH RePORTER organization wildcard `FRED HUTCH*`, which matches
  both the current and former legal names. The active set includes subproject
  records; funding totals exclude them to avoid double counting. Five fiscal
  years of history (FY2022–FY2026) power the trend charts.
- **Trials** — ClinicalTrials.gov sponsor/collaborator search plus a site
  search for "Fred Hutchinson", deduplicated by NCT ID. Each trial is labeled
  *Fred Hutch-led*, *Collaborator*, or *Study site*.
- Cross-links: PubMed grant IDs are normalized and matched to RePORTER core
  project numbers; trial references (RESULT/DERIVED PMIDs) link back to papers.