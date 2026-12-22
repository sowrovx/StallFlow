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
 import json
 url='http://localhost:8871/'
 widths=[320,360,390,430,740,768,820,1024,1280,1440]
 data=[]
 for role,paths in [(None,'index account account#register account#vendor account#organiser account#forgot markets markets#market-0'),(0,'vendor vendor#profile vendor#tracking vendor#application-0 vendor#application-1 payments#vendor-101 platform platform#new platform#case-101'),(1,'organiser organiser#profile organiser#manage organiser#create organiser#edit-0 organiser#layout-0 review review#review-102 review#assign-102 review#reject-102 payments payments#record-104 payments#receipt-101 payments#reports'),(2,'admin admin#vendors admin#organisers admin#markets admin#verify-harbour platform platform#case-101 platform#moderation platform#settings platform#reports platform#activity')]:
  if role!=None:
   p.goto(url+'account.html#login')
   p.click('[data-demo="%s"]'%role)
  for path in paths.split():
   p.goto(url+path.split('#')[0]+'.html'+path[len(path.split('#')[0]):])
   p.wait_for_timeout(55)
   for w in widths:
    p.set_viewport_size({'width':w,'height':870})
    result=p.evaluate("""()=>{const v=[...document.querySelectorAll('a,button,select,input,textarea')].filter(e=>e.offsetWidth);return {overflow:document.documentElement.scrollWidth-innerWidth,clip:v.filter(e=>e.scrollWidth>e.clientWidth+2&&e.tagName!=='INPUT').map(e=>e.innerText.slice(0,17)),tiny:v.filter(e=>e.offsetHeight<24).length,broken:[...document.images].filter(e=>!e.naturalWidth).length,h1:[...document.querySelectorAll('h1')].filter(e=>e.offsetWidth).map(e=>e.innerText).join(),missing:v.filter(e=>['INPUT','SELECT','TEXTAREA'].includes(e.tagName)&&!e.labels?.length&&!e.getAttribute('aria-label')).map(e=>e.outerHTML.slice(0,60))}}""")
    data.append([role,path,w,result])
 assert len(data)==420
 for _,path,width,r in data:
  assert r['h1'] and not any(r[k] for k in ('overflow','clip','tiny','broken','missing')), (path,width,r)

 assert not errors, errors
 print('PASS layout')
