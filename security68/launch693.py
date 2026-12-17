"""Mobile first visit on localhost. No production accounts, analytics or push."""
import argparse
import json
import datetime as dt
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from time import monotonic

from playwright.sync_api import sync_playwright

SITE = Path(__file__).resolve().parents[1] / 'site'


class Quiet(SimpleHTTPRequestHandler):
    def do_GET(self):
        # Keep the historical search fixture available after the daily feed rotates.
        if self.path == '/ofertas.json':
            rows = json.loads((SITE/'ofertas.json').read_text())
            reviewed = json.loads((SITE.parent/'data/chile69_reviewed.json').read_text())
            ids = {row['id'] for row in rows}
            rows.extend(row for row in reviewed if row['id'] not in ids)
            body = json.dumps(rows, ensure_ascii=False).encode()
            self.send_response(200)
            self.send_header('Content-Type','application/json')
            self.send_header('Content-Length',str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()

    def log_message(self, *args):
        pass


def exercise(browser, device, origin, baseline):
    ctx = browser.new_context(**device, timezone_id='America/Santiago', service_workers='block')
    page = ctx.new_page()
    page.set_default_timeout(6000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    delayed = []
    def route(r):
        url = r.request.url
        if not url.startswith(origin) or url.endswith(('firebase-config.json','push-config.json')):
            r.abort()
        elif url.endswith('estado.json') and not delayed:
            delayed.append(r)
        else:
            r.continue_()
    ctx.route('**/*', route)
    page.clock.install(time=dt.datetime(2026,12,15,15,tzinfo=dt.timezone.utc))
    start = monotonic()
    page.goto(origin, wait_until='domcontentloaded')
    page.wait_for_function("syncMode==='live' && offers.some(o=>o.id==='chile69-la-fete')")
    ready = monotonic()-start
    search = page.locator('#search')
    y = search.bounding_box()['y']
    search.fill('la fete')
    deadline = monotonic()+5
    while not delayed and monotonic()<deadline:
        page.wait_for_timeout(25)
    assert delayed, "No se solicitó estado.json"
    delayed[0].continue_()
    page.wait_for_function("syncInfo.includes('Última ejecución')")
    focus = search.evaluate('e=>document.activeElement===e')
    result = page.locator('#results [data-detail="chile69-la-fete"]')
    gap = result.bounding_box()['y']-search.bounding_box()['y']
    if not baseline:
        search.press("Enter")
        assert page.locator("#results").evaluate("e=>document.activeElement===e")
    result.click()
    detail = page.locator('#detail[open]')
    assert '20%' in detail.inner_text() and 'Condiciones:' in detail.inner_text()
    elapsed = monotonic()-start
    print(f"ready={ready:.2f}s detail={elapsed:.2f}s search={y:.0f}px gap={gap:.0f}px focus={focus}", flush=True)
    if baseline:
        ctx.close()
        return
    assert focus and y < page.viewport_size['height'] and gap < page.viewport_size['height'] and elapsed < 30
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    detail.locator('[data-action=close]').click()
    heart = page.locator('#results [data-fav="chile69-la-fete"]')
    heart.click()
    assert heart.get_attribute('aria-pressed')=='true'
    pending = []
    page.route('**/ofertas.json',lambda r:pending.append(r),times=1)
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function("syncMode==='cached' && offers.length>0")
    assert 'Copia guardada' in page.inner_text('.fresh')
    page.evaluate("go('favorites')")
    assert heart.get_attribute('aria-pressed')=='true'
    page.wait_for_function("!!catalogFlight68")
    for _ in range(50):
        if pending:
            break
        page.wait_for_timeout(20)
    pending[0].continue_()
    page.wait_for_function("syncMode==='live'")
    assert heart.get_attribute('aria-pressed')=='true'
    page.evaluate("go('home')")
    search.fill('Temu')
    for variant in ('nuevo','antiguo'):
        assert 'Usuario '+variant+' de Temu' in page.inner_text('#results')
    search.fill('')
    page.locator('[data-action=togglefilters]').click()
    page.click('[data-period=all]')
    for bank in ('Banco de Chile','BancoEstado','Santander','Scotiabank','Banco Falabella',
                 'Bci','MACHBANK','Itaú','Tenpo'):
        page.select_option('#bankFilter',bank)
        assert page.evaluate("""bank=>filtered().length>0 && filtered().every(r=>r.o.bank===bank)
            && document.documentElement.scrollWidth<=innerWidth""",bank), bank
    page.select_option('#bankFilter','Banco de Chile')
    search.fill('Local Burger')
    assert page.locator('#results [data-detail="chile69-local-burger-visa"]').count()==1
    page.locator('#results [data-detail="multi696-280"]').click()
    assert detail.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
    detail.locator('[data-coupon696]').select_option('2')
    assert 'alcanzado' in detail.locator('#couponStatus696').inner_text()
    detail.locator('[data-action=close]').click()
    search.fill('Inagi')
    page.locator('#results [data-detail="multi696-285"]').click()
    assert detail.locator('[data-coupon696]').count()==0
    assert 'inagi.cl' in detail.inner_text()
    detail.locator('[data-action=close]').click()
    for term,code,used in [('Relativo','321',''),('Local Burger','280','2')]:
        search.fill(term)
        page.locator(f'#results [data-detail="multi696-{code}"]').click()
        assert detail.locator('[data-coupon696]').input_value()==used
        if not used: detail.locator('[data-action=close]').click()
    detail.locator('[data-coupon696]').select_option('')
    detail.locator('[data-action=close]').click()
    search.fill('')
    assert page.evaluate("filtered().length>0 && filtered().every(r=>r.o.bank==='Banco de Chile')")
    page.fill('#search','La Fête Chocolat')
    page.click('[data-period=today]')
    page.click('#results [data-period=all]')
    assert page.input_value('#search')=='La Fête Chocolat'
    assert page.input_value('#bankFilter')=='Banco de Chile'
    assert result.is_visible()
    for blocked in ('chile69-dunkin-dto','chile69-bioparque-buinzoo'):
        assert not page.evaluate('id=>offers.some(o=>o.id===id)',blocked)
        page.evaluate('id=>detail(id)',blocked)
        assert not detail.count()
    page.evaluate("go('cards')")
    page.locator('[data-bank="Banco de Chile"]').first.click()
    assert page.evaluate("mine.has('Banco de Chile')")
    page.evaluate("go('compare')")
    page.select_option('#compareName',label='La Fête Chocolat')
    page.fill('#compareDay','2026-12-21')
    page.locator('#compareForm button[type=submit]').click()
    assert 'Smart Discounts' in page.inner_text('#compareResults')
    page.click('#alertsBtn')
    assert page.locator('#alertPrefBox').count()==1
    assert page.locator('#pushForm62').count()==0
    page.locator('#navMobile [data-page=account]').click()
    assert page.locator('.account-guest60').is_visible()
    page.evaluate("account60.status='ready';accountDraw60()")
    assert page.locator('#accountPassword60').get_attribute('type')=='password'
    page.click('[data-ac60=register]')
    assert not page.locator('#accountForm60').evaluate('f=>f.checkValidity()')
    page.fill("#accountName60","Demo")
    page.fill("#accountEmail60","beta@example.invalid")
    page.fill("#accountPassword60","synthetic-test")
    assert not page.locator("#accountForm60").evaluate("f=>f.checkValidity()")
    page.check("[name=consent]")
    assert page.locator("#accountForm60").evaluate("f=>f.checkValidity()")
    page.evaluate("async()=>{await refresh()}")
    assert page.input_value("#accountName60")=="Demo"
    assert not page.evaluate("JSON.stringify(localStorage).includes('synthetic-test')")
    page.locator('.account-guest60').click()
    assert search.is_visible() and not errors, errors
    page.evaluate("localStorage.clear()")
    page.route('**/ofertas.json',lambda r:r.abort(),times=1)
    page.reload()
    page.wait_for_function("syncMode==='error'")
    page.click('[data-action=retryCatalog]')
    page.wait_for_function("syncMode==='live'")
    page.evaluate("localStorage.clear()")
    slow = []
    page.route('**/tenpo_59.json',lambda r:slow.append(r),times=1)
    start = monotonic()
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function("syncMode==='partial'")
    assert not page.evaluate("localStorage.getItem('radar-central-v5')")
    search.fill('La Fête Chocolat')
    result.click()
    assert 'Condiciones:' in detail.inner_text()
    print(f"detail before Tenpo={monotonic()-start:.2f}s",flush=True)
    slow[0].continue_()
    page.wait_for_function("syncMode==='live'")
    assert detail.is_visible() and search.input_value()=='La Fête Chocolat'
    assert not errors, errors
    ctx.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--baseline',action='store_true')
    parser.add_argument('--webkit',action='store_true')
    args = parser.parse_args()
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(SITE))) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        with sync_playwright() as pw:
            browser = pw.webkit.launch() if args.webkit else pw.chromium.launch(executable_path='/usr/bin/chromium')
            for name in (['iPhone 13'] if args.webkit else ['Pixel 5','iPhone 13']):
                print(browser.browser_type.name, name, flush=True)
                exercise(browser,pw.devices[name],f'http://127.0.0.1:{server.server_port}/',args.baseline)
            browser.close()
        server.shutdown()
