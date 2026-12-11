import datetime as dt,json,tempfile,unittest,urllib.error
from pathlib import Path
from unittest.mock import patch
import actualizar as a
import multibanco as m
import smart
from test_multibanco import ten,TEN,DAY,page
HOST='www.tenpo.cl'
AUTH=json.dumps({HOST:{'reference':'Permiso de prueba (fixture, no permiso real)','paths':['/beneficios']}})

class SmartTests(unittest.TestCase):
 def test_authorization_default(self):self.assertEqual(smart.authorization('',{HOST}),{})
 def test_authorization_paths(self):
  rule=smart.authorization(AUTH,{HOST})[HOST];self.assertTrue(smart.permitted(TEN,HOST,rule));self.assertFalse(smart.permitted('https://www.tenpo.cl/beneficios-mal',HOST,rule));self.assertFalse(smart.permitted('https://evil.example/beneficios/x',HOST,rule));self.assertFalse(smart.permitted('https://www.tenpo.cl/beneficios/%2e%2e/login',HOST,rule))
  with self.assertRaises(ValueError):smart.authorization(json.dumps({HOST:{'reference':'x','paths':['/']}}),{HOST})
 def test_browser_optin(self):
  with patch.object(a,'fetch',return_value=page('<h1>Cargando</h1>')):
   f=smart.SmartFetcher(a,'',renderer=lambda *_:self.fail('no authorization'));f(TEN,HOST);self.assertEqual(f.stats[HOST]['browser_attempts'],0)
   f=smart.SmartFetcher(a,AUTH,renderer=lambda *_:ten());f(TEN,HOST);self.assertEqual(f.stats[HOST]['browser_ok'],1)
 def test_no_browser_on_denial(self):
  for status in [401,403,429]:
   with patch.object(a,'fetch',side_effect=urllib.error.HTTPError(TEN,status,'Denied',{},None)):
    f=smart.SmartFetcher(a,AUTH,renderer=lambda *_:self.fail('no browser after HTTP denial'))
    with self.assertRaises(urllib.error.HTTPError):f(TEN,HOST)
    with self.assertRaises(PermissionError):f(TEN,HOST)
 def test_challenge(self):
  with patch.object(a,'fetch',return_value=page('<h1>Verify you are human</h1>')):
   f=smart.SmartFetcher(a,AUTH,renderer=lambda *_:self.fail('no browser on challenge'))
   with self.assertRaises(PermissionError):f(TEN,HOST)
 def test_incremental(self):
  with tempfile.TemporaryDirectory() as d:
   db=a.connect(Path(d)/'db');smart.queue_init(db);u=['a','b','c'];smart.mark_attempt(db,'a','Tenpo');smart.mark_attempt(db,'b','Tenpo');self.assertEqual(sorted(u,key=lambda v:smart.priority(db,v)),['c','a','b']);smart.mark_attempt(db,'a','Tenpo');self.assertEqual(sorted(u,key=lambda v:smart.priority(db,v)),['c','b','a'])
 def test_pending_retained_without_publication(self):
  rec,_=m.extract('Tenpo',TEN,ten(),DAY);x={'type':'bank_detail','record':rec,'date':DAY,'bank':'Tenpo','url':TEN,'hash':rec['row_hash']}
  with tempfile.TemporaryDirectory() as d:
   db=a.connect(Path(d)/'db');smart.queue_init(db);smart.retain_pending(db,[x],{TEN},[],DAY);out,n=smart.retain_pending(db,[],set(),[],'2026-12-11');self.assertEqual(n,1);self.assertTrue(out[0]['stale']);out,n=smart.retain_pending(db,[],{TEN},[],'2026-12-11');self.assertEqual(out,[])
 def test_expired_cache(self):
  rec,_=m.extract('Tenpo',TEN,ten(),DAY);x={'type':'bank_detail','record':rec,'date':DAY,'bank':'Tenpo','url':TEN,'hash':rec['row_hash']}
  with tempfile.TemporaryDirectory() as d:
   db=a.connect(Path(d)/'db');smart.queue_init(db);smart.retain_pending(db,[x],set(),[],DAY);self.assertEqual(smart.retain_pending(db,[],set(),[],'2026-12-18'),([],0))
 def test_exact_dates(self):
  self.assertEqual(m.explicit_dates('Todos los lunes de diciembre de 2026: 7, 14, 21 y 28 de diciembre.'),['2026-12-07','2026-12-14','2026-12-21','2026-12-28']);self.assertIsNone(m.explicit_dates('Todos los lunes de diciembre de 2026: 8 y 14 de diciembre.'))
 def test_long_range(self):self.assertIn(('2026-11-25','2026-12-31'),m.date_ranges('desde el 25 de noviembre de 2026 hasta el 31 de diciembre de 2026'))
 def test_record_validation(self):
  r,_=m.extract('Tenpo',TEN,ten(),DAY);self.assertTrue(smart.valid_record(r,'Tenpo',DAY,m.detail));self.assertFalse(smart.valid_record(dict(r,days=[9]),'Tenpo',DAY,m.detail));self.assertFalse(smart.valid_record(dict(r,dates=['2026-12-12']),'Tenpo',DAY,m.detail))
 def test_health(self):self.assertEqual(smart.health({'errors':['HTTP Error 403']},'Tenpo',{})['status'],'acceso_restringido');self.assertEqual(smart.health({'table_candidates':238,'errors':[]},'Bci',{})['status'],'operativo')
if __name__=='__main__':unittest.main()
