import datetime as dt, unittest, json
from pathlib import Path
from multibanco671 import safe, canonical, merge, audit, Text, ROOT
DAY=dt.date(2026,12,13)
class Tests(unittest.TestCase):
 def setUp(self):
  self.review=json.loads((ROOT/'data/multibanco671.json').read_text()); self.base=[dict(self.review[0],id='existing',bank='Bci',url='https://www.bci.cl/old')]
 def test_two_variants(self):
  rows,added=merge(self.base,[],self.review,DAY);self.assertEqual(len(added),2);self.assertEqual(rows[0],self.base[0]);self.assertEqual({o['discount'] for o in added},{'40%','20%'})
 def test_idempotent(self):
  rows,_=merge(self.base,[],self.review,DAY);self.assertEqual(rows,merge(rows,[],self.review,DAY)[0])
 def test_stale(self): self.assertEqual(merge(self.base,[],self.review,DAY+dt.timedelta(days=8))[1],[])
 def test_expired(self): self.assertEqual(merge(self.base,[],self.review,dt.date(2027,1,1))[1],[])
 def test_future_check(self): self.assertEqual(merge(self.base,[],self.review,DAY-dt.timedelta(days=1))[1],[])
 def test_duplicate_url(self): self.assertEqual(len(merge(self.base,[dict(self.review[0],id='other')],self.review,DAY)[1]),1)
 def test_preserve_external_variant(self):
  x=dict(self.review[0],id='mach671-other',url='https://www.machbank.cl/other');self.assertIn(x,merge(self.base+[x],[],self.review,DAY)[0])
 def test_unsafe_url(self):
  for u in ('http://www.machbank.cl/a','https://www.machbank.cl.evil.test/a','https://www.machbank.cl@evil.test/a','https://www.machbank.cl:444/a'):self.assertFalse(safe('MACHBANK',u))
 def test_unreviewed(self):
  with self.assertRaises(ValueError):merge(self.base,[],[dict(self.review[0],reviewed671=False)],DAY)
 def test_bad_catalog(self):
  with self.assertRaises(ValueError):merge([],[],self.review,DAY)
 def test_canonical(self):self.assertEqual(canonical('https://WWW.MACHBANK.CL/foo/#x'),'https://www.machbank.cl/foo')
 def test_audit_no_promote(self):
  calls=[]
  def fetch(b,u):calls.append(u);return u,'texto de promoción '*30,[]
  r=audit(self.review+[self.review[0]],self.review,fetch);self.assertEqual(r['approved'],0);self.assertEqual(len(calls),2);self.assertEqual(r['records'][0]['shared_url_count'],2);self.assertTrue(r['records'][0]['catalog_url_match'])
 def test_failure(self):
  def fetch(*a):raise TimeoutError()
  r=audit(self.review,[],fetch);self.assertEqual(r['approved'],0);self.assertEqual(r['records'][0]['status'],'consulta no completada')
 def test_limit(self):self.assertEqual(audit(self.review,[],lambda b,u:(u,'ok',[]),1)['consulted'],1)
 def test_parser(self):
  t=Text();t.feed('<script>hidden</script><a href="/a">visible</a>');self.assertEqual(t.parts,['visible']);self.assertEqual(t.links,['/a'])
 def test_seed(self):
  r=json.loads((ROOT/'data/quality671_seed.json').read_text());self.assertEqual(len(r['records']),145);self.assertEqual(r['approved'],0)
if __name__=='__main__':unittest.main()
