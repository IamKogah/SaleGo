import unittest
import json
from pathlib import Path
import subprocess
import sys
import tempfile
from datetime import date
from preflight_regional70 import audit

TODAY = date(2026, 12, 18)
BASE = {"id":"reg70-1234567890abcd","name":"Café A","bank":"Banco BICE","category":"Gastronomía",
        "discount":"20%","card":"Débito","terms":"Condiciones","url":"https://example.com/promo",
        "checked":"2026-12-18","start":"2026-12-18","end":"2026-12-31"}


class PreflightTests(unittest.TestCase):
    def test_collision_free(self):
        r = audit([], [BASE], TODAY)
        self.assertEqual(r["classifications"], {"no_exact_collision":1})

    def test_same_id_is_flagged_even_if_name_differs(self):
        r = audit([dict(BASE, name="Different")], [BASE], TODAY)
        self.assertIn("same_id", r["rows"][0]["review_matches"][0]["reasons"])

    def test_related_issuer_name_without_accents(self):
        t = dict(BASE, id="old", bank="Banco Security", name="Cafe A", url="https://example.org/promo")
        self.assertEqual(audit([t], [BASE], TODAY)["classifications"], {"needs_dedup_review":1})

    def test_same_merchant_different_banks_is_informational(self):
        t = dict(BASE, id="old", bank="Bci", url="https://example.org/promo")
        r = audit([t], [BASE], TODAY)
        self.assertEqual(r["classifications"], {"no_exact_collision":1})
        self.assertEqual(r["other_issuer_merchant_pairs"], 1)

    def test_pdf_page_variants_require_review(self):
        t = dict(BASE,id="old",url="https://example.com/promo#page=2")
        r = audit([t],[dict(BASE,url="https://example.com/promo#page=1")], TODAY)
        self.assertIn("shared_source_document",r["rows"][0]["review_matches"][0]["reasons"])

    def test_expired_stale_and_duplicate(self):
        r = dict(BASE,checked="2026-12-10",start="2026-12-10",end="2026-12-17")
        report = audit([], [r,r], TODAY)
        self.assertEqual(report["classifications"], {"blocked":2})
        self.assertIn("expired",report["rows"][0]["issues"])
        self.assertIn("verification_outside_7_days",report["rows"][0]["issues"])
        self.assertIn("duplicate_regional_id",report["rows"][0]["issues"])

    def test_only_reviewed_manual_cashback(self):
        bad = dict(BASE,reward_kind="cashback")
        self.assertEqual(audit([], [bad], TODAY)["classifications"], {"blocked":1})
        good = dict(bad,manual696=True,reviewed_cashback=True)
        self.assertEqual(audit([], [good], TODAY)["classifications"], {"no_exact_collision":1})

    def test_target_duplicate_ids(self):
        t = dict(BASE,id="old")
        self.assertEqual(audit([t,t],[BASE],TODAY)["target_duplicate_ids"],["old"])

    def test_cli_requires_clean_matching_build_and_commit(self):
        script = Path(__file__).with_name("preflight_regional70.py").resolve()
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "target"
            root.mkdir()
            (root / "site").mkdir()
            (root / "site/version.json").write_text(json.dumps({"build":"demo"}))
            (root / "site/ofertas.json").write_text("[]")
            batch = Path(tmp) / "regional.json"
            batch.write_text(json.dumps([BASE]))
            def git(*args):
                return subprocess.check_output(["git","-C",str(root),*args],text=True,stderr=subprocess.DEVNULL).strip()
            git("init","-q")
            git("add","site")
            git("-c","user.name=test","-c","user.email=test@example.invalid","commit","-qm","fixture")
            cmd = [sys.executable,str(script),"--target-root",str(root),"--catalog","site/ofertas.json",
                   "--regional-file",str(batch),"--expected-build","demo","--expected-commit",git("rev-parse","HEAD"),
                   "--expected-regional-count","1","--date",TODAY.isoformat()]
            result = subprocess.run(cmd,capture_output=True,text=True)
            self.assertEqual(result.returncode,0,result.stderr)
            self.assertTrue(json.loads(result.stdout)["mechanical_preflight_pass"])
            (root / "site/version.json").write_text(json.dumps({"build":"changed"}))
            result = subprocess.run(cmd,capture_output=True,text=True)
            self.assertEqual(result.returncode,2,result.stderr)
            self.assertFalse(json.loads(result.stdout)["mechanical_preflight_pass"])


if __name__ == "__main__":
    unittest.main()
