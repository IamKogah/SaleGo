"""Run with Python Playwright and WebKit installed. No external requests."""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

site = Path(__file__).resolve().parents[1] / "site"


def serve(route):
    url = urlparse(route.request.url)
    file = (site / (url.path.strip("/") or "index.html")).resolve()
    if url.hostname == "localhost" and file.is_relative_to(site) and file.is_file():
        route.fulfill(path=file)
    else:
        route.abort()


with sync_playwright() as playwright:
    browser = playwright.webkit.launch()
    page = browser.new_page(**playwright.devices["iPhone 13"])
    page.route("**/*", serve)
    page.goto("http://localhost/")
    page.evaluate("""() => {
        mine.clear();
        for (const bank of ['Santander','BancoEstado','Bci','Banco de Chile']) mine.add(bank);
        go('cards');
    }""")
    for width, height in [(320,568), (375,667), (390,844), (430,932), (844,390), (390,844)]:
        page.set_viewport_size({"width": width, "height": height})
        deck = page.locator(".sgDeck")
        sizes = deck.locator(".sgPlastic").evaluate_all(
            "cards => cards.map(c => [c.offsetWidth, c.offsetHeight])")
        expected = deck.bounding_box()["width"]
        assert len(sizes) == 4 and all(abs(w-expected)<1 and abs(h-w/1.64)<2 for w,h in sizes), sizes
        assert "Beneficios del banco" not in deck.inner_text()
    page.locator(".sgSlot").first.tap()
    assert page.locator(".sgOpen .sgPlastic").is_visible()
    assert "Beneficios del banco" not in page.locator("#sgWallet").inner_text()
    page.locator('[data-wallet="back"]').tap()
    assert page.locator(".sgSlot").count() == 4
    browser.close()
