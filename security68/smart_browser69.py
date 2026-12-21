"""Exercise SaleGo 7.0 UI in WebKit mobile emulation; isolated local catalogue, no cloud."""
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
  # Historical 14 December fixture excludes the 15 December iO revision.
  assert sum(d['bank']=='Banco de Chile' and d['decision']=='incorporado' for d in decisions)==84
  assert not any(o['id']=='chile69-io' for o in catalog)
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
    assert page.title() == 'SaleGo Chile · 7.0'
    # The compact menu keeps the entire catalogue reachable without reflowing home.
    assert page.locator('.pure-category-grid').count()==1
    page.click('.pure-category-toggle')
    page.wait_for_selector('#categorySheet[open]')
    assert page.evaluate('''() => {
        const buttons=[...document.querySelectorAll('.pure-category-grid [data-category], #categoryList [data-category]')];
        const values=buttons.map(b=>b.dataset.category).filter(Boolean);
        return new Set(values).size===values.length && offers.every(o=>values.includes(o.category));
    }''')
    groups=page.locator('#categoryList summary')
    groups.first.click()
    groups.last.click()
    assert page.locator('#categoryList details[open]').count()==1
    page.fill('#categoryQuery','zzzzzz')
    assert page.locator('#categoryList [role=status]').is_visible()
    page.fill('#categoryQuery','tecnologia')
    page.click('#categoryList [data-category="Tecnología"]')
    assert page.evaluate("state.category==='Tecnología' && state.limit===15")
    assert page.locator('#categorySheet[open]').count()==0
    page.click('.pure-category-toggle')
    page.keyboard.press('Escape')
    assert page.evaluate("state.category==='Tecnología'")
    page.click('.categoryClear')
    assert page.evaluate("state.category===''")
    page.locator('#sm69Query').fill('La Fête')
    page.locator('#sm69Form button[type=submit]').click()
    assert 'La Fête' in page.locator('#sm69Results').inner_text()
    # Bank selection is shared by home and calendar. Wallet stays in the tab bar.
    shortcuts=page.get_by_role('navigation',name='Accesos rápidos de Inicio',exact=True)
    assert page.get_by_role('button',name='Mis tarjetas',exact=True).count()==0
    page.locator('#quickBank').select_option('Banco de Chile')
    assert page.input_value('#bankFilter')=='Banco de Chile'
    shortcuts.get_by_role('button',name='Calendario',exact=True).click()
    assert page.input_value('#quickBank')=='Banco de Chile'
    tickets=page.locator('#calendarCoupons .sgCoupon')
    def day_count():
     return int(page.locator('.calendar [aria-pressed=true]').get_attribute('aria-label').split(', ')[-1].split()[0])
    assert day_count()>15 and tickets.count()==15
    assert all('Banco de Chile' in t for t in tickets.all_inner_texts())
    page.locator('[data-action=more]').click()
    assert tickets.count()==min(day_count(),30)
    page.locator('[data-day="2026-12-15"]').click()
    assert tickets.count()==min(day_count(),15)
    assert page.locator('#calendarCoupons .offerart').count()==0
    page.locator('#quickBank').select_option('Bci')
    assert tickets.count()>0 and all('Bci' in t for t in tickets.all_inner_texts())
    page.locator('#navMobile [data-page=home]').click()
    assert page.input_value('#quickBank')=='Bci'
    page.select_option('#quickBank','')
    page.locator('#navMobile [data-page=cards]').click()
    assert page.locator('#view').get_attribute('data-screen')=='cards'
    assert page.locator('#cards69Form').is_visible()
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
    assert page.locator('#deliveryTool').evaluate('d=>d.open')
    page.locator('#pharmacyTool summary').first.click()
    page.locator('#ph69original').fill('20000')
    page.locator('#ph69prior').fill('4000')
    page.locator('#ph69rate').fill('25')
    page.locator('#ph69minimum').fill('0')
    page.locator('#ph69minimumBase').select_option('original')
    page.locator('#ph69capMode').select_option('confirmed')
    page.locator('#ph69cap').fill('3000')
    page.locator('#ph69confirm').check()
    page.locator('#pharmacy69Form button[type=submit]').click()
    assert '1.000' in page.locator('#ph69result').inner_text()
    assert '15.000' in page.locator('#ph69result').inner_text()
    page.locator('#ph69kind').select_option('additional')
    assert not page.locator('#ph69confirm').is_checked()
    page.locator('#ph69cap').fill('10000')
    page.locator('#ph69confirm').check()
    page.locator('#pharmacy69Form button[type=submit]').click()
    assert '12.000' in page.locator('#ph69result').inner_text()
    page.locator('#marketTool summary').first.click()
    page.locator('#mk69Aeligible').fill('30000')
    page.locator('#mk69Afees').fill('3000')
    page.locator('#mk69Akind').select_option('percent')
    page.locator('#mk69Arate').fill('30')
    page.locator('#mk69Aminimum').fill('0')
    page.locator('#mk69AcapMode').select_option('confirmed')
    page.locator('#mk69Acap').fill('5000')
    page.locator('#mk69Beligible').fill('26000')
    page.locator('#mk69Bfees').fill('0')
    page.locator('#mk69Aconfirm').check()
    page.locator('#mk69Bconfirm').check()
    page.locator('#mk69same').check()
    page.locator('#market69Form button[type=submit]').click()
    assert '28.000' in page.locator('#mk69result').inner_text()
    assert '26.000' in page.locator('#mk69result').inner_text()
    assert 'Compra B cuesta' in page.locator('#mk69result').inner_text()
    page.locator('#mk69Afees').fill('0')
    assert not page.locator('#mk69Aconfirm').is_checked()
    assert not page.locator('#mk69same').is_checked()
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
    page.locator('#sm69Query').fill('Bravo Cabrera')
    page.locator('#sm69Day').fill('2026-12-15')
    page.locator('#sm69Form button[type=submit]').click()
    assert 'Bravo Cabrera' in page.locator('#sm69Results').inner_text()
    page.locator('#sm69Query').fill('La Calesa')
    page.locator('#sm69Form button[type=submit]').click()
    assert 'Sin coincidencias' in page.locator('#sm69Results').inner_text()
    page.locator('#sm69Day').fill('2026-12-16')
    page.locator('#sm69Form button[type=submit]').click()
    assert 'La Calesa Valdivia' in page.locator('#sm69Results').inner_text()
    page.locator('#sm69Query').fill('Machalí')
    page.locator('#sm69Day').fill('2026-12-16')
    page.locator('#sm69Form button[type=submit]').click()
    assert 'Machalí' in page.locator('#sm69Results').inner_text()
    page.locator('#sm69Day').fill('2026-12-15')
    page.locator('#sm69Form button[type=submit]').click()
    assert 'Sin coincidencias' in page.locator('#sm69Results').inner_text()
    page.locator('#sm69Day').fill('2026-12-16')
    page.locator('#sm69Query').fill('Mulata')
    page.locator('#sm69Day').fill('2026-12-15')
    page.locator('#sm69Form button[type=submit]').click()
    assert 'Mulata' in page.locator('#sm69Results').inner_text()
    assert 'por mesa' in page.locator('#sm69Results').inner_text()
    page.locator('#sm69Query').fill('Las Condes')
    page.locator('#sm69Form button[type=submit]').click()
    assert 'Don Teo' in page.locator('#sm69Results').inner_text()
    page.locator('#sm69Query').fill('Adidas')
    page.locator('#sm69Day').fill('2026-12-16')
    page.locator('#sm69Channel').select_option('online')
    page.locator('#sm69Form button[type=submit]').click()
    assert '30% adicional' in page.locator('#sm69Results').inner_text()
    page.locator('[data-sm69-sim="chile69-adidas-dto"]').click()
    assert page.locator('#sd69kind').input_value()=='additional'
    assert page.locator('#sd69rate').input_value()=='30'
    assert page.locator('#sd69capMode').input_value()=='unknown'
    assert page.locator('#sd69minimum').input_value()==''
    assert not page.locator('#sd69confirm').is_checked()
    page.evaluate("go('home')")
    page.locator('#sm69Day').fill('2026-12-16')
    page.locator('#sm69Query').fill('La Cevichería')
    page.locator('#sm69Day').fill('2026-12-16')
    page.locator('#sm69Form button[type=submit]').click()
    assert 'Sin coincidencias' in page.locator('#sm69Results').inner_text()
    page.locator('#sm69Day').fill('2026-12-17')
    page.locator('#sm69Form button[type=submit]').click()
    assert 'La Cevichería' in page.locator('#sm69Results').inner_text()
    assert '15%' in page.locator('#sm69Results').inner_text()
    page.locator('#sm69Day').fill('2026-12-16')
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
    # Estimates are transient until the actual amounts are confirmed.
    assert page.evaluate("Ahorro.current()")==0
    page.locator('#sd69result button').click()
    assert page.input_value('#ahPaid')=='24000'
    assert page.input_value('#ahAmount')=='6000'
    page.fill('#ahAmount','5000')
    page.select_option('#ahCategory','Súper')
    page.click('#ahForm button.primary')
    assert page.evaluate("Ahorro.current()")==5000
    assert '1.000 menos' in page.inner_text('#ahPanel')
    page.click('.ahGroup [data-ah="budget"]')
    page.fill('#ahLimit','20000')
    page.click('[data-ah-form="budget"] button.primary')
    assert 'Exceso de $4.000' in page.inner_text('#ahPanel')
    page.click('[data-ah="prev"]')
    assert not page.locator('.ahGroup').count()
    page.click('[data-ah="next"]')
    assert page.locator('.ahGroup progress').count()==1
    page.evaluate("go('account')")
    page.click('#finSummary summary')
    assert '24.000' in page.inner_text('.finTotals')
    assert '5.000' in page.inner_text('.finTotals')
    page.click('[data-ah="income"]')
    page.fill('#finName','Sueldo')
    page.fill('#finAmount','100000')
    page.click('[data-ah-form="income"] button.primary')
    assert '76.000' in page.inner_text('.finHero')
    page.click('[data-ah="expense"]')
    page.fill('#ahName','Transporte')
    page.fill('#ahPaid','6000')
    page.click('#ahForm button.primary')
    assert '70.000' in page.inner_text('.finHero')
    assert page.locator('.finPlot button').count()==6
    page.click('.finPlot button:nth-child(5)')
    assert 'noviembre' in page.inner_text('.finMonth')
    assert '$0' in page.inner_text('.finHero')
    page.click('.finMonth button:last-child')
    assert '70.000' in page.inner_text('.finHero')
    page.click('#finData details summary')
    page.once('dialog',lambda d:d.accept())
    page.click('[data-ah="removeIncome"]')
    assert '30.000' in page.inner_text('.finHero')
    assert page.evaluate("load('ahorro-v1',{}).incomes[0].deletedAt")
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')

    # Synthetic bank statement. No file or form submission to an external server.
    fixture={'name':'demo.csv','mimeType':'text/csv','buffer':('Fecha;Glosa;Cargos;Abonos\n01/12/2026;Sueldo;;50000\n02/12/2026;Jumbo;2000;\n03/12/2026;Transferencia propia;1000;').encode()}
    for attempt in range(2):
        page.click('[data-ah="statement"]')
        page.set_input_files('#statementFile',fixture)
        page.check('#statementUpload input[type=checkbox]')
        page.click('#statementUpload button.primary')
        page.wait_for_selector('#statementReview')
        assert page.locator('.stmtRow').count()==3
        assert not page.locator('.stmtRow input').last.is_checked()
        if attempt==0:
            assert '2 seleccionados' in page.inner_text('#statementTotals')
            assert page.evaluate("load('ahorro-v1',{}).entries.length")==2
            page.click('#statementCommit')
            assert '18.000' in page.inner_text('.finHero')
        else:
            assert page.is_disabled('#statementCommit')
            page.click('#detail .close')
    page.locator('#finData details').filter(has_text='Cartolas importadas').locator('summary').click()
    page.once('dialog',lambda d:d.accept())
    page.click('[data-ah="undoStatement"]')
    assert '30.000' in page.inner_text('.finHero')
    page.evaluate("window.testOffer=offers.find(o=>eligible(o)&&applies(o,today())&&!o.day_unknown59&&!disputed693(o)&&o.checked<=today()&&o.checked>=add(today(),-7));fav.add(testOffer.id);go('favorites')")
    assert page.locator('#results .sgCoupon').count()>0
    assert page.locator('#results .offer').count()==0
    assert page.locator('#results .sgSave').first.get_attribute('aria-pressed')=='true'
    page.click('[data-ah="plan"]')
    page.fill('#planName','Compra del mes')
    page.locator('#planChoices input').first.check()
    page.click('[data-ah-form="plan"] button.primary')
    page.click('.ahGroup summary')
    page.click('[data-ah="sharePlan"]')
    summary=page.input_value('#ahText')
    assert 'Compra del mes' in summary and 'https://' in summary and '24.000' not in summary
    page.click('#detail .close')
    page.evaluate('detail(testOffer.id)')
    page.click('[data-ah="report"]')
    page.select_option('#ahReason','Tope')
    page.click('[data-ah-form="report"] button.primary')
    assert 'Tope' in page.input_value('#ahText')
    page.click('#detail .close')
    page.evaluate("go('cards')")
    page.locator('[data-remove-card69="0"]').click()
    assert 'No has configurado tarjetas' in page.locator('body').inner_text()
    page.evaluate("accountSwitch60('isolated-test',false);go('savings')")
    assert page.evaluate("Ahorro.current()")==0
    page.evaluate("accountSwitch60('',false);go('savings')")
    assert page.evaluate("Ahorro.current()")==5000
    assert not errors,errors
    ctx.close()
    # Use an independent guest session for the regional verification window.
    ctx=browser.new_context(**{**pw.devices['iPhone 13'],'timezone_id':'America/Santiago'},service_workers='block')
    ctx.route('**/*',route)
    page=ctx.new_page()
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.clock.install(time=dt.datetime(2026,12,19,15,tzinfo=dt.timezone.utc))
    page.goto(origin,wait_until='domcontentloaded')
    page.wait_for_function("syncMode==='live' && offers.some(o=>o.id==='reg70-0cf7a62150401b')")
    page.locator('#search').fill('Aníbal Pinto 308')
    page.locator('#results [data-detail="reg70-0cf7a62150401b"]').click()
    detail=page.locator('#detail[open]').inner_text()
    assert 'Los Lagos' in detail and 'Aníbal Pinto 308, Ancud' in detail
    assert 'copago' in detail and 'Coopeuch' in detail
    assert not errors,errors
    ctx.close();browser.close()
    print('WebKit móvil: carga, cartera, Smart Match, simulación, eliminación local aprobadas')
  finally:server.shutdown();server.server_close()
if __name__=='__main__':main()
