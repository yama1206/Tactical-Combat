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
        assert page.locator("#panel .menuFront").count() == 1
        page.screenshot(path=str(Path(gettempdir()) / f"tc-title-{width}x{height}.png"))
        page.get_by_role("button", name="設定", exact=True).click()
        assert page.locator("#panel h1, #panel h2").first.inner_text() == "設定"
        page.evaluate("menu()")
        page.get_by_role("button", name="キャンペーン", exact=True).click()
        page.locator(".campTerrain").evaluate("e => e.decode()")
        assert page.locator(".campPin").count() == 1
        assert page.locator(".campChapter:disabled").count() == 5
        assert page.locator(".campPin.selected").get_attribute("aria-label").startswith("1-1")
        assert "国境の平原" in page.locator(".campMission small").inner_text()
        assert page.evaluate(r"""() => {
          const path = document.querySelector('.campBorder');
          const coordinates = Array.from(path.getAttribute('d').matchAll(/[\d.]+/g), m => Number(m[0]));
          const vertices = coordinates.filter((_, i) => i % 2 === 0).map((x, i) => [x,coordinates[i*2+1]]);
          return CAMP_POS.slice(0,2).every(([x,y]) => vertices.some(([bx,by]) => x===bx&&y===by));
        }""")
        assert page.evaluate("""() => {
          const map = document.querySelector('.campmap').getBoundingClientRect();
          const head = document.querySelector('.campPin .pinHead').getBoundingClientRect();
          const [x,y] = CAMP_POS[0];
          return Math.abs(head.x+head.width/2-(map.x+map.width*x/100))<1 &&
                 Math.abs(head.bottom-(map.y+map.height*y/100))<1;
        }""")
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
        page.screenshot(path=str(Path(gettempdir()) / f"tc-formation-{width}x{height}.png"))
        page.locator("#panel .units button:not(:disabled)").first.click()
        page.get_by_role("button", name="出撃開始", exact=True).click()
        assert page.evaluate("running && panel.style.display === 'none'")
        page.screenshot(path=str(Path(gettempdir()) / f"tc-hud-{width}x{height}.png"))
        page.get_by_role("button", name="生産", exact=True).click()
        assert page.locator("#panel").is_visible()
        page.evaluate("campMenu(); campRecord(4); campMenu()")
        page.reload()
        page.get_by_role("button", name="キャンペーン", exact=True).click()
        assert page.locator(".campPin").count() == 6
        page.evaluate("for(let i=5;i<24;i++)campRecord(i);campMenu()")
        assert page.locator(".campPin.won").count() == 24
        assert page.evaluate("CAMP_SITES.length === CAMP.length && new Set(CAMP_SITES.map(s => s[0].join(','))).size === 24")
        assert page.locator(".campPin.next").count() == 0
        assert page.locator(".campChapter:disabled").count() == 0
        page.screenshot(path=str(Path(gettempdir()) / f"tc-atlas-all-{width}x{height}.png"))
        assert page.locator(".campHeader button").is_visible()
        page.evaluate("panelBack(uiItems([panel]))")
        assert page.get_by_role("button", name="キャンペーン", exact=True).is_visible()
        assert not errors, errors
        print(f"PASS {width}x{height} touch={touch}")
        page.close()
    browser.close()
