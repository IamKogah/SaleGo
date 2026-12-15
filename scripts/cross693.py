"""Contraste de transcripciones oficiales. Nunca aprueba ni renueva fichas."""
import datetime as dt
import json
import sys
from collections import Counter, defaultdict
from urllib.parse import urlsplit

from integrity68 import FILES, read
from temu695 import variants
from activation696 import distinct
from precision673 import (ROOT, day_now, fingerprint, key, catalog_source, validate,
                          validate_restricted_campaign, restricted_campaign_variant,
                          disjoint_channel_variant)

# Dominios independientes revisados por comercio, nunca derivados de la evidencia.
DOMAINS = {"Dunkin’": "dunkin.cl", "Bioparque Buin Zoo": "www.buinzoo.cl"}
META = {"id", "name", "bank", "category", "url", "review_source", "review_note",
        "checked", "reviewed69", "reviewed672"}


def compare(row, evidence, today):
    flags = []
    if dt.date.fromisoformat(row["end"]) < today:
        flags.append("vencida")
    if not 0 <= (today - dt.date.fromisoformat(row["checked"])).days <= 7:
        flags.append("revisión bancaria fuera de plazo")
    if not catalog_source(row["bank"], row["url"]):
        flags.append("dominio bancario sin validar")
    if evidence is None:
        return flags + ["sin evidencia comercial"]
    url = urlsplit(evidence["url"])
    if (url.scheme != "https" or url.netloc != DOMAINS.get(row["name"])
            or url.query or url.fragment or url.path in ("", "/")):
        raise ValueError("fuente comercial no autorizada")
    if not 0 <= (today - dt.date.fromisoformat(evidence["checked"])).days <= 7:
        flags.append("revisión comercial fuera de plazo")
    facts = evidence["conditions"]
    if not isinstance(facts, dict) or not facts or not evidence["note"].strip():
        raise ValueError("evidencia incompleta")
    expected = row.keys() - META
    for field in sorted(expected | facts.keys()):
        if field not in facts or field not in expected:
            flags.append("sin contraste: " + field)
        elif json.dumps(facts[field], sort_keys=True) != json.dumps(row[field], sort_keys=True):
            flags.append("contradicción: " + field)
    return flags


def audit(rows, campaigns, sources, today):
    seen = defaultdict(list)
    ids = set()
    results = []
    for row in rows + campaigns:
        if row["id"] in ids:
            raise ValueError("ID duplicado")
        ids.add(row["id"])
        if len(results) < len(rows) and {"required_plan", "banking_plan", "plan_required"} & row.keys():
            raise ValueError("plan en catálogo general")
        issues = compare(row, sources.get(row["id"]), today)
        if len(results) >= len(rows) and sources.get(row["id"], {}).get("checked") != row["checked"]:
            issues.append("fechas de revisión distintas")
        results.append(dict(id=row["id"], bank=row["bank"], issues=issues,
                            bank_record=row, merchant_record=sources.get(row["id"])))
        for identity in (key(row), fingerprint(row)):
            for previous, result in seen[identity]:
                if (row.get("days") and previous.get("days") and row.get("channels")
                        and previous.get("channels") and disjoint_channel_variant(row, previous)):
                    continue
                if distinct(row, previous) or variants(row, previous) or restricted_campaign_variant(row, previous):
                    continue
                for item in (result, results[-1]):
                    if "posible duplicado" not in item["issues"]:
                        item["issues"].append("posible duplicado")
            seen[identity].append((row, results[-1]))
    return results


def check_campaign(row, issues):
    validate_restricted_campaign(row)
    if not row["url"].startswith("https://sitiospublicos.bancochile.cl/personas/beneficios/"):
        raise ValueError("ruta de campaña inválida")
    if not row["id"].startswith("chile69-") or issues:
        raise ValueError("campaña sin contraste completo")
    # Reutilizar la validación general sin admitir planes en el catálogo común.
    validate({k: v for k, v in row.items() if k != "required_plan"})


def main():
    today = day_now()
    rows = [r for filename in FILES for r in read(ROOT / "site" / filename)]
    campaigns = read(ROOT / "site/campanas693.json")
    sources = read(ROOT / "data/comercios693.json")
    results = audit(rows, campaigns, sources, today)
    for row, result in zip(campaigns, results[len(rows):], strict=True):
        check_campaign(row, result["issues"])
    for result in results:
        for issue in result["issues"]:
            if issue.startswith(("contradicción", "posible duplicado", "vencida")):
                print(result["id"], issue, file=sys.stderr)
    print(json.dumps(dict(date=str(today), counts=Counter(r["bank"] for r in results),
                          matched=sum(not r["issues"] for r in results), results=results),
                     ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
