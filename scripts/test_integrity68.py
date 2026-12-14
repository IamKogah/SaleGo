import datetime as dt
import json
from pathlib import Path
import tempfile
import unittest
import integrity68 as i

DAY=dt.date(2026,12,14)
def row(**kw):
 return dict(id='fixture',name='Comercio',bank='Bci',category='Gastronomía',discount='20%',card='Crédito',terms='Condiciones',url='https://example.invalid/oferta',start='2026-12-01',end='2026-12-31',checked='2026-12-14',days=[1,2],**{})|kw
def catalogs(*rows):
 return dict(zip(i.FILES,[list(rows),[],[]]))
class Integrity68Tests(unittest.TestCase):
 def test_valid_and_empty_supplements(self):
  r=i.inspect(catalogs(row()),DAY);self.assertEqual(r['errors'],{});self.assertEqual(r['total'],1)
 def test_base_required(self):
  self.assertTrue(i.inspect(catalogs(),DAY)['errors']);self.assertTrue(i.inspect({},DAY)['errors'])
 def test_fields_and_url(self):
  for bad in [None,row(name=' '),row(url='http://example.invalid'),row(url='https://user:secret@example.invalid'),row(url='https://example.invalid:99/'),row(url='https://example.invalid/a b'),row(url='https://example.invalid/\\x')]:
   self.assertTrue(i.inspect(catalogs(bad),DAY)['errors'])
 def test_calendar(self):
  for bad in [row(start='2026-12-32'),row(start='2026-12-31',end='2026-12-01'),row(checked='20261214'),row(dates=['2026-02-30']),row(excluded_dates='2026-12-14')]:
   self.assertTrue(i.inspect(catalogs(bad),DAY)['errors'])
 def test_days_channels(self):
  for bad in [row(days=[True]),row(days=[7]),row(days='lunes'),row(channels=['other']),row(channels=[{}])]:
   self.assertTrue(i.inspect(catalogs(bad),DAY)['errors'])
 def test_amounts_and_percent(self):
  for bad in [row(cap_clp=-1),row(minimum_clp=True),row(price59=1.5),row(discount='101%'),row(discount='-1%')]:
   self.assertTrue(i.inspect(catalogs(bad),DAY)['errors'])
  for good in [row(discount='10,5%'),row(discount='Hasta 20% en Tenpesos'),row(discount='$2.000 precio fijo',price59=2000),row(cap_clp=None)]:
   self.assertFalse(i.inspect(catalogs(good),DAY)['errors'])
 def test_duplicate_ids_cross_catalog(self):
  a=catalogs(row());a[i.FILES[2]]=[row()];self.assertEqual(i.inspect(a,DAY)['errors']['ID repetido entre catálogos'],1)
 def test_variants_are_warnings_not_deleted(self):
  a=catalogs(row(),row(id='variant',url='https://example.invalid/oferta/?utm_source=x'));r=i.inspect(a,DAY)
  self.assertEqual(r['errors'],{});self.assertEqual(r['warnings']['URL compartida por variantes'],1);self.assertEqual(r['warnings']['posibles duplicados comerciales'],1);self.assertEqual(r['total'],2)
 def test_expired_and_ambiguous_dates_warn_only(self):
  r=i.inspect(catalogs(row(end='2026-12-13',checked='2026-12-15',dates=['2026-12-14'])),DAY)
  self.assertFalse(r['errors']);self.assertEqual(len(r['warnings']),3)
 def test_strict_json(self):
  with tempfile.TemporaryDirectory() as d:
   p=Path(d)/'fixture.json'
   for data in ['{"id":"a","id":"b"}','[NaN]','[Infinity]']:
    p.write_text(data)
    with self.assertRaises(ValueError):i.read(p)
 def test_publication_gate_precedes_git_staging(self):
  s=(Path(__file__).resolve().parent/'publish67.sh').read_text()
  self.assertLess(s.index('python scripts/precision673.py merge'),s.index('python scripts/integrity68.py'))
  self.assertLess(s.index('python scripts/integrity68.py'),s.index('git add'))
  self.assertIn('set -euo pipefail',s)
if __name__=='__main__':unittest.main()
