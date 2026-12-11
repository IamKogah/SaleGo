import unittest,tempfile,urllib.error
from pathlib import Path
from actualizar import HTML,connect,sync,SOURCES,discover
import multibanco as m
DAY='2026-12-10'
TEN='https://www.tenpo.cl/beneficios/bar-ejemplo'
ITAU='https://itaubeneficios.cl/restaurantes/ejemplo/'
MACH='https://www.machbank.cl/beneficios/detalle/ejemplo'
def page(html):p=HTML();p.feed(html);return p
# Synthetic fixtures model visible fields of official portals; no live requests.
def ten(pct=20, dates='desde el 01 al 31 de diciembre de 2026', days='miércoles'):
 return page(f'<h1>{pct}% Dcto en Bar Ejemplo</h1><p>{pct}% de descuento los días {days} del mes pagando con Tarjetas Tenpo.</p><p>Válida {dates}. No acumulable.</p><h3>También te puede interesar</h3><p>90% otro comercio</p>')
class MultiTest(unittest.TestCase):
 def test_tenpo(self):
  r,e=m.extract('Tenpo',TEN,ten(),DAY);self.assertIsNone(e);self.assertEqual(r['days'],[3]);self.assertEqual(r['discount'],'20%');self.assertEqual(r['start'],'2026-12-01');self.assertEqual(r['name'],'Bar Ejemplo')
 def test_itau(self):
  p=page('<h2>Local Ejemplo</h2>40% de dcto. Válido desde 01-12-2026 hasta el 31-12-2026<h2>Beneficio</h2>40% de descuento todos los sábados con tarjeta de crédito Itaú<h2>Descripción</h2>Local<h2>Restricciones</h2>Excluye débito. Tope $20.000<h2>Galería</h2>')
  r,e=m.extract('Itaú',ITAU,p,DAY);self.assertIsNone(e);self.assertEqual(r['days'],[6]);self.assertEqual(r['category'],'Gastronomía')
 def test_mach(self):
  p=page('<h1>20% de descuento en Local Ejemplo con Tarjeta de Débito</h1><p>20% de descuento todos los martes, vigente desde el 01/02/26 al 31/12/26, pagando con tarjeta de Débito o Prepago MACHBANK.</p><h2>Descarga MACHBANK</h2>')
  r,e=m.extract('MACHBANK',MACH,p,DAY);self.assertIsNone(e);self.assertEqual(r['days'],[2]);self.assertEqual(r['start'],'2026-02-01')
 def test_reject(self):
  for p in [ten(0),ten(101),ten(dates='hasta el 31 de diciembre de 2026'),ten(days='sin información'),ten(dates='desde el 01 al 31 de noviembre de 2026'),ten(days='miércoles de noviembre')]:self.assertIsNone(m.extract('Tenpo',TEN,p,DAY)[0])
  self.assertIsNone(m.extract('Tenpo',TEN,ten(),'2027-01-01')[0]);self.assertIsNone(m.extract('Tenpo','https://example.com/beneficios/bar',ten(),DAY)[0])
 def test_ranges(self):self.assertEqual(m.days_from('martes a jueves'),[2,3,4]);self.assertIsNone(m.days_from('todos los días excepto lunes'))
 def test_discovery(self):
  out=discover('Tenpo',SOURCES['Tenpo'][0],[TEN+'?track=1','https://example.com/beneficios/bar','/beneficios','/beneficios/a/b']);self.assertIn(TEN,out);self.assertTrue(all(m.detail('Tenpo',u) for u in out));self.assertEqual(out.count(TEN),1)
 def test_stable_hash(self):self.assertEqual(m.extract('Tenpo',TEN,ten(),DAY)[0]['row_hash'],m.extract('Tenpo',TEN,ten(),'2026-12-11')[0]['row_hash'])
 def test_approval_revalidation_and_change(self):
  def fake(u,h):return page(f'<a href="{TEN}">Local</a>') if u==SOURCES['Tenpo'][0] else ten() if u==TEN else page('')
  with tempfile.TemporaryDirectory() as d:
   db=connect(Path(d)/'db');a,p,r=sync(db,[],DAY,fake,6);self.assertFalse(a);rows=[x for x in p if x.get('type')=='bank_detail'];self.assertEqual(len(rows),1);rec=rows[0]['record'];self.assertEqual(r['sources']['Tenpo']['detail_candidates'],1)
   a,p,r=sync(db,[rec],'2026-12-11',fake,0);self.assertEqual(len(a),1);self.assertEqual(r['sources']['Tenpo']['detail_approved'],1)
   def changed(u,h):return ten(30) if u==TEN else fake(u,h)
   a,p,r=sync(db,[rec],'2026-12-12',changed,0);self.assertFalse(a);self.assertEqual(r['sources']['Tenpo']['detail_candidates'],1)
 def test_blocked(self):
  requested=[]
  def fake(u,h):
   requested.append(u)
   if h==SOURCES['Tenpo'][1]:raise urllib.error.HTTPError(u,403,'Forbidden',{},None)
   return page('')
  with tempfile.TemporaryDirectory() as d:
   db=connect(Path(d)/'db');a,p,r=sync(db,[],DAY,fake,6);self.assertEqual([u for u in requested if 'www.tenpo.cl' in u],[SOURCES['Tenpo'][0]]);self.assertTrue(r['sources']['Tenpo']['errors'])
if __name__=='__main__':unittest.main()
