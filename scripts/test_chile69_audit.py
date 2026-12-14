import unittest
from chile69_audit import BASE, LISTINGS, run

class ChileAuditTests(unittest.TestCase):
 def test_budget_discovery_and_no_publication(self):
  old=BASE+'detalle/old'; pending=BASE+'detalle/pending'; new=BASE+'detalle/new'
  calls=[]
  def fetch(bank,u):
   calls.append(u)
   if u in LISTINGS:return u,'Listado', [old,pending,new,new+'?utm_source=x','https://evil.test/personas/beneficios/detalle/x'],[],[]
   return u,'Promoción válida hasta el 31 de diciembre de 2026. 20% descuento.',[],[],[]
  r=run(fetch,[{'url':pending},{'url':'https://evil.test/x'}],[{'url':old}],8)
  self.assertEqual(len(calls),8)
  self.assertEqual(r['approved'],0)
  self.assertEqual(r['published'],0)
  self.assertEqual([x['url'] for x in r['discovered']],[new])
  self.assertEqual(calls[-2:],[pending,new])
  self.assertTrue(all(x['decision']=='NO PUBLICAR' for x in r['records']))
 def test_errors_do_not_approve(self):
  def fail(*args):raise PermissionError('robots')
  r=run(fail,[],[],2)
  self.assertEqual(r['attempted'],2)
  self.assertEqual(r['approved'],0)
  self.assertTrue(all(x['status']=='no consultado' for x in r['records']))
 def test_zero_budget(self):
  self.assertEqual(run(lambda *args:None,[],[],0)['attempted'],0)

 def test_rotation_excludes_reviewed_and_wraps(self):
  urls=[BASE+'detalle/'+x for x in ('one','two','three','four')]
  calls=[]
  def fetch(bank,u):
   calls.append(u)
   return u,'Texto público',[],[],[]
  pending=[{'url':u} for u in urls]
  result=run(fetch,pending,[{'url':urls[1]}],8,2)
  self.assertEqual(result['pending_input'],3)
  self.assertEqual(result['offset'],2)
  self.assertEqual(calls[-2:],[urls[3],urls[0]])
  self.assertEqual(result['approved'],0)
