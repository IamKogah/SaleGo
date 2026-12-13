import datetime as dt, unittest, urllib.error, io, json
from verification672 import *
DAY=dt.date(2026,12,13)
class Tests(unittest.TestCase):
 def setUp(self):
  self.rows=read(ROOT/'data/verification672_reviewed.json');self.base=[dict(id='base',name='Original',bank='Bci',url='https://www.bci.cl/old')];self.seed=read(ROOT/'data/verification672_seed.json')
 def test_input(self):self.assertEqual(len(self.seed['records']),183);self.assertEqual(len(self.seed['discovered_candidates']),43);self.assertEqual(self.seed['original_unique_urls'],162)
 def test_merge(self):
  rows,d=merge(self.base,[],self.rows,DAY);self.assertEqual(len(rows),9);self.assertEqual(rows[0],self.base[0]);self.assertEqual(len(d),8)
 def test_idempotent(self):
  r,_=merge(self.base,[],self.rows,DAY);self.assertEqual(r,merge(r,[],self.rows,DAY)[0])
 def test_expiry(self):
  r,_=merge(self.base,[],self.rows,DAY);self.assertEqual(merge(r,[],self.rows,dt.date(2027,1,1))[0],self.base)
 def test_review_age(self):self.assertEqual(merge(self.base,[],self.rows,DAY+dt.timedelta(days=8))[0],self.base)
 def test_future(self):self.assertEqual(merge(self.base,[],self.rows,DAY-dt.timedelta(days=1))[0],self.base)
 def test_same_name_external(self):
  x=dict(self.rows[2],id='external',url='https://itaubeneficios.cl/otro');r,d=merge(self.base,[x],self.rows,DAY);self.assertNotIn(self.rows[2],r);self.assertIn('duplicado',d[2]['decision'])
 def test_same_url_external(self):
  x=dict(self.rows[2],id='external',name='other',url=self.rows[2]['url']+'?utm_source=abc');r,d=merge(self.base,[x],self.rows,DAY);self.assertNotIn(self.rows[2],r)
 def test_mach_variants(self):self.assertEqual([r['discount'] for r in merge(self.base,[],self.rows,DAY)[0] if r['bank']=='MACHBANK'],['40%','20%'])
 def test_no_unreviewed(self):
  with self.assertRaises(ValueError):merge(self.base,[],[dict(self.rows[0],reviewed672=False)],DAY)
 def test_no_unofficial(self):
  with self.assertRaises(ValueError):merge(self.base,[],[dict(self.rows[0],url='https://www.machbank.cl.evil/a')],DAY)
 def test_bad_dates(self):
  with self.assertRaises(ValueError):merge(self.base,[],[dict(self.rows[0],start='2027-01-01')],DAY)
 def test_bad_days(self):
  with self.assertRaises(ValueError):merge(self.base,[],[dict(self.rows[0],days=[8])],DAY)
 def test_duplicate_ids(self):
  with self.assertRaises(ValueError):merge(self.base,[],self.rows+self.rows,DAY)
 def test_no_empty_base(self):
  with self.assertRaises(ValueError):merge([],[],self.rows,DAY)
 def test_query(self):self.assertEqual(urlkey('https://banco.santander.cl/beneficios?utm_source=x&slug=a'), 'https://banco.santander.cl/beneficios?slug=a');self.assertNotEqual(urlkey('https://banco.santander.cl/beneficios?slug=b'),urlkey('https://banco.santander.cl/beneficios?slug=a'))
 def test_dynamic(self):self.assertIn('contenido dinámico incompleto',hints('Banco de Chile','${ post.fields.Titulo }',[])['flags'])
 def test_tenpo(self):self.assertEqual(len(hints('Tenpo','noviembre y diciembre 3 cuotas sin interés',[])['flags']),2)
 def test_parser(self):
  p=Evidence();p.feed('<script type="application/ld+json">{"name":"Promo","description":"texto","private":"omit"}</script><script>secret()</script><h1>Visible</h1>');self.assertEqual(p.parts,['Visible']);self.assertEqual(p.structured,['Promo','texto'])
 def test_audit(self):
  calls=[]
  def f(b,u):calls.append((b,u));return u,'texto válido '*30,[],[],[]
  a=audit(self.seed,self.rows,f,250,self.rows);self.assertEqual(a['approved'],0);self.assertEqual(a['original_records'],183);self.assertEqual(a['original_candidates'],43);self.assertEqual(a['consulted'],len(calls));self.assertGreaterEqual(a['total'],226)
 def test_failure_detail(self):
  def f(*a):raise SourceError('tipo de contenido no admitido: application/pdf')
  a=audit(self.seed,[],f,1);self.assertEqual(a['records'][0]['detail'],'tipo de contenido no admitido: application/pdf');self.assertEqual(a['approved'],0)
 def test_403(self):
  def f(*a):raise urllib.error.HTTPError('https://www.machbank.cl/x',403,'Forbidden',{},None)
  a=audit(self.seed,[],f,1);self.assertEqual(a['records'][0]['http'],403)
 def test_robots_block(self):
  class F(Fetcher):
   def raw(self,b,u,delay=2,robots=False):
    if robots:return 'User-agent: *\nDisallow: /beneficios'
    raise AssertionError('no debería consultar')
  with self.assertRaises(PermissionError):F()('MACHBANK','https://www.machbank.cl/beneficios')
 def test_robots_redirect(self):
  class F(Fetcher):
   def raw(self,b,u,delay=2,robots=False):
    if u=='https://www.machbank.cl/robots.txt':raise urllib.error.HTTPError(u,301,'Moved',{'Location':'https://machbank.cl/robots.txt'},None)
    if robots:return 'User-agent: *\nDisallow:'
    return '<h1>Texto</h1>'
  self.assertEqual(F()('MACHBANK','https://www.machbank.cl/beneficios')[1],'Texto')
 def test_no_external_redirect(self):
  class F(Fetcher):
   def raw(self,b,u,delay=2,robots=False):
    if robots:return 'User-agent: *\nDisallow:'
    raise urllib.error.HTTPError(u,301,'Moved',{'Location':'https://evil.test/x'},None)
  with self.assertRaises(SourceError):F()('MACHBANK','https://www.machbank.cl/beneficios')
if __name__=='__main__':unittest.main()
