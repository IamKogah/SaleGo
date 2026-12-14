"""Real Chromium service-worker exercise with public synthetic assets only."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
import json

SW=(Path(__file__).resolve().parents[1]/'site/sw.js').read_bytes()
status={'catalog':200}
class Handler(BaseHTTPRequestHandler):
 def log_message(self,*args):pass
 def do_GET(self):
  path=self.path.split('?',1)[0]
  rel=path.removeprefix('/SaleGo/')
  code=200
  if rel=='sw.js':body=SW;mime='text/javascript'
  elif rel in ('','index.html'):body=b'<!doctype html><title>SaleGo fixture</title><h1>Public shell</h1>';mime='text/html'
  elif rel=='health68.js':body=b'/* fixture */';mime='text/javascript'
  elif rel=='manifest.webmanifest':body=b'{}';mime='application/manifest+json'
  elif rel in ('icon-192.png','icon-512.png'):body=b'fixture';mime='image/png'
  elif rel=='ofertas.json':code=status['catalog'];body=json.dumps([{'fixture':code}]).encode();mime='application/json'
  elif rel=='firebase-config.json':body=b'{"fixture":true}';mime='application/json'
  else:code=404;body=b'not found';mime='text/plain'
  self.send_response(code);self.send_header('Content-Type',mime);self.send_header('Cache-Control','no-store');self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body)

def main():
 server=ThreadingHTTPServer(('127.0.0.1',0),Handler);Thread(target=server.serve_forever,daemon=True).start()
 base=f'http://127.0.0.1:{server.server_port}/SaleGo/'
 try:
  with sync_playwright() as p:
   browser=p.chromium.launch()
   ctx=browser.new_context(service_workers='allow')
   page=ctx.new_page();page.goto(base)
   page.evaluate("async()=>{await navigator.serviceWorker.register('./sw.js');await navigator.serviceWorker.ready}")
   page.wait_for_function('!!navigator.serviceWorker.controller')
   read="""async path=>{const r=await fetch(path,{cache:'no-store'});return {status:r.status,offline:r.headers.get('X-SaleGo-Cache'),body:await r.json()}}"""
   assert page.evaluate(read,'ofertas.json')=={'status':200,'offline':None,'body':[{'fixture':200}]}
   status['catalog']=503
   assert page.evaluate(read,'ofertas.json')=={'status':200,'offline':'offline','body':[{'fixture':200}]}
   status['catalog']=404
   assert page.evaluate(read,'ofertas.json')['status']==404
   status['catalog']=200
   assert page.evaluate(read,'firebase-config.json')['body']=={'fixture':True}
   assert page.evaluate("async()=>!(await caches.match(new URL('firebase-config.json',location.href)))")
   ctx.set_offline(True)
   assert page.evaluate(read,'ofertas.json')['offline']=='offline'
   r=page.goto(base+'?push=1',wait_until='domcontentloaded')
   assert r.headers.get('x-salego-cache')=='offline'
   assert page.locator('h1').inner_text()=='Public shell'
   ctx.set_offline(False)
   assert page.evaluate(read,'ofertas.json')['offline'] is None
   ctx.close();browser.close()
   print('Real Chromium SW: install, control, cache, 503 fallback, 404, privacy, offline navigation and reconnect passed')
 finally:server.shutdown();server.server_close()

if __name__=='__main__':main()
