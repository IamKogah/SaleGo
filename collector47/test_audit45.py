import unittest,tempfile,json,hashlib
from pathlib import Path
from test_multibanco import page,DAY
import actualizar as a, multibanco as m, evidence, audit
class AuditTests(unittest.TestCase):
 def test_evidence(self):
  r=evidence.extract('Tope de descuento: $20.000 por cliente. Compra mínima $10.000. No acumulable.')
  self.assertEqual(r['caps'][0]['clp'],20000);self.assertEqual(r['minimum_clp'],[10000]);self.assertIn('accumulated',r['flags'])
 def test_conflict(self):
  r=evidence.extract('Tope $20.000. Tope $30.000. Sin tope.');self.assertEqual(len(r['caps']),2);self.assertTrue(r['explicit_no_cap'])
 def test_detail_banks(self):
  for bank,u in [('BancoEstado',m.links('BancoEstado',m.SOURCES['BancoEstado'][0],[])[0]),('Santander','https://banco.santander.cl/beneficios/promociones/local'),('Scotiabank','https://www.scotiabankchile.cl/wealth-management/beneficios/local')]:
   r,e=m.extract(bank,u,page(f'<h1>Local Ejemplo</h1><p>20% descuento todos los días desde el 01 al 31 de diciembre de 2026 con tarjeta de crédito {bank}. Tope $20.000.</p>'),DAY);self.assertIsNone(e);self.assertEqual(r['discount'],'20%')
 def test_explicit_weekdays(self):
  self.assertEqual(m.explicit_dates("sábados 5 y 12 de diciembre de 2026"),["2026-12-05","2026-12-12"]);self.assertIsNone(m.explicit_dates("sábados 5 y 13 de diciembre de 2026"))
 def test_audit_protection(self):
  with tempfile.TemporaryDirectory() as d:
   root=Path(d);(root/'data').mkdir();(root/'site').mkdir();a.write(root/'data/aprobadas.json',[]);a.write(root/'site/ofertas.json',[{'id':'existing','end':'2026-12-31'}]);db=a.connect(root/'data/radar.sqlite3');db.close()
   files=list((root/'data').iterdir())+list((root/'site').iterdir());before={p:hashlib.sha256(p.read_bytes()).hexdigest() for p in files}
   r=audit.run(root,root/'audit45',DAY,fetcher=lambda *_:page(''),limit=0);self.assertEqual(r['missing_previous_ids'],['existing']);self.assertEqual(r['published'],0)
   self.assertEqual(before,{p:hashlib.sha256(p.read_bytes()).hexdigest() for p in files})
if __name__=='__main__':unittest.main()
