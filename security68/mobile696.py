"""Responsive checks against local staging, without accounts or remote requests."""
from shutil import which
import datetime as dt
from threading import Thread
from functools import partial
from http.server import ThreadingHTTPServer
from playwright.sync_api import sync_playwright
from launch693 import Quiet, SITE

CHECK = """page => {
 if(page==='catalog'){
  document.getElementById('view').innerHTML='<div class="grid">'+offers.map(o=>offerCard(o,today())).join('')+'</div>';
 }else go(page);
 const rect=e=>e.getBoundingClientRect(), issues=[];
 if(document.documentElement.scrollWidth>innerWidth)issues.push('viewport');
 for(const e of document.querySelectorAll('input[type=date],.day,.banktile,.offerbody,.deal,.weekday,.offer-card,.offer-bottom')){
  const r=rect(e),p=rect(e.parentElement);
  if(!r.width)continue;
  if(r.left<p.left-1||r.right>p.right+1||e.scrollWidth>e.clientWidth+1)issues.push(e.id||e.className);
 }
 for(const e of document.querySelectorAll('.artword')){
  if(rect(e).bottom>rect(e.closest('.offerart').querySelector('.artlabel')).top)issues.push('label');
 }
 if(page==='cards'){
  if(new Set([...document.querySelectorAll('.banktile')].map(e=>e.offsetHeight)).size!==1)issues.push('tile height');
  if(bankCount696('test-empty')!=='Próximamente')issues.push('empty');
 }
 const levels=new Map();
 for(const e of document.querySelectorAll('.offer')){
  const y=rect(e).top,d=rect(e.querySelector('.deal')).top;
  if(levels.has(y)&&Math.abs(levels.get(y)-d)>1)issues.push('discount');
  levels.set(y,d);
 }
 return [...new Set(issues)];
}"""

def check(engine, origin):
    options = {'executable_path':which('chromium')} if engine.name=='chromium' and which('chromium') else {}
    browser=engine.launch(**options)
    page=browser.new_page(is_mobile=True,has_touch=True,service_workers='block',timezone_id='America/Santiago')
    failures=[]
    page.on('pageerror',lambda e: failures.append(str(e)))
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin) and 'config.json' not in r.request.url else r.abort())
    page.clock.install(time=dt.datetime(2026,12,15,15,tzinfo=dt.timezone.utc))
    page.goto(origin)
    page.wait_for_function("syncMode==='live' && offers.length===460",timeout=8000)
    # Substitute non-zero values for the safe-area variables during landscape tests.
    page.evaluate("""() => {
      for(const style of document.querySelectorAll('style')){
        style.textContent=style.textContent.replaceAll('env(safe-area-inset-left)','var(--side,0px)')
          .replaceAll('env(safe-area-inset-right)','var(--side,0px)');
      }
    }""")
    page.add_style_tag(content='@media(orientation:landscape){:root{--side:47px}}')
    for width in (320,360,375,390,430,768,844):
        page.set_viewport_size({'width':width,'height':390 if width==844 else 844})
        for name in ('home','calendar','cards','savings','assistant','compare','nearby','favorites','catalog'):
            if name=='catalog' and width not in (320,375,844): continue
            issues=page.evaluate(CHECK,name)

            if issues: failures.append((width,name,issues))
    print(engine.name,failures or 'OK',flush=True)
    browser.close()
    return not failures

if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(SITE))) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        results=[check(engine,f'http://127.0.0.1:{server.server_port}/') for engine in (pw.webkit,pw.chromium)]
        server.shutdown()
        assert all(results)
