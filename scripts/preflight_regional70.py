"""Read-only reconciliation for SaleGo regional batch; never writes a catalog.

Run with the exact catalog files loaded by the recovered target version. A
build label is checked separately from the commit; neither proves deployment
identity unless the original source and deployed release are matched.
"""
import argparse
from collections import Counter
from datetime import date, datetime
import json
from pathlib import Path
import re
import subprocess
import unicodedata
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo

PREFIX = re.compile(r"reg70-[a-f0-9]{14}\Z")
REQUIRED = ("id", "name", "bank", "category", "discount", "card", "terms", "url", "checked", "start", "end")


def normalize(value):
    return "".join(c for c in unicodedata.normalize("NFKD", str(value or "")).casefold()
                   if c.isalnum() and not unicodedata.combining(c))


def issuer(value):
    name = normalize(value).removeprefix("banco")
    # Related issuers are flagged for review, not treated as identical cards.
    return "bice-security" if name in {"bice", "security"} else name


def source_key(value):
    try:
        url = urlsplit(value)
        if url.scheme != "https" or not url.hostname or url.username or url.password:
            return None
        return (url.hostname.removeprefix("www.").casefold(), url.path.rstrip("/") or "/")
    except (AttributeError, TypeError, ValueError):
        return None


def load_rows(path):
    rows = json.loads(Path(path).read_text(encoding="utf-8"))
    if not isinstance(rows, list) or any(not isinstance(r, dict) for r in rows):
        raise ValueError(f"{path}: expected a JSON array of objects")
    return rows


def validate(row, today):
    problems = [f"missing:{key}" for key in REQUIRED
                if not isinstance(row.get(key), str) or not row[key].strip()]
    if source_key(row.get("url")) is None:
        problems.append("invalid_https_source")
    try:
        checked, start, end = (date.fromisoformat(row[key]) for key in ("checked", "start", "end"))
        if start > end:
            problems.append("inverted_window")
        if end < today:
            problems.append("expired")
        if start > today:
            problems.append("not_started")
        if not 0 <= (today - checked).days <= 7:
            problems.append("verification_outside_7_days")
    except (KeyError, TypeError, ValueError):
        problems.append("invalid_date")
    if row.get("conflict") or row.get("status") in ("pending", "contradictory"):
        problems.append("unresolved_source")
    if row.get("reward_kind") not in (None, "direct") and not (
        row.get("reward_kind") == "cashback" and row.get("manual696") is True
        and row.get("reviewed_cashback") is True
    ):
        problems.append("reward_requires_review")
    return problems


def concise(row):
    return {k: row.get(k) for k in ("id", "name", "bank", "discount", "url")}


def audit(target, regional, today):
    if any(not isinstance(r.get("id"), str) or not r["id"] for r in target):
        raise ValueError("target catalog contains missing/non-string IDs")
    target_ids = Counter(r["id"] for r in target)
    regional_ids = Counter(r.get("id") for r in regional)
    if any(not isinstance(i, str) or not PREFIX.fullmatch(i) for i in regional_ids):
        raise ValueError("regional batch contains non-reg70 IDs")
    rows = []
    for r in regional:
        problems = validate(r, today)
        if regional_ids[r["id"]] != 1:
            problems.append("duplicate_regional_id")
        matches, shared_merchant = [], []
        for t in target:
            kinds = []
            if t["id"] == r["id"]:
                kinds.append("same_id")
            if source_key(r.get("url")) is not None and source_key(t.get("url")) == source_key(r["url"]):
                kinds.append("shared_source_document")
            name_match = bool(normalize(r.get("name"))) and normalize(r.get("name")) == normalize(t.get("name"))
            if name_match and issuer(r.get("bank")) == issuer(t.get("bank")):
                kinds.append("same_or_related_issuer_merchant")
            if kinds:
                matches.append({"reasons": kinds, "target": concise(t)})
            elif name_match:
                shared_merchant.append(concise(t))
        rows.append({"regional": concise(r), "issues": problems, "review_matches": matches,
                     "other_issuer_merchant": shared_merchant,
                     "classification": "blocked" if problems else "needs_dedup_review" if matches else "no_exact_collision"})
    return {
        "as_of": today.isoformat(),
        "target_rows": len(target),
        "target_unique_ids": len(target_ids),
        "target_duplicate_ids": sorted(i for i, n in target_ids.items() if n > 1),
        "regional_rows": len(regional),
        "regional_unique_ids": len(regional_ids),
        "regional_expire_dec_31_2026": sum(r.get("end") == "2026-12-31" for r in regional),
        "classifications": dict(Counter(r["classification"] for r in rows)),
        "other_issuer_merchant_pairs": sum(len(r["other_issuer_merchant"]) for r in rows),
        "rows": rows,
        "limitations": [
            "Only supplied JSON files were compared; verify they match the actual loader.",
            "No official sources were reopened. A collision-free row is not approved for publication.",
            "Exact normalized names and source-document paths can miss commercial aliases or near duplicates.",
            "Shared documents can intentionally contain distinct variants; review conditions individually.",
        ],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--target-root", required=True, type=Path)
    parser.add_argument("--catalog", required=True, action="append", help="Relative path to each loaded target JSON")
    parser.add_argument("--regional-file", required=True, type=Path, help="Regional-only JSON or combined PR #65 catalog")
    parser.add_argument("--expected-build", required=True)
    parser.add_argument("--expected-commit", help="Exact SHA from recovered source")
    parser.add_argument("--expected-regional-count", type=int, default=148)
    parser.add_argument("--date", type=date.fromisoformat, default=datetime.now(ZoneInfo("America/Santiago")).date())
    args = parser.parse_args()
    root = args.target_root.resolve()
    paths = [root / p for p in args.catalog]
    if any(not p.resolve().is_relative_to(root) for p in paths):
        parser.error("catalog paths must be inside target-root")
    target = [r for p in paths for r in load_rows(p)]
    regional = [r for r in load_rows(args.regional_file) if str(r.get("id", "")).startswith("reg70-")]
    if not regional:
        parser.error("no reg70 records found")
    build_path = root / "site/version.json"
    build = json.loads(build_path.read_text(encoding="utf-8")).get("build") if build_path.is_file() else None
    def git(*command):
        result = subprocess.run(["git", "-C", str(root), *command], text=True,
                                capture_output=True, check=False)
        return result.stdout.strip() if result.returncode == 0 else None

    commit = git("rev-parse", "HEAD")
    top = git("rev-parse", "--show-toplevel")
    tracked_clean = (top == str(root) and git("status", "--porcelain", "--untracked-files=no") == ""
                     and all(git("ls-files", "--error-unmatch", p) is not None
                             for p in [*args.catalog, "site/version.json"]))
    report = audit(target, regional, args.date)
    report.update({"expected_build": args.expected_build, "observed_build": build,
                   "expected_commit": args.expected_commit, "observed_commit": commit,
                   "catalog_files": args.catalog, "base_build_matches": build == args.expected_build,
                   "target_tracked_clean": tracked_clean,
                   "expected_regional_count": args.expected_regional_count,
                   "base_commit_matches": bool(args.expected_commit and commit == args.expected_commit)})
    # Audit only: fail closed if provenance, validity, or collision checks are incomplete.
    report["mechanical_preflight_pass"] = (
        report["base_build_matches"] and report["base_commit_matches"] and tracked_clean
        and len(regional) == args.expected_regional_count
        and not report["target_duplicate_ids"]
        and report["classifications"].get("no_exact_collision") == len(regional)
    )
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if report["mechanical_preflight_pass"] else 2


if __name__ == "__main__":
    raise SystemExit(main())
