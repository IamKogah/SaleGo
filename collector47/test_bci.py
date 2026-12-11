import unittest,tempfile
from pathlib import Path
from actualizar import HTML,bci_rows,sync,connect,SOURCES

class BciTest(unittest.TestCase):
 def page(self, discount='40%', validity='Hasta el 31 de diciembre'):
  p=HTML();p.feed(f'''<p>Vigentes hasta el 31 de diciembre de 2026</p><table><thead><tr><th>Restaurante</th><th>Descuento</th><th>Días</th><th>Condiciones</th><th>Vigencia</th></tr></thead><tbody><tr><td><a href="/beneficios/beneficios-bci/detalle/prueba">Local de prueba: Conoce el beneficio</a> Santiago</td><td>{discount} dcto.</td><td>Jueves</td><td>Crédito Tope $40.000</td><td>{validity}</td></tr></tbody></table>''');return p
 def test_extract(self):
  r=bci_rows(self.page(),'2026-12-10')[0];self.assertEqual(r['days'],[4]);self.assertEqual(r['name'],'Local de prueba');self.assertIn('Santiago',r['terms']);self.assertEqual(r['end'],'2026-12-31');self.assertEqual(r['discount'],'40%')
 def test_expiration_and_invalid(self):
  self.assertEqual(bci_rows(self.page(),'2027-01-01'),[]);self.assertEqual(bci_rows(self.page('x4 cashback'),'2026-12-10'),[]);self.assertEqual(bci_rows(self.page(validity='Sin fecha'),'2026-12-10'),[])
 def test_review(self):
  def fetch(u,h):return self.page() if u==SOURCES['Bci'][0] else HTML()
  with tempfile.TemporaryDirectory() as d:
   db=connect(Path(d)/'db');a,p,r=sync(db,[],'2026-12-10',fetch,0);self.assertFalse(a);self.assertEqual(r['sources']['Bci']['table_candidates'],1);record=p[0]['record'];a,p,r=sync(db,[record],'2026-12-11',fetch,0);self.assertEqual(len(a),1);self.assertEqual(a[0]['checked'],'2026-12-11');self.assertEqual(r['sources']['Bci']['table_approved'],1)
   def changed(u,h):return self.page('30%') if u==SOURCES['Bci'][0] else HTML()
   a,p,r=sync(db,[record],'2026-12-12',changed,0);self.assertFalse(a);self.assertEqual(r['sources']['Bci']['table_candidates'],1)
