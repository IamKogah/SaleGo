import unittest,tempfile,json,io,contextlib
from pathlib import Path
from quality import inspect,revalidation
import run
class TestQuality(unittest.TestCase):
 def row(self,txt):return {'bank':'Itaú','excerpt':txt,'record':None}
 def test_description(self):
  x=inspect(self.row('40% de dcto. Beneficio 40% de descuento todos los jueves Descripción 80% de descuento en otro comercio Restricciones no acumulable'))
  self.assertEqual(x['percentages'],[40]);self.assertEqual(x['kind'],'porcentaje')
 def test_fixed(self):self.assertEqual(inspect(self.row('Beneficio Obtén $10.000.- de descuento Descripción lunes'))['fixed_clp'],[10000])
 def test_no_days(self):self.assertEqual(inspect(self.row('Beneficio Obtén 20% de descuento Descripción Lunes a viernes'))['day_evidence'],'no_explicito')
 def test_points(self):self.assertEqual(inspect(self.row('Acumulación Extra Legend 15% de dcto. Beneficio Acumula Itaú puntos'))['kind'],'puntos_o_canje')
 def test_multiple(self):self.assertEqual(inspect(self.row('40% de dcto. Beneficio Obtén 20% de descuento'))['kind'],'porcentajes_multiples')
 def test_daily(self):self.assertEqual(inspect(self.row('Beneficio Obtén 20% de descuento todos los días'))['day_evidence'],'diario_explicito')
 def test_revalidate(self):
  o={'end':'2026-12-31'};r={'hash':'a','excerpt':'x'}
  self.assertEqual(revalidation(o,r,r,'2026-12-11'),'texto_sin_cambios_desde_cierre')
  self.assertEqual(revalidation(o,r,{**r,'hash':'b'},'2026-12-11'),'texto_cambiado')
  self.assertEqual(revalidation(o,r,None,'2026-12-11'),'sin_verificar')
  self.assertEqual(revalidation(o,r,r,'2027-01-01'),'vencida')
 def test_offline_protection_and_resume(self):
  with tempfile.TemporaryDirectory() as d:
   root=Path(d);(root/'data').mkdir();(root/'site').mkdir();(root/'data/radar.sqlite3').write_bytes(b'fixture');(root/'site/ofertas.json').write_text('[]');before=run.protected(root)
   with contextlib.redirect_stdout(io.StringIO()):r=run.run(root=root,day='2026-12-11',offline=True)
   self.assertEqual(r['rows'],168);self.assertEqual(r['published'],0);self.assertEqual(r['revalidation'],{'texto_cambiado':1,'texto_sin_cambios_desde_cierre':30,'sin_verificar':13});self.assertEqual(before,run.protected(root));self.assertFalse(r['restored_state'])
   import shutil;shutil.rmtree(root/'audit59final')
   with contextlib.redirect_stdout(io.StringIO()):r=run.run(root=root,day='2026-12-11',offline=True)
   self.assertTrue(r['restored_state']);self.assertEqual(before,run.protected(root))
 def test_access_restriction(self):
  class Fake:
   def __init__(self):self.stopped=set();self.calls=[]
   def __call__(self,u,h):
    self.calls.append(h);self.stopped.add(h);raise PermissionError('fixture bloqueado')
  with tempfile.TemporaryDirectory() as d:
   f=Fake()
   with contextlib.redirect_stdout(io.StringIO()):r=run.run(root=Path(d),fetch=f,day='2026-12-11')
   self.assertEqual(len(f.calls),5) # One call per host
   self.assertEqual(r['published'],0);self.assertTrue(r['production_untouched'])
   self.assertTrue(all(v['attempted']==0 for v in r['banks'].values()))
 def test_history_retained_and_expiry(self):
  import shutil
  with tempfile.TemporaryDirectory() as d:
   root=Path(d)
   with contextlib.redirect_stdout(io.StringIO()):run.run(root=root,day='2026-12-11',offline=True)
   a=json.loads((root/'audit59final/historial.json').read_text());self.assertEqual(len(a),31);self.assertEqual(sum(map(len,a.values())),42)
   shutil.rmtree(root/'audit59final')
   with contextlib.redirect_stdout(io.StringIO()):run.run(root=root,day='2027-03-01',offline=True)
   self.assertEqual(a,json.loads((root/'audit59final/historial.json').read_text()));r=json.loads((root/'audit59final/renovacion_PROPUESTAS.json').read_text());self.assertGreaterEqual(len(r['expired']),13)
 def test_invalid_page(self):
  for t in ['Página no disponible','Page not found','${offer.name}','{{ title }}','']:
   self.assertTrue(run.invalid_page({'excerpt':t}))
  self.assertFalse(run.invalid_page({'excerpt':'Descuento de 20% con tarjeta'}))
 def test_supplement(self):
  a=run.load(run.HERE/'tenpo_referencia.json');self.assertEqual(len(a),13);self.assertEqual(len({o['id'] for o in a}),13);self.assertEqual(len({o['url'] for o in a}),12)
  self.assertEqual({o['price59'] for o in a if o['kind59']=='fixed_price'},{2000,3000,4500});self.assertEqual(sum(o['kind59']=='cashback' for o in a),2)
  self.assertEqual({o['variant59'] for o in a if o['coupon59']=='Tenpo2026'} if all('coupon59' in o for o in a) else {o['variant59'] for o in a if o.get('coupon59')=='Tenpo2026'},{'nuevo','antiguo'})
 def test_failed_recheck_recorded(self):
  class Fake:
   def __init__(self):self.stopped=set()
   def __call__(self,u,h):self.stopped.add(h);raise PermissionError('fixture bloqueado')
  with tempfile.TemporaryDirectory() as d:
   root=Path(d)
   with contextlib.redirect_stdout(io.StringIO()):run.run(root=root,day='2026-12-11',fetch=Fake())
   a=json.loads((root/'audit59final/historial.json').read_text());self.assertGreater(sum(map(len,a.values())),42)
   self.assertTrue(any(x[-1]['status']=='sin_verificar' for x in a.values()))

 def test_tenpo_kinds(self):
  for txt,k in [('Completo a sólo $2.000 pagando con Tenpo','precio_fijo'),('Hasta 20% de devolución en Tenpesos','cashback'),('3 cuotas sin interés','financiamiento')]:
   self.assertEqual(inspect({'bank':'Tenpo','excerpt':txt})['kind'],k)
  self.assertIn('meses contradictorios: revisar',inspect({'bank':'Tenpo','excerpt':'todos los lunes de noviembre. válido hasta diciembre'})['flags'])
