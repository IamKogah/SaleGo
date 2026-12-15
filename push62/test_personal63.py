import unittest
from test_send import O, device, D, NOW
from send import plan,digest,valid_device,push_payload,delivery_ttl
class PersonalTests(unittest.TestCase):
 def test_interest_unique(self):
  d={**device(),'interests':['Gastronomía']}; o={**O,'category':'Gastronomia'}
  c,e=plan([o],d,{'a':D.isoformat()},[],NOW)
  self.assertEqual(c['interest'],1);self.assertEqual(len(e),4);self.assertIn('1 de tus intereses',digest(c));self.assertEqual(plan([o],d,{'a':D.isoformat()},e,NOW),({},[]))
 def test_no_consent_legacy(self):
  c,e=plan([{**O,'category':'Hogar'}],device(),{'a':D.isoformat()},[],NOW);self.assertNotIn('interest',c)
 def test_interest_does_not_bypass_filters(self):
  c,e=plan([{**O,'category':'Hogar'}],{**device(),'banks':[],'interests':['Hogar']},{'a':D.isoformat()},[],NOW);self.assertEqual((c,e),({},[]))
 def test_invalid_interests(self):self.assertFalse(valid_device({**device(),'interests':['x']*31},NOW))
 def test_apple_payload_and_ttl(self):
  a=push_payload({**device(),'endpoint':'https://web.push.apple.com/x'},'Prueba','t');self.assertEqual(a['web_push'],8030);self.assertEqual(a['notification']['body'],'Prueba');self.assertNotIn('web_push',push_payload(device(),'Prueba','t'));self.assertGreater(delivery_ttl(device()['prefs'],NOW),0);self.assertEqual(delivery_ttl(device()['prefs'],NOW.replace(hour=23)),0)
 def test_restricted_plan_never_pushes(self):
  d={**device(),'interests':['Hogar']}
  for field in ('required_plan','banking_plan','plan_required'):
   for value in ('oceano',None,False,''):
    o={**O,'category':'Hogar',field:value}
    self.assertEqual(plan([o],d,{'a':D.isoformat()},[],NOW),({},[]))
