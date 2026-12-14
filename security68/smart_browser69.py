"""Exercise actual 6.9 UI in WebKit mobile emulation; isolated local catalogue, no cloud."""
import datetime as dt
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
import sys
import tempfile
from threading import Thread
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from precision673 import merge, read, write

def main():
 with tempfile.TemporaryDirectory() as tmp:
  site=Path(tmp)/'site';shutil.copytree(ROOT/'site',site)
  reviewed=read(ROOT/'data/precision673_reviewed.json')+read(ROOT/'data/chile69_reviewed.json')
  other=read(site/'itau_expansion.json')+read(site/'tenpo_59.json')
  catalog,decisions=merge(read(site/'ofertas.json'),other,reviewed,dt.date(2026,12,14))
  assert sum(d['bank']=='Banco de Chile' and d['decision']=='incorporado' for d in decisions)==64
  write(site/'ofertas.json',catalog)
  server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(site)))
  Thread(target=server.serve_forever,daemon=True).start()
  origin=f'http://127.0.0.1:{server.server_port}/'
  try:
   with sync_playwright() as pw:
    browser=pw.webkit.launch()
    ctx=browser.new_context(**{**pw.devices['iPhone 13'],'timezone_id':'America/Santiago'},service_workers='block')
    def route(r):
     if r.request.url.startswith(origin) and 'firebase-config.json' not in r.request.url and 'push-config.json' not in r.request.url:r.continue_()
     else:r.abort()
    ctx.route('**/*',route)
    page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.clock.install(time=dt.datetime(2026,12,14,15,tzinfo=dt.timezone.utc))
    page.goto(origin,wait_until='domcontentloaded')
    page.wait_for_function("typeof offers!=='undefined' && offers.some(o=>o.id==='chile69-la-fete')")
    assert '6.9' in page.title()
    page.locator('#sm69Query').fill('La Fête')
    page.locator('#sm69Form button[type=submit]').click()
    assert 'La Fête' in page.locator('#sm69Results').inner_text()
    page.get_by_role('button',name='Mis tarjetas',exact=True).click()
    page.locator('#cards69Network').select_option('Visa')
    page.locator('#cards69Tier').select_option('Infinite')
    page.locator('#cards69Plan').select_option('Travel Black')
    page.locator('#cards69Form button[type=submit]').click()
    assert 'Travel Black' in page.locator('body').inner_text()
    page.evaluate("go('home')")
    page.locator('#sm69Query').fill('La Fête')
    page.locator('#sm69Form button[type=submit]').click()
    assert 'Coincide con tarjeta declarada' in page.locator('#sm69Results').inner_text()
    page.locator('#sm69Query').fill('PedidosYa Market')
    page.locator('#sm69Form button[type=submit]').click()
    assert '30% adicional' in page.locator('#sm69Results').inner_text()
    page.locator('[data-sm69-sim="chile69-pedidosya"]').click()
    assert page.locator('#delivery69Offer').input_value()=='chile69-pedidosya'
    page.locator('#delivery69Subtotal').fill('20000')
    page.locator('#delivery69Fees').fill('2000')
    page.locator('#delivery69Confirm').check()
    page.locator('#delivery69Form button[type=submit]').click()
    assert '5.000' in page.locator('#delivery69Result').inner_text()
    assert '17.000' in page.locator('#delivery69Result').inner_text()
    page.evaluate("go('home')")
    page.locator('#sm69Query').fill('Skechers')
    page.locator('#sm69Day').fill('2026-12-15')
    page.locator('#sm69Channel').select_option('presencial')
    page.locator('#sm69Form button[type=submit]').click()
    assert 'Skechers' in page.locator('#sm69Results').inner_text()
    page.locator('#sm69Channel').select_option('online')
    page.locator('#sm69Form button[type=submit]').click()
    assert 'Sin coincidencias' in page.locator('#sm69Results').inner_text()
    page.locator('#sm69Channel').select_option('')
    page.locator('#sm69Query').fill('Kibido')
    page.locator('#sm69Day').fill('2026-12-16')
    page.locator('#sm69Form button[type=submit]').click()
    assert 'ortodoncia' in page.locator('#sm69Results').inner_text()
    assert '30%' in page.locator('#sm69Results').inner_text()
    page.locator('[data-sm69-sim="chile69-clinica-kibido"]').click()
    assert page.locator('#sd69capMode').input_value()=='unknown'
    page.evaluate("go('home')")
    page.locator('#sm69Query').fill('Lovdo')
    page.locator('#sm69Day').fill('2026-12-16')
    page.locator('#sm69Channel').select_option('online')
    page.locator('#sm69Form button[type=submit]').click()
    assert 'Lovdo' in page.locator('#sm69Results').inner_text()
    page.locator('#sm69Channel').select_option('presencial')
    page.locator('#sm69Form button[type=submit]').click()
    assert 'Sin coincidencias' in page.locator('#sm69Results').inner_text()
    page.locator('#sm69Query').fill('Transvip')
    page.locator('#sm69Day').fill('2026-12-16')
    page.locator('#sm69Channel').select_option('online')
    page.locator('#sm69Form button[type=submit]').click()
    assert 'Transvip' in page.locator('#sm69Results').inner_text()
    assert 'por viaje' in page.locator('#sm69Results').inner_text()
    page.locator('[data-sm69-sim="chile69-transvip"]').click()
    assert page.locator('#sd69capMode').input_value()=='unknown'
    page.evaluate("go('home')")
    page.locator('#sm69Query').fill('Columbia')
    page.locator('#sm69Day').fill('2026-12-16')
    page.locator('#sm69Channel').select_option('presencial')
    page.locator('#sm69Form button[type=submit]').click()
    assert 'Columbia' in page.locator('#sm69Results').inner_text()
    assert 'Requisitos de tarjeta por confirmar' in page.locator('#sm69Results').inner_text()
    page.locator('#sm69Channel').select_option('online')
    page.locator('#sm69Form button[type=submit]').click()
    assert 'Sin coincidencias' in page.locator('#sm69Results').inner_text()
    page.locator('#sm69Channel').select_option('')
    page.locator('#sm69Query').fill('Pristino')
    page.locator('#sm69Day').fill('2026-12-18')
    page.locator('#sm69Form button[type=submit]').click()
    assert 'Pristino' in page.locator('#sm69Results').inner_text()
    assert 'Coincide con tarjeta declarada' in page.locator('#sm69Results').inner_text()
    page.locator('[data-sm69-sim="chile69-pristino-50visa"]').click()
    assert page.locator('#sd69rate').input_value()=='50'
    assert page.locator('#sd69capMode').input_value()=='unknown'
    page.evaluate("go('home')")
    page.locator('#sm69Query').fill('La Fête')
    page.locator('#sm69Form button[type=submit]').click()
    page.locator('[data-sm69-sim="chile69-la-fete"]').click()
    assert page.locator('#sd69rate').input_value()=='20'
    assert page.locator('#sd69cap').input_value()=='20000'
    assert not page.locator('#sd69confirm').is_checked()
    page.locator('#sd69amount').fill('30000')
    page.locator('#sd69minimum').fill('0')
    page.locator('#sd69confirm').check()
    page.locator('#smartDiscount69Form button[type=submit]').click()
    assert '6.000' in page.locator('#sd69result').inner_text()
    assert '24.000' in page.locator('#sd69result').inner_text()
    page.evaluate("go('cards')")
    page.locator('[data-remove-card69="0"]').click()
    assert 'No has configurado tarjetas' in page.locator('body').inner_text()
    assert not errors,errors
    ctx.close();browser.close()
    print('WebKit móvil: carga, cartera, Smart Match, simulación, eliminación local aprobadas')
  finally:server.shutdown();server.server_close()
if __name__=='__main__':main()
