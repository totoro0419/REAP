"""Mobile word quiz regression. Run against the built app, passing its URL."""
import os, re, sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8199/'
prompt, answer = '#card .wordPrompt', '#card .wordAnswer'
submit = '#wordOptions button[type=submit]'

def tap(selector):
    page.locator(selector).tap()

def read(selector):
    return page.locator(selector).inner_text().strip()

def set_range(lo, hi):
    for key, value in [('lo', lo), ('hi', hi)]:
        page.fill('#wordOptions [name='+key+']', str(value))

def stats(*expected):
    page.wait_for_selector('#wordStats')
    values = [read('#wordStats [data-count='+k+']') for k in ('new','unsure','passed')]
    actual = tuple(int(re.search(r'[0-9]+', v.replace(',', '')).group()) for v in values)
    assert actual == expected, (actual, expected)

def reveal(lap=None):
    page.wait_for_selector(prompt)
    assert not page.is_visible(answer) and page.is_disabled('#hit') and page.is_disabled('#miss')
    if lap:
        assert '第%d周'%lap in re.sub(r'\s+', '', read('#lap')), read('#lap')
    word = read(prompt)
    tap(prompt)
    page.wait_for_selector(answer)
    assert page.is_enabled('#hit') and page.is_enabled('#miss')
    return word

def grade(action):
    if action.startswith('#'):
        tap(action)
    else:
        start, end = (80, 310) if action=='right' else (310, 80)
        session = ctx.new_cdp_session(page)
        for i in range(9):
            touch = {'x':start+(end-start)*i/8, 'y':220}
            session.send('Input.dispatchTouchEvent', {'type':'touchMove' if i else 'touchStart', 'touchPoints':[touch]})
        session.send('Input.dispatchTouchEvent', {'type':'touchEnd', 'touchPoints':[]})
        session.detach()
    page.wait_for_selector(answer, state='hidden')
    page.wait_for_timeout(280)  # allow the post-swipe click guard to expire

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/chromium'),
                                args=['--no-sandbox','--ignore-certificate-errors'])
    ctx = browser.new_context(viewport={'width':390,'height':844}, has_touch=True, is_mobile=True, ignore_https_errors=True)
    page = ctx.new_page()
    page.set_default_timeout(15000)
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.goto(url)
    tap('#quizTab')
    tap('#wordKind')
    stats(2300, 0, 0)
    set_range(1, 3)
    stats(3, 0, 0)
    tap(submit)

    # Undo the left swipe, then regrade the same answer. A missed rollback
    # would leave this word unpassed after two otherwise perfect rounds.
    first = reveal(1)
    grade('left')
    tap('#undo')
    page.wait_for_selector(answer)
    assert read(prompt)==first and page.is_disabled('#undo')
    grade('right')
    second = read(prompt)
    tap('#configure')
    stats(2, 1, 0)
    page.reload()
    stats(2, 1, 0)
    tap(submit)
    assert reveal(1)==second
    grade('#hit')
    third = reveal(1)
    expected = {'agree','oppose','advise'}
    assert {first,second,third}==expected
    grade('#hit')
    tap('#configure')
    stats(0, 3, 0)
    tap(submit)

    failed = reveal(2)
    grade('#miss')
    lap2 = [failed]
    for _ in range(2):
        lap2.append(reveal(2))
        grade('#hit')
    assert set(lap2)==expected
    for n in (3, 4):
        assert reveal(n)==failed
        grade('#hit')
    page.wait_for_selector('#wordComplete')
    tap('#freeReview')
    reveal()
    grade('#miss')
    tap('#configure')
    stats(0, 1, 2)
    set_range(1, 4)
    stats(1, 1, 2)

    tap('#toEnglish')
    set_range(1, 1)
    stats(3, 0, 0)
    tap(submit)
    cues = set()
    for _ in range(3):
        cues.add(reveal(1))
        assert 'agree' in read(answer)
        grade('#hit')
    assert len(cues)==3
    tap('#configure')
    stats(0, 3, 0)
    tap('#toJapanese')
    set_range(1, 3)
    stats(0, 1, 2)
    tap('#exampleKind')
    page.wait_for_selector('#options')
    # A cached shell must still support word quizzes without loading lessons.
    page.evaluate("navigator.serviceWorker.ready.then(()=>true)")
    ctx.set_offline(True)
    page.reload()
    tap('#wordKind')
    stats(0, 1, 2)
    tap('#toEnglish')
    stats(0, 3, 0)
    tap(submit)
    reveal(2)
    saved = read(prompt)
    page.reload()
    tap(submit)
    page.wait_for_selector(answer)
    assert read(prompt)==saved and 'agree' in read(answer)
    assert not errors, errors
    browser.close()
    print('Word quiz mobile OK')
