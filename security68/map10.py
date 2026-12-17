"""Local iPhone map fixture with synthetic tile responses and simulated GPS."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
root='https://salego-beta-sandbox.example.workers.dev'
site=Path(__file__).resolve().parents[1]/'site'
def intercept(r):
 url=r.request.url
 if url.startswith('https://tile.openstreetmap.org/'):
  return r.fulfill(body='<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"></svg>',content_type='image/svg+xml')
 if not url.startswith(root+'/'):return r.abort()
 path=site/(url.split('?')[0][len(root)+1:] or 'index.html')
 if path.name=='index.html':
  meta='<meta name="beta-profile" content="'+'A'*43+'">'
  return r.fulfill(body=path.read_text().replace('<head>','<head>'+meta),content_type='text/html',headers={'Content-Security-Policy':policy,'Permissions-Policy':'geolocation=(self)'})
 if path.name=='version.json':return r.fulfill(json={'profile':'A'*43,'build':json.loads((site/'version.json').read_text())['build']})
 if path.is_file() and path.is_relative_to(site):return r.fulfill(path=path)
 return r.abort()
with sync_playwright() as pw:
 for b in [pw.chromium.launch(executable_path='/usr/bin/chromium'),pw.webkit.launch()]:
  policy="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:"+' https://tile.openstreetmap.org'+"; connect-src 'self'; worker-src 'none'"
  page=b.new_page(**pw.devices['iPhone 13'],geolocation={'latitude':-33.42,'longitude':-70.60},permissions=['geolocation'])
  page.set_default_timeout(9000)
  page.route('**/*',intercept)
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(root)
  page.wait_for_function("syncMode==='live'")
  page.evaluate("go('nearby')")
  page.locator('.leaflet-tile-loaded').first.wait_for()
  print(b.browser_type.name,page.locator('#nearList h3').first.inner_text(),page.locator('.leaflet-tile-loaded').count(),page.locator('.near-pin').count(),flush=True)
  page.locator('[data-near-locate]').click()
  page.wait_for_function('nearPos!==null')
  page.locator('[data-near-clearpos]').click()
  page.wait_for_function('nearPos===null')
  page.locator('.near-pin').first.click()
  page.locator('.leaflet-popup-content button').click()
  page.locator('#detail[open]').wait_for()
  assert not errors,errors
  page.close()
  b.close()
