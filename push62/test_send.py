import datetime as dt, unittest, tempfile, json, base64
from pathlib import Path
from send import *
D=dt.date(2026,12,12); NOW=dt.datetime(2026,12,12,13,tzinfo=ZONE)
P={'new':True,'expiry':True,'favorites':True,'today':True,'only':True,'days':3,'start':'22:00','end':'08:00'}
O={'id':'a','bank':'Itaú','name':'A','discount':'40%','card':'Crédito','start':'2026-12-01','end':'2026-12-14','checked':'2026-12-11','url':'https://example.com/a','days':[6]}
def device():return {'uid':'a','endpoint':'https://fcm.googleapis.com/fcm/send/test','p256dh':base64.urlsafe_b64encode(b'\x04'+b'a'*64).decode().rstrip('='),'auth':base64.urlsafe_b64encode(b'a'*16).decode().rstrip('='),'prefs':P.copy(),'banks':['Itaú'],'cards':['Itaú|Crédito'],'favorites':['a'],'updatedAt':NOW.isoformat()}
class Tests(unittest.TestCase):
 def test_endpoint_allowlist(self):
  for e in ['https://fcm.googleapis.com/fcm/send/x','https://web.push.apple.com/x','https://updates.push.services.mozilla.com/wpush/v2/x','https://x.notify.windows.com/x']:self.assertTrue(endpoint_ok(e))
  for e in ['http://fcm.googleapis.com/x','https://fcm.googleapis.com.evil.test/x','https://evil.test/x','https://localhost/x','https://169.254.169.254/x','https://fcm.googleapis.com@evil.test/x','https://fcm.googleapis.com:443/x','https://fcm.googleapis.com/x#y','https://fcm.googleapis.com\\@evil/x']:self.assertFalse(endpoint_ok(e))
 def test_quiet_midnight(self):
  for h in (0,7,22,23):self.assertTrue(quiet(P,NOW.replace(hour=h)))
  for h in (8,12,21):self.assertFalse(quiet(P,NOW.replace(hour=h)))
 def test_quiet_day(self):self.assertTrue(quiet({**P,'start':'10:00','end':'14:00'},NOW));self.assertFalse(quiet({**P,'start':'08:00','end':'08:00'},NOW))
 def test_lease(self):
  self.assertTrue(valid_device(device(),NOW));self.assertFalse(valid_device({**device(),'updatedAt':(NOW-dt.timedelta(days=31)).isoformat()},NOW));self.assertFalse(valid_device({**device(),'auth':'wrong'},NOW))
 def test_baseline(self):self.assertEqual(first_seen([O],None,D),{'a':'baseline'});self.assertEqual(first_seen([O],{},D),{'a':D.isoformat()})
 def test_new_expiry_favorite_today(self):
  c,e=plan([O],device(),{'a':D.isoformat()},[],NOW);self.assertEqual(c,{'new':1,'expiry':1,'favorites':1,'today':1});self.assertEqual(plan([O],device(),{'a':D.isoformat()},e,NOW),({},[]))
 def test_lifecycle696_no_ineligible_push(self):
  for patch in ({'start':'2026-12-13'},{'end':'2026-12-11'},{'conflict':True},{'status':'pending'},{'status':'contradictory'}):
   self.assertEqual(plan([{**O,**patch}],device(),{'a':D.isoformat()},[],NOW),({},[]))
  for ident in ('chile69-dunkin-dto','chile69-bioparque-buinzoo'):
   disputed={**O,'id':ident}
   self.assertEqual(plan([disputed],device(),{disputed['id']:D.isoformat()},[],NOW),({},[]))
 def test_filters(self):
  self.assertEqual(plan([O],{**device(),'banks':['Bci']},{'a':D.isoformat()},[],NOW),({},[]));self.assertFalse(eligible(O,{**device(),'cards':['Itaú|Débito']}))
 def test_excluded(self):self.assertFalse(applies({**O,'excluded_dates':[D.isoformat()]},D));self.assertFalse(applies({**O,'day_unknown59':True},D));self.assertFalse(applies({**O,'dates':['2026-12-13']},D))
 def test_quiet_no_send(self):self.assertEqual(plan([O],device(),{'a':D.isoformat()},[],NOW.replace(hour=23)),({},[]))
 def test_fixed_price_cashback_generic(self):self.assertNotIn('40%',digest({'new':1}));self.assertNotIn('Itaú',digest({'favorites':1}))
 def test_wire(self):
  x={'a':[1,'x',True], 'b':{'c':False}};self.assertEqual(unval(val(x)),x)
 def test_catalog_merge(self):
  with tempfile.TemporaryDirectory() as tmp:
   r=Path(tmp);(r/'site').mkdir();a={**O,'id':'tenpo-a','bank':'Tenpo','reviewed59':True,'kind59':'coupon','name':'Temu','url':'https://example.com/t'};b={**a,'id':'tenpo-b','discount':'10%'}
   for n,v in [('ofertas.json',[O]),('itau_expansion.json',[]),('tenpo_59.json',[a,b])]: (r/'site'/n).write_text(json.dumps(v))
   self.assertEqual(len(load_catalog(D,r)),3)
   self.assertEqual(load_catalog(dt.date(2027,1,1),r),[])
 def test_key_match(self):
  from cryptography.hazmat.primitives.asymmetric import ec
  from cryptography.hazmat.primitives import serialization as s
  k=ec.generate_private_key(ec.SECP256R1()); enc=lambda b:base64.urlsafe_b64encode(b).decode().rstrip('=');priv=enc(k.private_bytes(s.Encoding.DER,s.PrivateFormat.PKCS8,s.NoEncryption()));pub=enc(k.public_key().public_bytes(s.Encoding.X962,s.PublicFormat.UncompressedPoint));check_keys(priv,pub)
  with self.assertRaises(ValueError):check_keys(priv,'B'+'A'*86)
if __name__=='__main__':unittest.main()
