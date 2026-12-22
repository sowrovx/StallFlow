from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox','--disable-gpu'])
 p=b.new_page(viewport={'width':1120,'height':880})
 p.route('https://**/*',lambda r:r.abort())
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.clock.set_fixed_time('2026-12-22T08:00:00Z')
 p.set_default_timeout(4500)
 p.set_viewport_size({'width':320,'height':800})
 p.goto('http://localhost:8871/index.html')
 p.click('.menu-toggle')
 assert p.is_visible('#mainMenu') and p.evaluate('document.documentElement.scrollWidth===innerWidth')
 p.keyboard.press('Escape')
 assert not p.is_visible('#mainMenu')
 p.click('.menu-toggle')
 p.click('#mainMenu a[href="markets.html"]')
 p.goto('http://localhost:8871/account.html')
 p.click('.primary')
 assert p.is_visible('.field-error')
 p.fill('#phone','0123456789')
 assert not p.get_attribute('#phone','aria-invalid')
 p.fill('#pass','testing1234')
 p.click('.toggle')
 assert p.get_attribute('#pass','type')=='text'
 p.click('.primary')
 p.wait_for_selector('output[data-kind=error]')
 print('interaction pass')

 assert not errors, errors
 print('PASS mobile')
