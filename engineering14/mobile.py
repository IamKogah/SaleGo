"""Intercept the beta origin locally. No account, network or production access."""
import os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
import preview
from preview import ORIGIN, blocked, errors
AXE = Path(os.environ['AXE_PATH'])


def audit(page):
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert page.locator('.smart14 button').evaluate_all(
        'buttons=>buttons.every(b=>b.textContent.trim() && b.getBoundingClientRect().height>=44)')
    issues=page.evaluate("""async()=> (await axe.run({include:['.smart14', ...(document.querySelector('#smartDiscount69Form') ? ['#smartDiscount69Form'] : [])]},
      {runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}))
      .violations.map(v=>[v.id,v.nodes.map(n=>n.target),v.nodes[0].failureSummary])""")
    assert not issues, issues


def run(browser,width):
    preview.profile='A'*43
    context,p=preview.session(browser,width)
    context.add_init_script(path=AXE)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(5000)
    p.goto(ORIGIN)
    p.wait_for_function('offers.length>100')
    assert 'Ensayo local' in p.title()
    for dark in [False,True]:
        p.evaluate("v=>document.body.classList.toggle('dark',v)",dark)
        audit(p)
    p.locator('[data-smart14=dismiss]').focus()
    p.keyboard.press('Enter')
    assert p.evaluate("document.activeElement.id==='search'")
    p.reload()
    p.wait_for_function('offers.length>100')
    assert p.locator('.intro14').count()==0
    for screen in ['cards','calendar','favorites']:
        p.locator(f'.smart14 [data-page={screen}]').click()
        p.locator(f'#view[data-screen={screen}]').wait_for()
        p.evaluate("go('home')")
    p.locator('[data-smart14=preferences]').click()
    assert p.evaluate("document.activeElement.name==='enabled'")
    p.evaluate("""()=>{
      save('personal63',{...default63(),enabled:true,interests:['Gastronomía','<b>Test</b>']});
      ledger=[{id:'1',amount:2500,date:today()},{id:'1',amount:2500,date:today()},
        {id:'2',amount:500,date:'2020-01-01'},{id:'3',amount:700,date:'2099-12-01'}];
      go('home')
    }""")
    assert p.locator('[data-smart14=discover]').count()==1
    p.locator('[data-smart14=discover]').click()
    assert p.evaluate("state.category==='Gastronomía' && document.activeElement.id==='results'")
    assert p.evaluate('!profile63().push && !profile63().learn')
    p.locator('.smart14 [data-page=savings]').click()
    assert p.locator('.smart14 dd').all_text_contents()==['$2.500','$3.000']
    for dark in [False,True]:
        p.evaluate("v=>document.body.classList.toggle('dark',v)",dark)
        audit(p)
    p.locator('[data-smart14=ledger]').click()
    assert p.evaluate("document.activeElement.id==='ledgerName'")
    preview.profile='B'*43
    p.reload()
    p.locator('.intro14').wait_for()
    assert not p.locator('[data-smart14=discover]').count()
    assert not blocked and not errors,(blocked,errors)
    context.close()
    print(browser.browser_type.name,width,'PASS',flush=True)


if __name__=='__main__':
    with sync_playwright() as pw:
        for name in sys.argv[1:] or ['chromium','webkit']:
            browser=getattr(pw,name).launch(**({'executable_path':'/usr/bin/chromium'} if name=='chromium' else {'executable_path':pw.webkit.executable_path}))
            for width in [320,390]:
                run(browser,width)
            browser.close()
