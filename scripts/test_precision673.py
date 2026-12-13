import unittest, io, datetime as dt, urllib.error
from precision673 import *
DAY=dt.date(2026,12,13)
class PrecisionTests(unittest.TestCase):
 def setUp(self):
  self.rows=read(ROOT/'data/precision673_reviewed.json');self.seed=read(ROOT/'data/precision673_seed.json');self.base=[dict(id='base',name='Original',bank='Bci',url='https://www.bci.cl/old')]
 def test_seed(self):
  self.assertEqual(len(self.seed['records']),253);self.assertEqual(len({key(r) for r in self.seed['records']}),220);self.assertEqual(self.seed['original_candidates'],43)
 def test_merge(self):
  r,d=merge(self.base,[],self.rows,DAY);self.assertEqual(len(r),22);self.assertEqual(r[0],self.base[0]);self.assertEqual(len(d),21)
 def test_idempotent(self):
  r,_=merge(self.base,[],self.rows,DAY);self.assertEqual(merge(r,[],self.rows,DAY)[0],r)
 def test_expiry(self):
  r,_=merge(self.base,[],self.rows,DAY);self.assertEqual(merge(r,[],self.rows,DAY+dt.timedelta(days=8))[0],self.base)
 def test_actual_end(self):
  x=dict(self.rows[-1],checked='2026-12-31');self.assertEqual(merge(self.base,[],[x],dt.date(2027,1,1))[0],self.base)
 def test_legacy_preserved(self):
  old=read(ROOT/'data/verification672_reviewed.json');self.assertEqual(self.rows[:8],old)
 def test_mach_variants(self):
  r,_=merge(self.base,[],self.rows,DAY);self.assertEqual([o['discount'] for o in r if o['bank']=='MACHBANK'],['40%','20%'])
 def test_unauthorized(self):
  with self.assertRaises(ValueError):merge(self.base,[],[dict(self.rows[-1],url='https://evil.test')],DAY)
 def test_unreviewed(self):
  with self.assertRaises(ValueError):merge(self.base,[],[dict(self.rows[-1],reviewed672=False)],DAY)
 def test_duplicate_external(self):
  x=dict(self.rows[-1],id='other',url=self.rows[-1]['url']+'?utm_source=x');r,_=merge(self.base,[x],self.rows,DAY);self.assertNotIn(self.rows[-1],r)
 def test_duplicate_ids(self):
  with self.assertRaises(ValueError):merge(self.base,[],self.rows+self.rows,DAY)
 def test_read_large(self):
  x=b'x'*(7*1024*1024);self.assertEqual(bounded_read(io.BytesIO(x),24*1024*1024),x)
 def test_read_cap(self):
  with self.assertRaises(SourceError):bounded_read(io.BytesIO(b'x'*100),99)
 def test_read_exact(self):self.assertEqual(bounded_read(io.BytesIO(b'x'*100),100),b'x'*100)
 def test_read_small_chunks(self):
  class R(io.BytesIO):
   def read(self,n):
    assert n<=65536;return super().read(n)
  self.assertEqual(len(bounded_read(R(b'x'*200000),200000)),200000)
 def test_bank_cap(self):
  import email.message
  class R(io.BytesIO):
   headers=email.message.Message();headers['Content-Type']='text/html; charset=utf-8'
  class O:
   def open(self,*a,**kw):return R(b'x'*7000000)
  f=Fetcher();f.opener=O();self.assertEqual(len(f.raw('MACHBANK','https://www.machbank.cl/a',0)),7000000)
  with self.assertRaises(SourceError):f.raw('Itaú','https://itaubeneficios.cl/a',0)
 def test_hash_distinct(self):
  rows=[dict(bank='Bci',url=f'https://www.bci.cl/{i}',sha256='h') for i in range(3)];groups=hash_flags(rows);self.assertEqual(groups[0]['distinct_urls'],3);self.assertEqual(rows[0]['shared_hash_urls'],3)
 def test_hash_same_url(self):
  rows=[dict(bank='Bci',url='https://www.bci.cl/a',sha256='h') for i in range(5)];self.assertEqual(hash_flags(rows),[])
 def test_hash_cross_bank(self):
  rows=[dict(bank='Bci',url='https://www.bci.cl/a',sha256='h'),dict(bank='Itaú',url='https://itaubeneficios.cl/a',sha256='h'),dict(bank='Tenpo',url='https://www.tenpo.cl/a',sha256='h')];self.assertEqual(hash_flags(rows),[])
 def test_tenpo_menu(self):self.assertEqual(benefit_types('Tarjeta de Crédito Tenpesos Pago de cuentas'),['indeterminado'])
 def test_tenpo_discount(self):self.assertEqual(benefit_types('20% de descuento'),['descuento_directo'])
 def test_tenpo_rebate(self):self.assertEqual(benefit_types('reintegro de $5000'),['reintegro'])
 def test_tenpo_installments(self):self.assertEqual(benefit_types('3 cuotas sin interés'),['cuotas_sin_interes'])
 def test_tenpo_commission(self):self.assertEqual(benefit_types('comisión $0'),['comision'])
 def test_tenpo_fixed(self):self.assertEqual(benefit_types('por solo $4.500'),['precio_fijo'])
 def test_tenpo_related(self):self.assertEqual(hints('Tenpo','3 cuotas sin interés También te puede interesar 20% de descuento',[])['benefit_types'],['cuotas_sin_interes'])
 def test_tenpo_mixed(self):self.assertEqual(benefit_types('20% de descuento y 3 cuotas sin interés'),['descuento_directo','cuotas_sin_interes'])
 def test_no_auto_approval(self):
  r=audit(self.seed,[],lambda b,u:(u,'20% descuento '+('texto '*80),[],[],[]),limit=3);self.assertEqual(r['approved'],0);self.assertEqual(r['consulted'],3);self.assertGreaterEqual(r['total'],253)
 def test_robots(self):
  class F(Fetcher):
   def raw(self,b,u,delay=2,robots=False):
    if robots:return 'User-agent: *\nDisallow: /'
    raise AssertionError('blocked')
  with self.assertRaises(PermissionError):F()('MACHBANK','https://www.machbank.cl/a')
 def test_403(self):
  def f(*a):raise urllib.error.HTTPError(a[-1],403,'Forbidden',{},None)
  r=audit(self.seed,[],f,1);self.assertEqual(r['records'][0]['http'],403);self.assertEqual(r['approved'],0)
if __name__=='__main__':unittest.main()
