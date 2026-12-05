"""Campaign atlas UI & save progression. Requires Python Playwright and Edge."""
from pathlib import Path
from tempfile import gettempdir
from playwright.sync_api import sync_playwright

URI = (Path(__file__).resolve().parents[1] / "index.html").as_uri()

with sync_playwright() as p:
    browser = p.chromium.launch(channel="msedge", headless=True)
    for width, height, touch in [(1440, 900, False), (390, 844, True), (844, 390, True)]:
        page = browser.new_page(viewport={"width": width, "height": height}, has_touch=touch)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(URI)
        page.evaluate("localStorage.removeItem('tcCampaign'); localStorage.removeItem('tcCampaignClears')")
        page.get_by_role("button", name="キャンペーン", exact=True).click()
        page.locator(".campTerrain").evaluate("e => e.decode()")
        assert page.locator(".campPin").count() == 1
        assert page.locator(".campChapter:disabled").count() == 5
        assert page.locator(".campPin.selected").get_attribute("aria-label").startswith("1-1")
        assert page.locator(".camproute line").count() == 0
        page.evaluate("campSelect(23)")
        assert page.locator(".campPin.selected").get_attribute("aria-label").startswith("1-1")
        page.evaluate("campRecord(0); campRecord(1); campRecord(2); campMenu()")
        assert page.locator(".campPin").count() == 4
        assert page.locator(".campPin.won").count() == 3
        assert page.locator(".campPin.next").count() == 1
        assert page.locator(".campPin.selected").get_attribute("aria-label").startswith("1-4")
        assert page.locator(".camproute line").count() == 3
        page.screenshot(path=str(Path(gettempdir()) / f"tc-campaign-{width}x{height}.png"))
        page.locator(".campPin.won").first.click()
        assert page.locator(".campPin.selected").get_attribute("aria-label").startswith("1-1")
        page.get_by_role("button", name="作戦詳細").click()
        assert page.evaluate("camp.i") == 0
        assert page.locator("#panel select").count() == 1
        page.get_by_role("button", name="戻る", exact=True).click()
        page.evaluate("campRecord(3); campMenu()")
        assert page.locator(".campChapter:disabled").count() == 4
        assert page.locator(".campPin").count() == 5
        page.locator(".campChapter").first.click()
        assert page.locator(".campPin.selected").get_attribute("aria-label").startswith("1-4")
        page.locator(".campChapter").nth(1).click()
        assert page.locator(".campPin.selected").get_attribute("aria-label").startswith("2-1")
        page.get_by_role("button", name="出撃", exact=True).click()
        assert page.evaluate("camp.i === 4 && uiScreen === '編成'")
        page.evaluate("campMenu(); campRecord(4); campMenu()")
        page.reload()
        page.get_by_role("button", name="キャンペーン", exact=True).click()
        assert page.locator(".campPin").count() == 6
        page.evaluate("for(let i=5;i<24;i++)campRecord(i);campMenu()")
        assert page.locator(".campPin.won").count() == 24
        assert page.locator(".campPin.next").count() == 0
        assert page.locator(".campChapter:disabled").count() == 0
        assert page.locator(".campHeader button").is_visible()
        page.evaluate("panelBack(uiItems([panel]))")
        assert page.get_by_role("button", name="キャンペーン", exact=True).is_visible()
        assert not errors, errors
        print(f"PASS {width}x{height} touch={touch}")
        page.close()
    browser.close()
