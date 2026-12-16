import unittest
from apply import patch_html,patch_sw
class ApplyTest(unittest.TestCase):
 def test_privacy_and_integration(self):
  s="<script>const accountLocalKeys60=['brand-visits-v1','cards61','dark-v2']; function accountPage60(){return accountBase65()+(account60.user?account65():'')}</script>"
  r=patch_html(s); self.assertIn("'dark-v2','personal63'];",r);self.assertIn('healthPanel68()',r);self.assertLess(r.index('src="./health68.js"'),r.index('const accountLocalKeys60'))
 def test_no_silent_patch(self):
  with self.assertRaises(ValueError):patch_html('different version')
 def test_sw(self):
  s="const CACHE='radar-v6.7';\nconst ASSETS=['./','./index.html','x'];\nconst allowed=['','index.html','x'];"
  r=patch_sw(s);self.assertIn('radar-v6.8',r);self.assertEqual(r.count('health68.js'),2)

 def test_idempotence(self):
  s="<script>const accountLocalKeys60=['brand-visits-v1','cards61','dark-v2']; function accountPage60(){return accountBase65()+(account60.user?account65():'')}</script>"
  r=patch_html(s); self.assertEqual(patch_html(r),r)
  sw="const CACHE='radar-v6.7';\nconst ASSETS=['./','./index.html','x'];\nconst allowed=['','index.html','x'];"
  r=patch_sw(sw); self.assertEqual(patch_sw(r),r)
 def test_partial_fails(self):
  s="const CACHE='radar-v6.8';\nconst ASSETS=['./','./index.html','x'];\nconst allowed=['','index.html','x'];"
  with self.assertRaises(ValueError):patch_sw(s)

 def test_696_is_verified_without_mutation(self):
  from pathlib import Path
  site=Path(__file__).resolve().parents[1]/'site'
  for fn,path in [(patch_html,'index.html'),(patch_sw,'sw.js')]:
   s=(site/path).read_text()
   self.assertEqual(fn(s),s)
   with self.assertRaises(ValueError): fn(s.replace('health68.js','missing.js',1))
