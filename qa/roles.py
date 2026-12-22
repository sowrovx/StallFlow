from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox','--disable-gpu'])
 p=b.new_page(viewport={'width':1120,'height':880})
 p.route('https://**/*',lambda r:r.abort())
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_default_timeout(2200)
 p.set_default_timeout(4500)
 base='http://localhost:8871/'
 def goto(x):p.goto(base+x);p.wait_for_timeout(80)
 def click(x):p.click(x);p.wait_for_timeout(90)
 def login(i):goto('account.html#login');click('[data-demo="'+str(i)+'"]')
 p.clock.set_fixed_time('2026-12-22T08:00:00Z')
 for path in ['admin','vendor','organiser','payments','review','platform']:
  goto(path+'.html')
  assert 'Account required' in p.inner_text('body'),path
 login(0)
 goto('payments.html#vendor-101')
 assert not p.is_visible('nav') and 'A02' in p.inner_text('body')
 for path in ['admin','organiser','review','payments']:
  goto(path+'.html')
  assert 'Account required' in p.inner_text('body'),path
 login(3)
 goto('organiser.html#edit-0')
 assert 'Market unavailable' in p.inner_text('body')
 goto('organiser.html#edit-2')
 assert p.is_visible('[name=name]')
 login(2)
 goto('admin.html#verify-harbour')
 click('#reject');click('#confirm')
 assert p.is_visible('dialog')
 click('#cancel');click('#approve');click('#confirm')
 assert 'Verified' in p.inner_text('#workspace')
 goto('platform.html#activity')
 assert 'Account updated' in p.inner_text('body')
 print('role checks passed')

 assert not errors, errors
 print('PASS roles')
