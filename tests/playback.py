"""Run against a locally served REAP build with Playwright and a controlled speech engine.
Usage: REAP_URL=http://127.0.0.1:8123/REAP/ python tests/playback.py
"""
from os import environ
from playwright.sync_api import sync_playwright

url = environ.get('REAP_URL','http://127.0.0.1:8123/REAP/')
mock = """
window.log=[];
window.end=()=>{let u=window.utterance;window.utterance=null;u.onend()};
Object.defineProperty(window,'speechSynthesis',{value:{
 getVoices:()=>[],cancel(){window.old=window.utterance||window.old;window.utterance=null},
 speak(u){
  if(window.utterance)throw Error('overlapping speech');
  window.utterance=u;log.push([u.text,u.lang,Number(u.rate.toFixed(2))]);
 }
}});
"""
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=environ.get('CHROMIUM'))
    page = browser.new_page(viewport={'width':360,'height':740},has_touch=True,is_mobile=True)
    errors=[]
    page.on('pageerror',lambda error:errors.append(error))
    page.add_init_script(mock)
    page.set_default_timeout(5000)
    click=page.tap
    ev=page.evaluate
    wait=page.wait_for_function
    def open_word(path='main/1'):
        page.goto(url+'#/'+path)
        page.wait_for_selector('#related[data-ready]')
    def next_audio():
        ev('end()')
        wait('!!window.utterance')
        return ev('log.at(-1)')
    def options():
        box=page.locator('#play').bounding_box()
        page.mouse.move(box['x']+15,box['y']+15)
        page.mouse.down()
        page.wait_for_selector('#playSettings')
        page.mouse.up()
    open_word()
    assert ev("""[...document.querySelectorAll('.example')].every(row=>{
        const ja=row.querySelector('.ja');return ja.innerText.trim() && ja.offsetHeight>0
    })""")
    expected=ev("""[document.querySelector('h1').textContent,...[...document.querySelectorAll('.core h2, .example .sentence [lang=en], #family .term span')].map(e=>e.textContent)]""")
    click('#play')
    wait('!!window.utterance')
    assert ev('log[0]')==['agree','en-US',1.2]
    assert next_audio()==['かみ合う','ja-JP',1.2]
    assert next_audio()[0]==expected[2]
    page.wait_for_timeout(360)
    assert ev("document.querySelector('article').scrollTop")>0
    assert page.locator('.example .ja:visible').count()==page.locator('.example').count()
    assert page.locator('.translation').count()==0
    click('#ex0 .phrase >> nth=0')
    assert page.is_visible('#ja0') and page.is_visible('#usage0')
    assert ev('log.length')==3
    click('#togglePlay')
    ev('old.onend()')
    assert ev('!window.utterance')
    click('#togglePlay')
    assert ev('log.at(-1)[0]')==expected[2]
    click('#speed')
    click('#rates button:text-is("1.5×")')
    assert ev('log.at(-1)[2]')==1.5
    click('#stepNext')
    assert ev('log.at(-1)[0]')==expected[3]
    click('#stepBack')
    assert ev('log.at(-1)[0]')==expected[2]
    ev("document.querySelector('#ex2 .sentence [lang=en]').click()")
    assert ev('log.at(-1)[0]')==expected[4]
    click('#quizTab')
    assert ev('!window.utterance')
    click('#readerTab')
    assert page.is_visible('#togglePlay[aria-label=再開]')
    click('#togglePlay')
    assert ev('log.at(-1)[0]')==expected[4]
    click('#stop')
    assert page.is_visible('#play') and ev('!window.utterance')
    click('#next')
    page.wait_for_selector('#related[data-ready]')
    page.reload()
    page.wait_for_selector('#related[data-ready]')
    assert ev('!window.utterance')
    options()
    click('#ps-resume')
    wait("location.hash==='#/main/1' && !!window.utterance")
    assert ev('log.at(-1)[0]')==expected[4]
    print('controls, navigation, quiz, resume passed')
    ev("document.querySelector('article').dispatchEvent(new WheelEvent('wheel',{deltaY:60}))")
    assert page.is_visible('#catchUp')
    for text in expected[5:]:
        assert next_audio()[0]==text, (ev('log.at(-1)'),text)
    second=next_audio()[0]
    assert page.text_content('h1')=='agree' and second!= 'agree'
    click('#catchUp')
    wait("location.hash==='#/main/2'")
    assert page.text_content('h1')==second
    click('#wordBack')
    wait("location.hash==='#/main/1'")
    click('#wordNext')
    wait("location.hash==='#/main/2'")
    click('#playOptions')
    page.fill('#playSettings [name=from]','1')
    page.fill('#playSettings [name=to]','2')
    click('[name=examples][value=none]')
    click('[name=family]')
    click('[name=core]')
    click('#ps-play')
    wait("location.hash==='#/main/1' && !!window.utterance")
    assert next_audio()[0]==second
    wait("location.hash==='#/main/2'")
    ev('end()')
    page.wait_for_selector('#play')
    assert ev('!window.utterance')
    print('complete example and family order, detached reading, range and page turns passed')
    open_word('basic/1')
    click('#play')
    wait('!!window.utterance')
    assert ev('log.at(-1)[0]')=='the'
    click('#stop')
    for width,height in [(320,568),(412,890),(740,360),(910,740)]:
        page.set_viewport_size({'width':width,'height':height})
        for control in ['#play','#playOptions','#ps-close','#stop']:
            click(control)
            assert ev('document.documentElement.scrollWidth<=innerWidth')
            assert ev("""[...document.querySelectorAll('nav:not([hidden]) button')].every(x=>x.getBoundingClientRect().right<=innerWidth)""")
    assert not errors,errors
    print('Basic and responsive layout passed')
    open_word()
    options()
    page.fill('#playSettings [name=from]','1')
    page.fill('#playSettings [name=to]','1')
    click('[name=examples][value=usage]')
    click('[name=head]')
    click('#ps-more summary >> nth=0')
    click('[name=repeat][value="2"]')
    click('[name=loop]')
    click('#ps-play')
    wait('!!window.utterance')
    first=ev("document.querySelector('.example:has(.phrase) [lang=en]').innerText")
    assert ev('log.at(-1)[0]')==first
    assert next_audio()[0]==first
    click('#stop')
    options()
    click('[name=examples][value=none]')
    click('[name=head]')
    click('#ps-play')
    wait('!!window.utterance')
    assert next_audio()[0]=='agree'
    ev("window.utterance.onerror({error:'synthesis-failed'})")
    page.wait_for_selector('#togglePlay[aria-label=再開]')
    click('#stop')
    print('usage filter, repeat, loop and speech error passed')
    page.evaluate(r"""async()=>{
      await navigator.serviceWorker.ready;
      const key=(await caches.keys()).find(k=>k.startsWith('reap-reader:')&&!k.endsWith('home'));
      const cache=await caches.open(key);
      const urls=(await cache.keys()).map(r=>r.url);
      for(const f of ['playback.js','playback.css','play-settings.js','play-settings.css','speech.js']){
       if(!urls.some(u=>u.includes('/'+f+'?v=')))throw Error(f);
      }
      const local=performance.getEntriesByType('resource').map(e=>e.name).filter(u=>/data\/(source|related)\//.test(u));
      if(!local.length)throw Error('no lessons');
      await cache.addAll([...new Set(local)]);
    }""")
    page.context.set_offline(True)
    page.reload()
    page.wait_for_selector('#related[data-ready]')
    assert page.is_visible('#ja0')
    click('#play')
    wait('!!window.utterance')
    assert ev('log.at(-1)[0]')=='agree'
    assert not errors,errors
    print('offline shell, cached first lesson and playback controls passed')
    browser.close()
