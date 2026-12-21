"""Isolated guest visual checks. Never connects to production or external services."""
import datetime as dt
import os
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
from launch693 import Quiet, SITE

def check_badge(page):
    badge=page.locator('#detail[open] .deal')
    assert badge.is_visible()
    # Check computed colors after the cascade, including the dark theme.
    colors=badge.evaluate('e=>{const s=getComputedStyle(e);return [s.color,s.backgroundColor]}')
    assert colors==['rgb(23, 23, 25)','rgb(242, 211, 107)'],colors
    assert badge.evaluate('e=>e.scrollWidth<=e.clientWidth+1')

def run():
    out = Path(os.environ.get('RUNNER_TEMP', '/tmp'))/'salego-visual-preview'
    out.mkdir(exist_ok=True)
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(SITE))) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        origin=f'http://127.0.0.1:{server.server_port}/'
        with sync_playwright() as pw:
            browser=pw.webkit.launch()
            for name,size in [('mobile320',(320,760)),('iphone390',(390,844)),('mobile430',(430,932)),('desktop',(1280,900))]:
                context=browser.new_context(viewport={'width':size[0],'height':size[1]},is_mobile=size[0]<500,has_touch=size[0]<500,timezone_id='America/Santiago',service_workers='block')
                context.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin) and not r.request.url.endswith(('firebase-config.json','push-config.json')) else r.abort())
                page=context.new_page()
                page.set_default_timeout(10000)
                errors=[]
                page.on('pageerror',lambda e:errors.append(str(e)))
                page.clock.install(time=dt.datetime(2026,12,15,15,tzinfo=dt.timezone.utc))
                page.goto(origin,wait_until='domcontentloaded')
                page.wait_for_function("syncMode==='live' && offers.some(o=>o.id==='chile69-la-fete')")
                page.screenshot(path=out/f'{name}-dark.png',animations='disabled')
                assert page.locator('body').evaluate("e=>e.classList.contains('dark')")
                assert page.locator('#search').bounding_box()['y'] < size[1]
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
                assert page.locator('.brand-image:visible').first.evaluate('e=>e.complete && e.naturalWidth>0')
                assert page.locator('.pure-brand-line').inner_text()=='Ahorrar se siente bien.'
                assert not page.locator('#homeSpotlight').is_visible()
                assert page.locator('#results .sgCoupon').first.bounding_box()['y'] < size[1]*0.65
                page.locator('.moreDiscovery>summary').click()
                assert page.locator('#homeSpotlight img').evaluate('e=>e.complete && e.naturalWidth>0')
                assert page.locator('.pure-deal-link strong').count()>=2
                page.locator('.moreDiscovery>summary').click()
                page.evaluate('window.scrollTo(0,0)')
                if size[0]<900:
                    assert page.locator('#navMobile button').count()==5
                    page.locator('#navMoreMenu summary').click()
                    assert page.locator('#navMore [data-page=compare]').is_visible()
                    page.locator('#navMore [data-page=compare]').click()
                    assert page.locator('#view').get_attribute('data-screen')=='compare'
                    page.locator('#navMobile [data-page=home]').click()
                page.locator('#search').fill('La Fête')
                result=page.locator('#results [data-detail="chile69-la-fete"]')
                page.screenshot(path=out/f'{name}-search.png',animations='disabled')
                assert result.bounding_box()['y']-page.locator('#search').bounding_box()['y']<size[1]
                ticket=page.locator('#results .sgCoupon').filter(has=page.locator('[data-detail="chile69-la-fete"]'))
                assert ticket.locator('.sgStub strong').inner_text()=='20%'
                assert ticket.locator('.sgOpenDeal').bounding_box()['height']>=44
                assert ticket.locator('.sgSave').bounding_box()['width']>=44
                assert ticket.locator('.offerphoto').count()==0
                result.click()
                assert page.locator('#detail[open] [data-brand-open]').is_visible()
                assert page.locator('#detail[open] [data-source694]').is_visible()
                check_badge(page)
                assert 'Condiciones:' in page.locator('#detail').inner_text()
                page.screenshot(path=out/f'{name}-detail.png',animations='disabled')
                page.locator('#detail [data-action=close]').click()
                page.locator('#results [data-fav="chile69-la-fete"]').click()
                assert page.locator('#detail[open]').count()==0
                page.locator(('#navMobile' if size[0]<900 else '#navDesktop')+' [data-page=favorites]').click()
                assert page.locator('#results [data-fav="chile69-la-fete"]').get_attribute('aria-pressed')=='true'
                page.locator(('#navMobile' if size[0]<900 else '#navDesktop')+' [data-page=home]').click()
                page.locator('#search').fill('')
                page.locator('#theme').click()
                assert not page.locator('body').evaluate("e=>e.classList.contains('dark')")
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
                page.screenshot(path=out/f'{name}-light.png',animations='disabled')
                page.locator('#search').fill('La Fête')
                result.click()
                check_badge(page)
                page.locator('#detail [data-action=close]').click()
                page.locator('#search').fill('')
                coupons=page.locator('#results .sgCoupon [data-detail]')
                ids=lambda: coupons.evaluate_all('els=>els.map(e=>e.dataset.detail)')
                first=ids()
                assert len(first)==15
                shortcuts=page.locator('.pure-shortcuts > .btn')
                assert shortcuts.count()==2
                assert shortcuts.evaluate_all("els=>new Set(els.map(e=>e.offsetTop)).size===1")
                menu=page.locator('.pure-search [data-action=togglefilters]')
                options=page.locator('#exploreOptions')
                assert not options.is_visible()
                menu.click()
                assert options.locator('[data-page=nearby]').is_visible()
                assert options.locator('[data-action=ranking]').is_visible()
                menu.press('Escape')
                assert not options.is_visible()
                page.locator('#moreResults [data-action=more]').click()
                expanded=ids()
                assert expanded[:15]==first and len(set(expanded))==len(expanded)==30
                page.locator('#search').fill('la fete')
                page.locator('#search').fill('')
                assert ids()==first
                assert not errors,errors
                context.close()
                print(name,'OK',flush=True)
            browser.close()
        server.shutdown()
if __name__=='__main__': run()
