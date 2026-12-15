import unittest,tempfile,json, pathlib, urllib.error
import deep, smart
class DeepTests(unittest.TestCase):
 def page(self,html):
  p=deep.ScopedHTML();p.feed(html);return p
 def test_scope(self):
  p=self.page('<nav>99% tope $999</nav><main><h1>Local</h1><p>40% descuento. Tope de descuento $20.000. Tarjetas de crédito Itaú. Desde el 1 al 31 de diciembre de 2026. Todos los jueves.</p></main><footer>90%</footer>')
  x=deep.extract('Itaú','https://itaubeneficios.cl/jueves-gourmet/local/',p,'2026-12-11');self.assertEqual(x['evidence']['percentages'],[40]);self.assertEqual(x['evidence']['caps'][0]['clp'],20000)
 def test_template(self):
  x=deep.extract('Banco de Chile','https://sitiospublicos.bancochile.cl/personas/beneficios/detalle/dbs',self.page('<h1>DBS</h1>${valoresPlan}'), '2026-12-11');self.assertIsNone(x['record']);self.assertIn('Plantilla',x['reason'])
 def test_conflicting(self):
  x=deep.extract('Tenpo','https://www.tenpo.cl/beneficios/test',self.page('<h1>Local</h1>Tope $10.000 y sin tope'), '2026-12-11');self.assertTrue(x['evidence']['conflicting_caps'])
 def test_no_browser_block(self):
  class C:
   SOURCES=deep.core.SOURCES
   def fetch(self,u,h):raise urllib.error.HTTPError(u,403,'Forbidden',{},None)
  f=deep.DeepFetcher(C(),auth='',renderer=lambda *a:self.fail('browser'))
  with self.assertRaises(urllib.error.HTTPError):f('https://www.tenpo.cl/beneficios','www.tenpo.cl')
  self.assertIn('www.tenpo.cl',f.stopped)
 def test_isolation_and_queue(self):
  with tempfile.TemporaryDirectory() as d:
   root=pathlib.Path(d);(root/'site').mkdir();(root/'data').mkdir();p=root/'site/ofertas.json';p.write_text('[1]');db=root/'data/radar.sqlite3';db.write_bytes(b'protected')
   def f(u,h):return self.page('<h1>Local</h1>40% descuento')
   a=deep.run(root,root/'audit', '2026-12-11',1,fetcher=f);self.assertEqual(a['published'],0);self.assertEqual(p.read_text(),'[1]');self.assertEqual(db.read_bytes(),b'protected');self.assertTrue((root/'audit/panel.html').exists());s=json.loads((root/'audit/progreso.json').read_text());deep.run(root,root/'audit2','2026-12-11',1,root/'audit/progreso.json',f);t=json.loads((root/'audit2/progreso.json').read_text());self.assertGreater(sum(t['queue']['Itaú'].values()),sum(s['queue']['Itaú'].values()))
 def test_panel_escape(self):
  from panel import build
  with tempfile.TemporaryDirectory() as d:
   p=pathlib.Path(d)/'panel.html';build([{'excerpt':'</script><script>alert(1)</script>'}],{'sources':{}},p);self.assertNotIn('</script><script>alert(1)',p.read_text())

 def test_date_roles_html_integration(self):
  p=self.page('<nav>Compras hasta 2028-01-01</nav><main><h1>Local</h1><p>Compras hasta <strong>31 de diciembre de 2026</strong></p><p>Cashback desde 11 de enero de 2027</p><p>Otros beneficios</p><p>Canje 2028-02-01</p></main><footer>Viajes hasta 2029-01-01</footer>')
  x=deep.extract('Itaú','https://itaubeneficios.cl/jueves-gourmet/local/',p,'2026-12-15')
  self.assertEqual(x['status'],'review_required')
  hints=x['evidence']['date_role_hints']
  self.assertEqual([(h['literal'],h['role_hint']) for h in hints],[('31 de diciembre de 2026','purchase'),('11 de enero de 2027','cashback')])
  self.assertTrue(all(h['status']=='review_required' for h in hints))

 def test_live_pilot_itau_restrictions(self):
  p=self.page('<h1>Dominga Bistró Iquique</h1><p>40% de descuento todos los jueves.</p><p>Beneficio no disponible el 31 de diciembre de 2026.</p><p>Máximo descuento mensual con Tarjetas de Crédito Legend y Black (mastercard black y visa signature) $100.000 por cliente titular.</p>')
  x=deep.extract('Itaú','https://itaubeneficios.cl/jueves-gourmet/dominga-bistro-iquique-2/',p,'2026-12-15')
  self.assertTrue(any(c['clp']==100000 and c.get('period_hint')=='monthly' for c in x['evidence']['caps']))
  self.assertTrue(any(h['literal']=='31 de diciembre de 2026' and h['role_hint']=='exclusion' for h in x['evidence']['date_role_hints']))
  self.assertEqual(x['status'],'review_required')
 def test_live_pilot_soft_not_found(self):
  p=self.page('<h1>La página que buscas no está disponible.</h1><p>Comprueba la ruta ingresada.</p>')
  x=deep.extract('BancoEstado','https://nwm.bancoestado.cl/test',p,'2026-12-15')
  self.assertIsNone(x['record'])
  self.assertEqual(x['reason'],'Página no disponible (respuesta HTML)')
  self.assertEqual(x['status'],'review_required')
