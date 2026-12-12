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
   self.assertEqual(r['rows'],134);self.assertEqual(r['published'],0);self.assertEqual(r['revalidation'],{'sin_verificar':31});self.assertEqual(before,run.protected(root));self.assertFalse(r['restored_state'])
   import shutil;shutil.rmtree(root/'audit59')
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
