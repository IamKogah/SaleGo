import datetime as dt
import unittest
from cross693 import ROOT, META, audit, read, check_campaign

DAY = dt.date(2026, 12, 15)


class CrossTests(unittest.TestCase):
    def setUp(self):
        self.row = read(ROOT / "data/chile69_reviewed.json")[0]
        self.sources = read(ROOT / "data/comercios693.json")

    def test_historical_source(self):
        result = audit([self.row], [], self.sources, DAY)[0]
        self.assertIn("contradicción: end", result["issues"])
        self.assertIn("sin contraste: terms", result["issues"])
        self.assertNotIn("contradicción: discount", result["issues"])

    def test_duplicate_expired_missing(self):
        rows = [self.row, dict(self.row, id="other")]
        for result in audit(rows, [], {}, dt.date(2027, 1, 1)):
            self.assertTrue({"vencida", "posible duplicado", "sin evidencia comercial"}
                            <= set(result["issues"]))
        with self.assertRaises(ValueError):
            audit([self.row]*2, [], {}, DAY)

    def test_domain(self):
        for host in ("dunkin.cl.invalid", "user@dunkin.cl", "www.bci.cl"):
            self.sources[self.row["id"]]["url"] = "https://" + host + "/promo"
            with self.assertRaises(ValueError):
                audit([self.row], [], self.sources, DAY)

    def test_isolated_campaign(self):
        row = dict(self.row, required_plan="oceano", campaign_id="test",
                   code_required=True, cap_period="code", cap_clp=1,
                   stackable=False, channels=["presencial"])
        source = self.sources[row["id"]]
        source.update(checked=row["checked"], conditions={k: row[k] for k in row.keys()-META})
        def check(day=DAY):
            check_campaign(row, audit([], [row], self.sources, day)[0]["issues"])
        check()
        with self.assertRaises(ValueError):
            audit([row], [], self.sources, DAY)
        for day in (dt.date(2026, 12, 13), dt.date(2026, 12, 22)):
            with self.assertRaises(ValueError):
                check(day)
        source["conditions"]["cap_clp"] = True
        with self.assertRaises(ValueError):
            check()
