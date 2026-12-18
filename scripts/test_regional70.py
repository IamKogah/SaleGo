import datetime as dt
import unittest
from activation696 import REGIONAL, distinct, validate_regional
from precision673 import ROOT, catalog_source, read

class Regional70(unittest.TestCase):
    def test_pinned_records_and_source_validation(self):
        rows=[o for o in read(ROOT/'site/ofertas.json') if o['id'].startswith('reg70-')]
        self.assertEqual(len(rows),148)
        self.assertEqual(set(REGIONAL),{o['id'] for o in rows})
        day=dt.date(2026,12,18)
        for row in rows:
            validate_regional(row,day)
            self.assertTrue(catalog_source(row['bank'],row['url']))
            self.assertFalse(catalog_source(row['bank'],'https://example.invalid/'))
            for invalid in [dict(row,terms='sin restricciones'),dict(row,checked='2026-12-19')]:
                with self.assertRaises(ValueError):validate_regional(invalid,day)
            with self.assertRaises(ValueError):validate_regional(row,day+dt.timedelta(days=8))
        for a in rows:
            for b in rows:
                if a['id']!=b['id'] and a['bank']==b['bank'] and a['url']==b['url']:
                    self.assertTrue(distinct(a,b))
