"""Run locally after building. Set REAP_URL and CHROME to override defaults."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    url=os.environ.get('REAP_URL','http://127.0.0.1:8199/')
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROME'))
    ctx=browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    page=ctx.new_page()
    page.set_default_timeout(9000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    ev=page.evaluate
    tap=page.tap
    wait=page.wait_for_selector
    def jump(q,n):
        tap('#coreFind')
        page.fill('#coreForm input',str(q))
        page.press('#coreForm input','Enter')
        wait(f'[data-num="{n}"] .coreMeaning')
        page.wait_for_timeout(170)
        offset=ev(f"""document.querySelector('[data-num="{n}"]').getBoundingClientRect().top-coreList.getBoundingClientRect().top""")
        assert abs(offset)<=2,(q,n,offset)
    def fits():
        assert ev("""[document.documentElement,coreList,...document.querySelectorAll('.coreMeaning, .coreGroup h2, .coreTools, #tabs')].every(el=>el.scrollWidth<=el.clientWidth+1)""")
    page.goto(url)
    tap('#coreTab')
    wait('.coreMeaning')
    assert page.locator('[data-num="1"] .coreMeaning').count()==13
    assert 'かみ合う' in page.inner_text('.coreImage')
    assert '双方の希望をすり合わせる' in page.inner_text('#coreList')
    assert not ev("performance.getEntriesByType('resource').some(e=>e.name.includes('/source/examples/'))")
    tap('#coreGloss')
    assert not page.is_visible('.coreAnswer strong')
    tap('.coreMeaning')
    wait('.coreExamples:not([hidden]) [lang=ja]')
    assert 'agreed' in page.inner_text('.coreExamples')
    assert page.locator('.coreAnswer strong:visible').count()==1
    tap('.coreMeaning')
    assert not page.is_visible('.coreExamples')
    tap('#coreGloss')
    # Opening an example at the lower edge must make the answer readable.
    tap('[data-num="1"] .coreLine:last-child .coreMeaning')
    wait('.coreExamples:not([hidden]) [lang=ja]')
    assert ev("document.querySelector('.coreExamples:not([hidden])').getBoundingClientRect().bottom<=innerHeight+1")
    jump('tip',4)
    assert page.locator('[data-num="4"] .coreGroup').count()==3
    tap('[data-num="4"] .coreMeaning')
    wait('.coreExamples [lang=en]')
    y=ev('coreList.scrollTop')
    # Tap the visible sticky heading without locator auto-scroll.
    rect=page.locator('[data-num="4"] .coreHead').first.bounding_box()
    page.touchscreen.tap(rect['x']+40,rect['y']+20)
    wait('#related[data-ready]')
    assert page.inner_text('h1')=='tip'
    tap('#return')
    wait('.coreExamples [lang=en]')
    assert abs(y-ev('coreList.scrollTop'))<2
    jump('0003',3)
    tap('[data-num="3"] .coreMeaning')
    wait('.coreExamples [lang=en]')
    assert page.locator('.coreExamples [lang=en]:visible').count()==2
    jump(41,41)
    assert 'The boat manages' not in page.inner_text('#coreList')
    for n in [1449,1999,2146,2178]:
        jump(n,n)
        term=page.inner_text(f'[data-num="{n}"] .coreHead [lang=en]')
        tap(f'[data-num="{n}"] .coreHead')
        wait('#related[data-ready]')
        assert page.inner_text('h1')==term
        tap('#coreTab')
    jump(2300,2300)
    tap('[data-volume=basic]')
    wait('[data-num="1"]')
    jump('run',172)
    assert page.locator('[data-num="172"] .coreMeaning').count()==153
    for width in (320,360,768,1080,390):
        page.set_viewport_size({'width':width,'height':740})
        page.wait_for_timeout(160)
        fits()
    jump('716',716)
    tap('[data-volume=main]')
    wait('[data-num="2300"]')
    jump(1,1)
    for direction in [1,-1]:
        for i in range(15):
            ev('coreList.scrollTop='+('coreList.scrollHeight' if direction==1 else '0'))
            page.wait_for_timeout(85)
        ids=ev("[...document.querySelectorAll('.coreWord')].map(e=>+e.dataset.num)")
        assert ids==list(range(ids[0],ids[-1]+1)) and len(ids)<=32,ids
        if direction==1:assert ids[-1]>32,ids
        else:assert ids[0]==1,ids
    print('Navigation, keys, viewport widths, sliding window passed')
    jump('agree',1)
    tap('#quizTab')
    tap('#wordKind')
    tap('#wordOptions button[type=submit]')
    wait('.wordPrompt')
    q=page.inner_text('.wordPrompt')
    tap('#coreTab')
    assert not page.is_visible('#configure')
    tap('#quizTab')
    assert page.inner_text('.wordPrompt')==q
    assert ev('configure.getBoundingClientRect().left>=quizTab.getBoundingClientRect().right')
    tap('#configure')
    tap('#coreTab')
    tap('#coreGloss')
    tap('.coreMeaning')
    wait('.coreExamples [lang=en]')
    page.evaluate("""async()=>{
      await navigator.serviceWorker.ready;
      const k=(await caches.keys()).find(k=>k.startsWith('reap-reader:')&&!k.endsWith('home'));
      const cache=await caches.open(k);
      const used=performance.getEntriesByType('resource').map(e=>e.name).filter(u=>u.includes('/source/core/main/0001')||u.includes('/source/examples/main/0001'));
      await cache.addAll([...new Set(used)]);
    }""")
    ctx.set_offline(True)
    page.reload()
    wait('[data-num="1"] .coreMeaning')
    assert not page.is_visible('.coreAnswer strong')
    tap('.coreMeaning')
    wait('.coreExamples [lang=en]')
    assert 'agreed' in page.inner_text('.coreExamples')
    tap('#coreFind')
    page.fill('#coreForm input','878')
    page.press('#coreForm input','Enter')
    wait('.coreEdge button')
    ctx.set_offline(False)
    tap('.coreEdge button')
    wait('[data-num="878"] .coreMeaning')
    assert not errors,errors
    print('Quiz continuity, offline restart and retry passed')
    browser.close()
