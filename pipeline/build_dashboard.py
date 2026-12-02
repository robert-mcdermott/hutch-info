#!/usr/bin/env python3
"""Normalize raw *-fetch output into compact JSON for the dashboard.

Reads data/raw/*.json (written by fetch_data.py) and writes:

    web/public/data/publications.json   past-year papers
    web/public/data/grants.json         active grants
    web/public/data/grants_history.json FY2022-2026 project-years (trends)
    web/public/data/trials.json         trials led by / at Fred Hutch
    web/public/data/summary.json        headline counts + provenance

Run with: uv run python pipeline/build_dashboard.py
"""

from __future__ import annotations

import json
import re
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT / "data" / "raw"
OUT_DIR = ROOT / "web" / "public" / "data"

ABSTRACT_LIMIT = 1200
SUMMARY_LIMIT = 1000


def load(name: str) -> dict:
    with open(RAW_DIR / name, encoding="utf-8") as fh:
        return json.load(fh)


def truncate(text: str | None, limit: int) -> str | None:
    if not text:
        return None
    text = " ".join(text.split())
    return text if len(text) <= limit else text[: limit - 1].rstrip() + "…"


def norm_grant_id(value: str) -> str:
    """Normalize a PubMed grant ID for matching RePORTER core project numbers."""
    return re.sub(r"[^A-Z0-9]", "", value.upper())


def split_grant_ids(raw: str) -> list[str]:
    # PubMed sometimes packs several IDs into one field, comma-separated.
    return [norm_grant_id(part) for part in raw.split(",") if norm_grant_id(part)]


def build_publications() -> list[dict]:
    doc = load("publications.json")
    records = []
    for article in doc["articles"]:
        authors = article.get("authors") or []
        fh_authors = [
            a.get("name")
            for a in authors
            if any("fred hutch" in aff.lower() for aff in a.get("affiliations") or [])
        ]
        metrics = article.get("metrics") or {}
        fulltext = article.get("fulltext") or {}
        grant_ids: set[str] = set()
        for grant in article.get("grants") or []:
            if grant.get("grant_id"):
                grant_ids.update(split_grant_ids(grant["grant_id"]))
        records.append(
            {
                "id": article["pmid"],
                "title": article.get("title"),
                "journal": article.get("journal_abbrev") or article.get("journal"),
                "date": article.get("date"),
                "year": article.get("year"),
                "doi": article.get("doi"),
                "url": article.get("url"),
                "authors": article.get("authors_display"),
                "author_count": len(authors),
                "first_author": authors[0].get("name") if authors else None,
                "last_author": authors[-1].get("name") if len(authors) > 1 else None,
                "fh_authors": fh_authors,
                "mesh": (article.get("mesh_terms") or [])[:10],
                "keywords": (article.get("keywords") or [])[:10],
                "types": article.get("publication_types") or [],
                "retracted": bool(article.get("is_retracted")),
                "citations": metrics.get("citation_count"),
                "rcr": metrics.get("relative_citation_ratio"),
                "nih_percentile": metrics.get("nih_percentile"),
                "access": fulltext.get("access_type"),
                "fulltext_url": fulltext.get("url"),
                "license": fulltext.get("license"),
                "grant_ids": sorted(grant_ids),
                "funders": sorted(
                    {g["agency"] for g in article.get("grants") or [] if g.get("agency")}
                ),
                "abstract": truncate(article.get("abstract"), ABSTRACT_LIMIT),
            }
        )
    records.sort(key=lambda r: (r["date"] or "", r["id"]), reverse=True)
    return records


def build_grants() -> list[dict]:
    doc = load("grants_active.json")
    records = []
    for project in doc["projects"]:
        org = project.get("organization") or {}
        admin_ic = project.get("admin_ic") or {}
        study_section = project.get("study_section") or {}
        records.append(
            {
                "id": project["appl_id"],
                "project_num": project.get("project_num"),
                "core": project.get("core_project_num"),
                "subproject": project.get("subproject_id") is not None,
                "title": project.get("project_title"),
                "fiscal_year": project.get("fiscal_year"),
                "activity": project.get("activity_code"),
                "app_type": project.get("application_type"),
                "ic": admin_ic.get("abbreviation"),
                "ic_name": admin_ic.get("name"),
                "agency": project.get("agency_code"),
                "amount": project.get("award_amount"),
                "direct": project.get("direct_cost"),
                "indirect": project.get("indirect_cost"),
                "start": project.get("project_start_date"),
                "end": project.get("project_end_date"),
                "notice": project.get("award_notice_date"),
                "is_new": bool(project.get("is_new")),
                "pi": project.get("contact_pi_name"),
                "pis": [
                    {"name": pi.get("full_name"), "contact": bool(pi.get("is_contact_pi"))}
                    for pi in project.get("principal_investigators") or []
                ],
                "org": org.get("name"),
                "city": org.get("city"),
                "state": org.get("state"),
                "categories": [c.get("name") for c in project.get("spending_categories") or []],
                "terms": (project.get("pref_terms") or [])[:15],
                "study_section": study_section.get("name"),
                "abstract": truncate(project.get("abstract_text"), ABSTRACT_LIMIT),
                "pmids": project.get("publications") or [],
                "url": project.get("url"),
            }
        )
    records.sort(key=lambda r: (r["amount"] or 0), reverse=True)
    return records


def build_grants_history() -> list[dict]:
    doc = load("grants_history.json")
    records = []
    for project in doc["projects"]:
        admin_ic = project.get("admin_ic") or {}
        records.append(
            {
                "core": project.get("core_project_num"),
                "title": project.get("project_title"),
                "year": project.get("fiscal_year"),
                "activity": project.get("activity_code"),
                "ic": admin_ic.get("abbreviation"),
                "amount": project.get("award_amount"),
                "app_type": project.get("application_type"),
                "subproject": project.get("subproject_id") is not None,
                "pi": project.get("contact_pi_name"),
                "pis": [
                    pi.get("full_name") for pi in project.get("principal_investigators") or []
                ],
                "start": project.get("project_start_date"),
                "end": project.get("project_end_date"),
            }
        )
    return records


def fred_hutch_role(study: dict) -> str:
    lead = ((study.get("lead_sponsor") or {}).get("name") or "").lower()
    if "fred hutch" in lead:
        return "lead"
    if any(
        "fred hutch" in (c.get("name") or "").lower()
        for c in study.get("collaborators") or []
    ):
        return "collaborator"
    return "site"


def build_trials() -> list[dict]:
    # Union of sponsor/collaborator and site searches, deduped by NCT ID.
    studies: dict[str, dict] = {}
    for name in ("trials_sponsor.json", "trials_sites.json"):
        for study in load(name)["studies"]:
            studies.setdefault(study["nct_id"], study)

    records = []
    for study in studies.values():
        lead = study.get("lead_sponsor") or {}
        fh_sites = [
            {
                "facility": loc.get("facility"),
                "status": loc.get("status"),
                "city": loc.get("city"),
            }
            for loc in study.get("locations") or []
            if "fred hutch" in (loc.get("facility") or "").lower()
        ]
        records.append(
            {
                "id": study["nct_id"],
                "title": study.get("brief_title"),
                "official_title": study.get("official_title"),
                "acronym": study.get("acronym"),
                "status": study.get("overall_status"),
                "phases": study.get("phases") or [],
                "study_type": study.get("study_type"),
                "enrollment": study.get("enrollment"),
                "enrollment_type": study.get("enrollment_type"),
                "start": study.get("start_date"),
                "start_type": study.get("start_date_type"),
                "primary_completion": study.get("primary_completion_date"),
                "completion": study.get("completion_date"),
                "conditions": (study.get("conditions") or [])[:8],
                "keywords": (study.get("keywords") or [])[:8],
                "interventions": [
                    {"type": iv.get("type"), "name": iv.get("name")}
                    for iv in (study.get("interventions") or [])[:8]
                ],
                "sponsor": lead.get("name"),
                "sponsor_class": lead.get("class"),
                "collaborators": [
                    c.get("name") for c in study.get("collaborators") or [] if c.get("name")
                ],
                "fh_role": fred_hutch_role(study),
                "officials": [
                    {"name": o.get("name"), "role": o.get("role")}
                    for o in (study.get("officials") or [])[:6]
                ],
                "fh_sites": fh_sites,
                "site_count": len(study.get("locations") or []),
                "countries": study.get("countries") or [],
                "has_results": bool(study.get("has_results")),
                "result_pmids": [
                    ref.get("pmid")
                    for ref in study.get("references") or []
                    if ref.get("type") in ("RESULT", "DERIVED") and ref.get("pmid")
                ],
                "summary": truncate(study.get("brief_summary"), SUMMARY_LIMIT),
                "sex": study.get("sex"),
                "min_age": study.get("minimum_age"),
                "max_age": study.get("maximum_age"),
                "healthy_volunteers": study.get("healthy_volunteers"),
                "documents": [
                    {"type": d.get("type"), "label": d.get("label"), "url": d.get("url")}
                    for d in study.get("documents") or []
                    if d.get("url") and (d.get("has_protocol") or d.get("has_sap"))
                ][:4],
                "last_update": study.get("last_update_posted"),
                "url": study.get("url"),
            }
        )
    status_order = {
        "RECRUITING": 0,
        "NOT_YET_RECRUITING": 1,
        "ENROLLING_BY_INVITATION": 2,
        "ACTIVE_NOT_RECRUITING": 3,
        "COMPLETED": 4,
    }
    records.sort(
        key=lambda r: (
            status_order.get(r["status"], 5),
            # Newest updates first within a status (ISO dates sort lexically).
            tuple(-ord(c) for c in (r["last_update"] or "")),
        )
    )
    return records


def build_summary(
    publications: list[dict], grants: list[dict], trials: list[dict]
) -> dict:
    def search_info(name: str) -> dict:
        info = load(name).get("search_info") or {}
        keep = {
            k: info.get(k)
            for k in (
                "generated_on",
                "data_timestamp",
                "total_found",
                "retrieved",
                "complete",
                "query",
                "query_translation",
                "date_range",
                "criteria",
                "filters",
            )
            if info.get(k) is not None
        }
        return keep

    parent_grants = [g for g in grants if not g["subproject"]]
    return {
        "generated_on": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "counts": {
            "publications": len(publications),
            "active_grants": len(parent_grants),
            "active_grant_records": len(grants),
            "active_funding": sum(g["amount"] or 0 for g in parent_grants),
            "trials": len(trials),
            "trials_led": sum(1 for t in trials if t["fh_role"] == "lead"),
            "trials_recruiting": sum(
                1 for t in trials if t["status"] in ("RECRUITING", "NOT_YET_RECRUITING")
            ),
        },
        "sources": {
            "publications": search_info("publications.json"),
            "grants_active": search_info("grants_active.json"),
            "grants_history": search_info("grants_history.json"),
            "trials_sponsor": search_info("trials_sponsor.json"),
            "trials_sites": search_info("trials_sites.json"),
        },
    }


def write(name: str, payload: object) -> None:
    path = OUT_DIR / name
    with open(path, "w", encoding="utf-8") as fh:
        json.dump(payload, fh, ensure_ascii=False, separators=(",", ":"))
    size = path.stat().st_size / 1024
    print(f"  {name}: {size:,.0f} KB")


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    print("building publications...")
    publications = build_publications()
    print("building grants...")
    grants = build_grants()
    print("building grants history...")
    history = build_grants_history()
    print("building trials...")
    trials = build_trials()
    summary = build_summary(publications, grants, trials)

    print("writing:")
    write("publications.json", publications)
    write("grants.json", grants)
    write("grants_history.json", history)
    write("trials.json", trials)
    write("summary.json", summary)

    counts = summary["counts"]
    print(
        f"done: {counts['publications']} publications, "
        f"{counts['active_grants']} active grants "
        f"(${counts['active_funding']:,.0f}), "
        f"{counts['trials']} trials ({counts['trials_led']} led by Fred Hutch, "
        f"{counts['trials_recruiting']} recruiting/not-yet-recruiting)"
    )


if __name__ == "__main__":
    main()