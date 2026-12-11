import unittest,json,tempfile,contextlib,io
from pathlib import Path
import precision,audit47
class TestPrecision(unittest.TestCase):
 def test_six(self):
  rows=precision.references();self.assertEqual(len(rows),6)
  expected=[precision.reviewed_record(r) for r in rows]
  self.assertEqual(len({r['id'] for r in expected}),6)
  for r in expected:
   self.assertEqual(r['cap_period'],'monthly');self.assertEqual(r['cap_clp'],100000);self.assertEqual(r['excluded_dates'],['2026-12-31']);self.assertEqual(r['card'],'Crédito Legend Itaú')
  supplement=Path(__file__).resolve().parent.parent/'site'/'itau_precision.json'
  if supplement.exists():self.assertEqual(expected,json.loads(supplement.read_text()))
 def test_cap(self):
  p=precision.precision('Máximo descuento mensual con tarjeta Legend $100.000 por cliente titular. No aplica el 31 de diciembre de 2026.')
  self.assertEqual(p['caps'][0]['scope'],'monthly');self.assertEqual(p['caps'][0]['clp'],100000);self.assertTrue(p['caps'][0]['holder']);self.assertEqual(p['excluded_dates'],['2026-12-31'])
 def test_purchase(self):self.assertEqual(precision.precision('Tope de descuento $5.000 por compra.')['caps'][0]['scope'],'purchase')
 def test_unknown(self):self.assertTrue(precision.precision('No aplica los días feriados.')['unresolved_date_exclusions'])
 def test_error(self):self.assertTrue(precision.precision('Página no encontrada')['soft_error'])
 def test_reject(self):
  r=dict(precision.references()[0]);r['excerpt']=r['excerpt'].replace('$100.000','$50.000')
  with self.assertRaises(ValueError):precision.reviewed_record(r)
 def test_queue_and_protection(self):
  class Fake:
   stopped=set()
   def __call__(self,u,h):raise OSError('fixture sin acceso')
  with tempfile.TemporaryDirectory() as d:
   root=Path(d);(root/'site').mkdir();(root/'data').mkdir();(root/'site/ofertas.json').write_text('[]');(root/'data/radar.sqlite3').write_bytes(b'fixture');before=audit47.hashes(root)
   previous=Path(__file__).with_name('progreso.json');old=json.loads(previous.read_text());out=root/'audit47'
   with contextlib.redirect_stdout(io.StringIO()):r=audit47.run(root,out,previous,'2026-12-11',6,Fake())
   self.assertEqual(audit47.hashes(root),before);self.assertTrue(r['production_untouched']);self.assertEqual(r['published'],0);self.assertEqual(r['attempts'],12)
   new=json.loads((out/'progreso.json').read_text());self.assertEqual(set(old['queue']['Itaú']),set(new['queue']['Itaú']));self.assertEqual(sum(new['queue']['Itaú'].values())-sum(old['queue']['Itaú'].values()),12);self.assertTrue((out/'panel.html').exists())
