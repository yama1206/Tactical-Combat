"""Check commander portrait loading and per-line expressions in the browser."""
from pathlib import Path
from tempfile import gettempdir

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
FACES = ('normal', 'smile', 'serious', 'skill', 'victory', 'defeat')

with sync_playwright() as p:
    browser = p.chromium.launch(channel='msedge', headless=True)
    for width, height, touch in [(1440, 900, False), (390, 844, True), (844, 390, True)]:
        page = browser.new_page(viewport={'width': width, 'height': height}, has_touch=touch)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto((ROOT / 'index.html').as_uri())
        ids = page.evaluate('SHOGUN_IDS')
        present = {i for i in ids if (ROOT / 'assets/commanders' / i).is_dir()}
        assert len(ids) == 12 and present == set(ids)
        assert len(list((ROOT / 'assets/commanders').glob('*/*.png'))) == 72
        for i in present:
            for face in FACES:
                with Image.open(ROOT / 'assets/commanders' / i / (face + '.png')) as im:
                    assert im.size == (512, 512) and im.mode == 'RGBA'
                    low, high = im.getchannel('A').getextrema()
                    assert low == 0 and high >= 250
        assert page.evaluate("""async ids => {
            const images = ids.flatMap(id => SG_FACES.map(face => {
                const img = new Image(); img.src = `assets/commanders/${id}/${face}.png?v=${VERSION}`; return img;
            }));
            await Promise.all(images.map(img => img.decode()));
            return images.every(img => img.naturalWidth === 512 && img.naturalHeight === 512);
        }""", sorted(present))
        page.evaluate("matchSetup('free');setupNext()")
        images = page.locator('.setupGenerals .sgportrait img')
        assert images.count() == 12
        images.evaluate_all("async a => { await Promise.allSettled(a.map(e => e.decode())) }")
        for i in ids:
            img = page.locator(f'.setupGenerals img[src*="/{i}/normal.png"]')
            assert img.count() == 1
            assert img.evaluate('e => e.naturalWidth === 512 && !e.hidden') == (i in present)
        assert page.locator('.setupGenerals button:disabled .sgportrait').first.evaluate(
            "e => getComputedStyle(e).filter === 'grayscale(1)'")
        page.screenshot(path=str(Path(gettempdir()) / f'tc-commanders-{width}x{height}.png'))
        page.evaluate("show(campDialogue(CAMP[3].after,'victory'))")
        assert page.locator('.sgdialog img').count() == 2
        assert 'klaus/serious.png' in page.locator('.sgdialog img').nth(0).get_attribute('src')
        smile = page.locator('.sgdialog img').nth(1)
        assert 'allen/smile.png' in smile.get_attribute('src')
        smile.evaluate('e => e.decode()')
        assert '[smile]' not in page.locator('#panel').inner_text()
        page.screenshot(path=str(Path(gettempdir()) / f'tc-dialogue-{width}x{height}.png'))
        page.evaluate("show(campDialogue(CAMP[2].after,'victory'))")
        emma = page.locator('#panel .sgdialog img').first
        assert 'binwan/smile.png' in emma.get_attribute('src')
        emma.evaluate('e => e.decode()')
        page.evaluate("localStorage.tcCampaign='4';campBrief(4)")
        assert 'sewayaki/serious.png' in page.locator('.sgdialog img').first.get_attribute('src')
        page.evaluate("campRestore();shog[0].id='sewayaki';show(resultHTML(true,[]))")
        assert 'sewayaki/victory.png' in page.locator('.sgdialog img').first.get_attribute('src')
        page.evaluate("show(resultHTML(false,[]))")
        assert 'sewayaki/defeat.png' in page.locator('.sgdialog img').first.get_attribute('src')
        assert page.evaluate("""() => {
            running=true;sgBannerPrev=[0,0];shog[0].n=1;
            sgBannerTick();running=false;
            return document.querySelector('#sgBanner img').getAttribute('src').includes('sewayaki/skill.png');
        }""")
        page.evaluate("show(SG_FACES.map(face=>sgDialogue('sewayaki',face,face)).join(''))")
        assert page.locator('#panel .sgdialog img').count() == 6
        page.locator('#panel .sgdialog img').evaluate_all('async a => { await Promise.all(a.map(e => e.decode())) }')
        assert page.locator('#panel .sgdialog img').evaluate_all('a => a.every(e => e.naturalWidth===512)')
        for face in FACES:
            assert page.locator(f'#panel .sgdialog img[src*="/{face}.png"]').count() == 1
        assert not errors, errors
        print(f'{width}x{height}: {len(present) * 6}/72 PNG, selection + dialogue PASS')
        page.close()
    browser.close()
    print('Missing original sheets:', ', '.join(sorted(set(ids)-present)) or 'none')
