import unittest, tempfile
from pathlib import Path
from actualizar import HTML, connect, sync, digest, SOURCES
class Test(unittest.TestCase):
 def test_sync(self):
  url='https://banco.santander.cl/beneficios/promociones/test'; txt='Beneficio de prueba. '*30
  def fake(u,h):
   x=HTML();x.feed(f'<a href="{url}">Promo</a>' if u==SOURCES['Santander'][0] else txt);return x
  page=fake(url,''); offer={'id':'x','bank':'Santander','url':url,'end':'2026-12-31','checked':'2026-12-10','review_hash':digest(page.content())}
  with tempfile.TemporaryDirectory() as d:
   db=connect(Path(d)/'db');a,p,r=sync(db,[offer],'2026-12-11',fake);self.assertEqual(len(a),1);self.assertEqual(a[0]['checked'],'2026-12-11');self.assertEqual(r['sources']['Santander']['discovered'],1)
   offer['review_hash']='changed';a,p,r=sync(db,[offer],'2026-12-11',fake);self.assertEqual(a,[]);self.assertTrue(any(x['url']==url for x in p))
   offer['review_hash']=digest(page.content());a,p,r=sync(db,[offer],'2027-01-01',fake);self.assertEqual(a,[])
if __name__=='__main__':unittest.main()
