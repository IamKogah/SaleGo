import json
import unittest
import urllib.error
from smart_dynamic69 import DynamicFetcher,RenderEvidence,BANK,HOST

URL='https://'+HOST+'/personas/beneficios/detalle/test'
AUTH=json.dumps({HOST:{'reference':'Fixture de prueba, no permiso real','paths':['/personas/beneficios/detalle']}})
DYNAMIC='${valoresPlan} '*40
COMPLETE='Términos y condiciones: 30% de descuento. '*10

class Robots:
    def __init__(self,allowed=True):self.allowed=allowed
    def can_fetch(self,*args):return self.allowed
class HTTP:
    def __init__(self,body=DYNAMIC,error=None,allowed=True,final=URL):
        self.body=body;self.error=error;self.robots={HOST:Robots(allowed)};self.last={};self.calls=0;self.final=final
    def __call__(self,*args):
        self.calls+=1
        if self.error:raise self.error
        return self.final,self.body,[],[],[]
def page(body):
    p=RenderEvidence();p.feed('<main>'+body+'</main>');return p

class DynamicTests(unittest.TestCase):
    def test_default_no_browser(self):
        f=DynamicFetcher('',HTTP(),lambda *_:self.fail('sin permiso'))
        self.assertEqual(f(BANK,URL)[1],DYNAMIC)
        self.assertEqual(f.diagnostics()['render_not_authorized'],1)
    def test_complete_static_no_render(self):
        f=DynamicFetcher(AUTH,HTTP(COMPLETE),lambda *_:self.fail('no necesario'))
        self.assertEqual(f(BANK,URL)[1],COMPLETE)
    def test_authorized_render_and_budget(self):
        f=DynamicFetcher(AUTH,HTTP(),lambda *_:page(COMPLETE),limit=1)
        self.assertEqual(f(BANK,URL)[1],COMPLETE.strip())
        self.assertEqual(f(BANK,URL)[1],DYNAMIC)
        self.assertEqual(f.diagnostics()['render_evidence'],1)
        self.assertEqual(f.diagnostics()['render_budget_exhausted'],1)
    def test_still_dynamic(self):
        f=DynamicFetcher(AUTH,HTTP(),lambda *_:page(DYNAMIC))
        self.assertEqual(f(BANK,URL)[1],DYNAMIC)
        self.assertEqual(f.diagnostics()['render_incomplete'],1)
    def test_block_stops_host(self):
        for code in (401,403,429):
            h=HTTP(error=urllib.error.HTTPError(URL,code,'denied',{},None))
            f=DynamicFetcher(AUTH,h,lambda *_:self.fail('no render'))
            with self.assertRaises(urllib.error.HTTPError):f(BANK,URL)
            with self.assertRaises(PermissionError):f(BANK,URL)
            self.assertEqual(h.calls,1)
    def test_robots_and_challenge(self):
        for h in (HTTP(allowed=False),HTTP('Verify you are human')):
            f=DynamicFetcher(AUTH,h,lambda *_:self.fail('no render'))
            with self.assertRaises(PermissionError):f(BANK,URL)
    def test_render_challenge_stops(self):
        f=DynamicFetcher(AUTH,HTTP(),lambda *_:page('Access denied'))
        with self.assertRaises(PermissionError):f(BANK,URL)
        self.assertTrue(f.diagnostics()['stopped'])
    def test_other_paths_and_redirects(self):
        f=DynamicFetcher(AUTH,HTTP(final=URL+'-otro'),lambda *_:self.fail('otra ficha'))
        self.assertEqual(f(BANK,URL)[0],URL+'-otro')
        with self.assertRaises(PermissionError):f(BANK,'https://evil.example/detalle/test')
        f=DynamicFetcher(json.dumps({HOST:{'reference':'fixture','paths':['/personas/beneficios/panoramas']}}),HTTP(),lambda *_:self.fail('ruta no autorizada'))
        self.assertEqual(f(BANK,URL)[1],DYNAMIC)
    def test_renderer_error_falls_back(self):
        def fail(*args):raise RuntimeError('fixture')
        f=DynamicFetcher(AUTH,HTTP(),fail)
        self.assertEqual(f(BANK,URL)[1],DYNAMIC)
        self.assertEqual(f.diagnostics()['render_error'],1)
if __name__=='__main__':unittest.main()
