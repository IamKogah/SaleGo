"""Consent, local export and private import with synthetic sessions on localhost."""
import argparse
import datetime as dt
import json
from functools import partial
from http.server import ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
from launch693 import Quiet, SITE


def exercise(browser,device,origin):
    ctx=browser.new_context(**device,service_workers='block',timezone_id='America/Santiago')
    ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin) and 'config.json' not in r.request.url else r.abort())
    p=ctx.new_page()
    p.set_default_timeout(7000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.clock.install(time=dt.datetime(2026,12,15,15,tzinfo=dt.timezone.utc))
    p.goto(origin)
    p.wait_for_function("syncMode==='live' && !!window.metrics694")
    p.evaluate("go('settings')")
    assert not p.locator('[data-analytics=beta]').count()
    assert p.evaluate("load('beta694',null)") is None
    p.click('[data-analytics=test]')
    p.click('[data-analytics=plus]')
    p.evaluate("go('cards')")
    p.locator('[data-bank="Banco de Chile"]').first.click()
    p.evaluate("go('home')")
    p.fill('#search','private-query-xyz-123')
    p.press('#search','Enter')
    p.fill('#search','')
    p.evaluate("""()=>{Object.defineProperty(navigator,'share',{configurable:true,value:async()=>{}})}""")
    p.evaluate("""()=>{const o=offers.find(x=>x.id==='chile69-la-fete');
      window.testOffer=o.id;detail(o.id)}""")
    p.click('[data-share694]')
    p.wait_for_function("load('beta694',null).counts.share===1")
    p.evaluate("document.querySelector('[data-source694]').addEventListener('click',e=>e.preventDefault())")
    p.click('[data-source694]')
    p.click('[data-action=close]')
    p.evaluate('''()=>{const a=document.createElement('a');a.href='#';a.rel='sponsored';
      a.textContent='Visitar comercio';a.id='demoMerchant';document.body.prepend(a)}''')
    p.click('#demoMerchant')
    p.evaluate("go('home')")
    p.locator('#results [data-fav]').first.click()
    p.locator('#results [data-fav]').first.click()
    p.locator('[data-category="Gastronomía"]').first.click()
    p.evaluate("go('settings')")
    with p.expect_download() as event:
        p.click('[data-analytics=export]')
    data=event.value.path().read_bytes()
    row=json.loads(data)
    assert b'private-query' not in data and row['kind']=='test'
    assert row['counts']=={'plus':1,'bank:banco-de-chile':1,'empty':1,'offer:chile69-la-fete':1,'favorite':1,'remove':1,'share':1,'source':1,'out':1,'category:gastronomia':1},row
    p.click('[data-analytics=erase]')
    assert p.evaluate("load('beta694',null)") is None
    p.evaluate("go('admin64')")
    assert p.locator('#metrics694').count()==0
    # Isolated role fixture. No connection to Firebase.
    p.evaluate("""()=>{const uid='demo';account60.auth={currentUser:{uid,emailVerified:false}};
      session65(uid);Object.assign(admin64,{allowed:true,uid});render()}""")
    assert p.locator('#metrics694').count()==0
    p.evaluate("account60.auth.currentUser.emailVerified=true;render()")
    file=dict(name='demo.json',mimeType='application/json',buffer=data)
    p.set_input_files('#files694',file)
    p.wait_for_function("document.querySelector('#report694').textContent.includes('rechazado')")
    p.select_option('#kind694','test')
    p.set_input_files('#files694',[file,file])
    p.wait_for_function("document.querySelector('#report694 strong')?.textContent==='1'")
    assert 'PRUEBAS' in p.inner_text('#report694')
    assert row['key'] not in p.inner_text('#report694')
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    p.evaluate("adminReset64()")
    assert not p.locator('#metrics694').count() and not errors,errors
    ctx.close()
    print('Consentimiento, exportación, borrado, rol, separación y deduplicación correctos')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--webkit',action='store_true')
    args=parser.parse_args()
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(SITE))) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        with sync_playwright() as pw:
            b=pw.webkit.launch() if args.webkit else pw.chromium.launch(executable_path='/usr/bin/chromium')
            exercise(b,pw.devices['iPhone 13' if args.webkit else 'Pixel 5'],f'http://127.0.0.1:{server.server_port}/')
            b.close()
        server.shutdown()
