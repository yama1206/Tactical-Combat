"""Check the illustrated map selector in the three setup modes."""
from pathlib import Path
from tempfile import gettempdir
from playwright.sync_api import sync_playwright

URI = (Path(__file__).resolve().parents[1] / "index.html").as_uri()

with sync_playwright() as p:
    browser = p.chromium.launch(channel="msedge", headless=True)
    for width, height, touch in [(1440, 900, False), (390, 844, True), (844, 390, True)]:
        pg = browser.new_page(viewport={"width": width, "height": height}, has_touch=touch)
        errors = []
        pg.on("pageerror", lambda e: errors.append(str(e)))
        pg.goto(URI)
        pg.get_by_role("button", name="フリーバトル", exact=True).click()
        names = pg.evaluate("MAP_NAMES")
        assert len(names) == 9
        assert pg.locator(".mapCards button").count() == 9
        assert pg.evaluate("uiItems([panel]).filter(e=>e.matches('.mapCard')).length") == 9
        urls = []
        for name in names:
            pg.locator(f".mapCard[onclick=\"pickMap('{name}')\"]").click()
            assert pg.evaluate("cfg.map") == name
            assert pg.locator(".mapCard.on").count() == 1
            assert pg.locator(".mapCard.on").get_attribute("aria-pressed") == "true"
            assert pg.locator(".mapIntro strong").inner_text() == name
            hero = pg.locator(".mapHero")
            hero.evaluate("e => e.decode()")
            assert hero.evaluate("e => e.naturalWidth === 510 && e.naturalHeight === 320")
            assert not pg.locator("#mapPlan").is_visible()
            urls.append(hero.get_attribute("src"))
        assert len(set(urls)) == 9
        pg.locator(".mapCard").first.click()
        pg.locator(".mapHero").evaluate("e => e.decode()")
        pg.locator(".mapCard img").evaluate_all("async a => { for (const e of a) { e.loading='eager'; await e.decode(); } }")
        pg.locator(".mapHero").scroll_into_view_if_needed()
        pg.screenshot(path=str(Path(gettempdir()) / f"tc-map-art-{width}x{height}.png"))
        pg.get_by_role("button", name="配置図を見る").click()
        assert pg.locator("#mapPlan").is_visible()
        assert pg.locator("#mapPlan img").get_attribute("src").startswith("data:image/png")
        pg.get_by_role("button", name="配置図を閉じる").click()
        assert not pg.locator("#mapPlan").is_visible()
        pg.evaluate("matchSetup('train')")
        assert pg.locator(".mapCard").count() == 9
        pg.evaluate("setupNext();setupNext()")
        assert pg.locator(".setupTraining").is_visible()
        assert pg.locator(".diff").count() == 0
        pg.evaluate("matchSetup('host')")
        pg.locator(".mapCard").last.click()
        assert pg.evaluate("cfg.map") == names[-1]
        assert pg.evaluate("""() => {
          const original=netHost;let calls=0;netHost=()=>calls++;
          try {setupNext();setupNext();if(calls!==0)return false;setupNext();return calls===1}
          finally {netHost=original}
        }""")
        pg.evaluate("matchSetup('free')")
        assert pg.locator(".mapCard.on").inner_text().startswith(names[-1])
        assert pg.locator(".setupSteps .current").inner_text() == "1. マップ"
        assert pg.locator(".sgpick").count() == 0
        assert pg.locator(".mapHero").evaluate("e => e.getBoundingClientRect().width") <= 116
        assert pg.locator(".setupNav").is_visible()
        assert pg.locator(".setupMain").evaluate("e => e.scrollHeight <= e.clientHeight + 1")
        pg.get_by_role("button", name="次へ（将軍）").click()
        assert pg.locator(".setupSteps .current").inner_text() == "2. 将軍"
        assert pg.locator(".mapCard").count() == 0
        pg.locator(".setupGenerals button[onclick=\"setOpt('shogun','binwan')\"]").click()
        assert pg.evaluate("cfg.shogun") == "binwan"
        pg.locator(".sgSides button[onclick=\"setupSgChooseSide('foeShogun')\"]").click()
        pg.locator(".setupGenerals button[onclick=\"setOpt('foeShogun','allen')\"]").click()
        assert pg.evaluate("cfg.foeShogun") == "allen"
        assert pg.locator(".setupMain").evaluate("e => e.scrollHeight <= e.clientHeight + 1")
        pg.screenshot(path=str(Path(gettempdir()) / f"tc-setup-general-{width}x{height}.png"))
        pg.get_by_role("button", name="次へ（設定）").click()
        assert pg.locator(".setupSteps .current").inner_text() == "3. 設定"
        assert pg.locator(".sgpick").count() == 0
        assert pg.evaluate("""() => {
          const buttons=Array(17).fill(false),axes=[0,0,0,0];
          const query=k=>panel.querySelector(`.setupRule select[onchange*="'${k}'"]`);
          const press=k=>{prev=buttons.slice();const b=buttons.slice();b[k]=true;padUI(.5,axes,b,uiItems([panel]),panelBack);prev=b;padUI(.5,axes,buttons,uiItems([panel]),panelBack);prev=buttons.slice()};
          const initial=cfg.funds, income=cfg.income;
          padFocus(query('funds'));press(15);
          if(padF!==query('income')||cfg.funds!==initial||cfg.income!==income)return false;
          press(14);if(padF!==query('funds')||cfg.income!==income)return false;
          press(0);if(!padF.classList.contains('padEditing'))return false;
          press(15);if(cfg.funds!==initial||padF.value===String(initial))return false;
          press(1);if(setupStep!==2||cfg.funds!==initial||padF.value!==String(initial)||padRuleEdit)return false;
          press(0);press(15);const value=+padF.value;press(0);
          if(cfg.funds!==value||padRuleEdit||padF!==query('funds'))return false;
          padFocus(query('income'));press(0);press(15);const nextIncome=+padF.value;press(0);
          if(cfg.income!==nextIncome||padF!==query('income')||padRuleEdit)return false;
          for(const k of ['interval','cap','repair']){
            const original=cfg[k];padFocus(query(k));press(0);press(15);
            if(cfg[k]!==original||!padRuleEdit)return false;
            press(1);if(cfg[k]!==original||padRuleEdit||setupStep!==2)return false;
          }
          setOpt('funds',initial);setOpt('income',income);
          return true;
        }"""), 'rule selects must enter edit mode before changing values'
        assert pg.evaluate("""() => {
          document.body.classList.add('pad');padFocus(panel.querySelector('.setupRule select'));
          const main=panel.querySelector('.setupMain'),fits=main.scrollHeight<=main.clientHeight+1;
          document.body.classList.remove('pad');return fits;
        }"""), 'gamepad rule hint must fit'
        pg.locator(".setupRule select").first.select_option("20000")
        assert pg.evaluate("cfg.funds") == 20000
        assert pg.locator(".setupMain").evaluate("e => e.scrollHeight <= e.clientHeight + 1")
        pg.screenshot(path=str(Path(gettempdir()) / f"tc-setup-rules-{width}x{height}.png"))
        pg.get_by_role("button", name="戻る", exact=True).click()
        assert pg.locator(".setupSteps .current").inner_text() == "2. 将軍"
        pg.get_by_role("button", name="戻る", exact=True).click()
        assert pg.locator(".mapCard.on").inner_text().startswith(names[-1])
        pg.get_by_role("button", name="次へ（将軍）").click()
        pg.get_by_role("button", name="次へ（設定）").click()
        assert pg.locator(".setupRule select").first.input_value() == "20000"
        pg.get_by_role("button", name="次へ（編成）").click()
        assert pg.evaluate("uiScreen === '編成'")
        pg.get_by_role("button", name="戻る", exact=True).click()
        assert pg.locator(".setupSteps .current").inner_text() == "3. 設定"
        assert pg.evaluate("""() => {
          matchSetup('free');
          const buttons=Array(17).fill(false),press=buttons.slice();press[0]=true;
          const steps=[0,1,2];
          for(const s of steps){
            if(setupStep!==s)return false;
            const next=uiItems([panel]).find(e=>e.classList.contains('setupAdvance'));
            if(!next)return false;
            prev=buttons.slice();padFocus(next);
            padUI(0,[0,0,0,0],press,uiItems([panel]),panelBack);
          }
          return uiScreen==='編成';
        }""")
        assert not errors, errors
        print(f"PASS {width}x{height} touch={touch}")
        pg.close()
    browser.close()
