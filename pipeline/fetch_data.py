#!/usr/bin/env python3
"""Fetch Fred Hutch research data with the three *-fetch tools.

Runs each tool's full pipeline and writes raw, schema-versioned JSON documents
into data/raw/. Sources can be selected on the command line:

    uv run python pipeline/fetch_data.py                # everything
    uv run python pipeline/fetch_data.py publications   # just PubMed
    uv run python pipeline/fetch_data.py grants trials  # grants + trials
"""

from __future__ import annotations

import sys
from pathlib import Path

from nihreporter_fetch import Options as ReporterOptions
from nihreporter_fetch import QuerySpec as ReporterQuery
from nihreporter_fetch import run as reporter_run
from pubmed_fetch import Options as PubmedOptions
from pubmed_fetch import QuerySpec as PubmedQuery
from pubmed_fetch import run as pubmed_run
from trials_fetch import Options as TrialsOptions
from trials_fetch import QuerySpec as TrialsQuery
from trials_fetch import run as trials_run

RAW_DIR = Path(__file__).resolve().parent.parent / "data" / "raw"

# Affiliation phrase used by Fred Hutch researchers in PubMed.
PubmedAffiliation = "Fred Hutchinson"
# RePORTER organization wildcard (matches current and former legal names).
ReporterOrg = "FRED HUTCH*"
# ClinicalTrials.gov sponsor/site text.
TrialsName = "Fred Hutchinson"

# Fiscal years of funding history to collect for trend charts.
HistoryYears = [2022, 2023, 2024, 2025, 2026]


def fetch_publications() -> int:
    """PubMed: papers with a Fred Hutchinson affiliation, past year."""
    result = pubmed_run(
        PubmedOptions(
            spec=PubmedQuery(organizations=[PubmedAffiliation]),
            days=365,
            max_results=None,  # no cap
            icite=True,  # citation metrics for the papers
            output_file=str(RAW_DIR / "publications.json"),
            display=False,
        )
    )
    info = result.search_info
    print(
        f"publications: {info.get('total_articles')} articles "
        f"(found {info.get('total_found')}, complete={info.get('complete')})"
    )
    return result.exit_code


def fetch_grants() -> int:
    """NIH RePORTER: active Fred Hutch awards, plus 5 years of history."""
    active = reporter_run(
        ReporterOptions(
            spec=ReporterQuery(org_names=[ReporterOrg], active=True),
            max_results=None,
            publications=True,  # linked PMIDs for cross-linking to papers
            output_file=str(RAW_DIR / "grants_active.json"),
            display=False,
        )
    )
    info = active.search_info
    print(
        f"grants (active): {info.get('total_projects')} projects "
        f"(found {info.get('total_found')}, complete={info.get('complete')})"
    )

    history = reporter_run(
        ReporterOptions(
            spec=ReporterQuery(org_names=[ReporterOrg], fiscal_years=HistoryYears),
            max_results=None,
            output_file=str(RAW_DIR / "grants_history.json"),
            display=False,
        )
    )
    info = history.search_info
    print(
        f"grants (FY{HistoryYears[0]}-{HistoryYears[-1]}): "
        f"{info.get('total_projects')} project-years "
        f"(found {info.get('total_found')}, complete={info.get('complete')})"
    )
    return max(active.exit_code, history.exit_code)


def fetch_trials() -> int:
    """ClinicalTrials.gov: trials sponsored by/collaborating with Fred Hutch,
    plus trials with a Fred Hutch site."""
    sponsored = trials_run(
        TrialsOptions(
            spec=TrialsQuery(sponsors=[TrialsName]),
            max_results=None,
            output_file=str(RAW_DIR / "trials_sponsor.json"),
            display=False,
        )
    )
    info = sponsored.search_info
    print(
        f"trials (sponsor/collaborator): {info.get('total_studies')} studies "
        f"(found {info.get('total_found')}, complete={info.get('complete')})"
    )

    sites = trials_run(
        TrialsOptions(
            spec=TrialsQuery(locations=[TrialsName]),
            max_results=None,
            output_file=str(RAW_DIR / "trials_sites.json"),
            display=False,
        )
    )
    info = sites.search_info
    print(
        f"trials (Fred Hutch site): {info.get('total_studies')} studies "
        f"(found {info.get('total_found')}, complete={info.get('complete')})"
    )
    return max(sponsored.exit_code, sites.exit_code)


FETCHERS = {
    "publications": fetch_publications,
    "grants": fetch_grants,
    "trials": fetch_trials,
}


def main(argv: list[str]) -> int:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    names = argv[1:] or list(FETCHERS)
    unknown = set(names) - set(FETCHERS)
    if unknown:
        print(f"unknown source(s): {', '.join(sorted(unknown))}", file=sys.stderr)
        print(f"choose from: {', '.join(FETCHERS)}", file=sys.stderr)
        return 1
    worst = 0
    for name in names:
        print(f"=== fetching {name} ===", flush=True)
        worst = max(worst, FETCHERS[name]())
    return worst


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))