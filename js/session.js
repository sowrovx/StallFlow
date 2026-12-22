const demos=[
 {role:'vendor',name:'Vendor',phone:'10000001',uid:'sample',sample:true,full:'Sara Ali',business:'Sunrise Bakes',goods:'Bread and pastries'},
 {role:'organiser',name:'Organiser',phone:'10000002',uid:'organiser',verified:true,full:'Jamie Lee',business:'Market Collective',city:'Kuala Lumpur'},
 {role:'admin',name:'Admin',phone:'10000003',uid:'admin',full:'Platform Admin'},
 {role:'organiser',name:'Organiser 2 · Kedah',phone:'10000004',uid:'kedah',verified:true,full:'Alex Tan',business:'Makers Circle',city:'Alor Setar'}
]
function access(uid){return store.read('access-'+uid, {})}
function listed(m){return !!m&&!m.hidden&&!access(m.org).suspended}
// Session-only UI simulation. Production permissions must be checked by the server.
function current(){return store.read('active')}
function navigateTo(url){location.href=url}
function homeFor(a){
 if(!a)return 'account.html#login'
 if(a.role==='vendor')return 'vendor.html'
 if(a.role==='organiser')return a.verified?'organiser.html':'account.html#pending'
 return 'admin.html'
}
function signOut(){
 const a=current()
 if(a)logEvent('Signed out')
 if(a?.role==='vendor'&&store.has('vendor'))store.write('profile-'+a.uid,store.read('vendor'))
 store.remove('vendor')
 store.remove('active')
}
function enter(a){
 if(a.role==='organiser')a=store.read('org-'+a.uid)||a
 const permissions=access(a.uid)
 if(permissions.suspended){
  document.querySelector('output').textContent='This account is suspended. Contact the platform administrator.'
  return
 }
 if(a.role==='organiser'&&permissions.decision)a={...a,verified:permissions.decision==='Verified'}
 signOut()
 store.write('active', a)
 if(a.role==='vendor')store.write('vendor',store.read('profile-'+a.uid,a))
 logEvent('Signed in')
 navigateTo(homeFor(a))
}
function permitted(page){
 const a=current()
 if(page==='admin')return a?.role==='admin'
 if(page==='vendor')return a?.role==='vendor'
 if(page==='payments'&&a?.role==='vendor')return /^#vendor-\d+$/.test(location.hash)
 return a?.role==='organiser'&&a.verified
}
function deny(){
 document.body.innerHTML='<main class="wrap"><h1>Account required</h1><p>Use the appropriate demo account to open this page.</p><a href="account.html#login">Log in →</a></main>'
}
function settings(){return store.read('settings', {})}
function historyItems(){return store.read('historyItems', [])}
function logEvent(action,subject='',actor=current()){
 const events=historyItems()
 events.unshift({action,subject,role:actor?.role||'guest',user:actor?.full||'Guest',time:new Date().toISOString()})
 try{store.write('historyItems', events.slice(0,250))}catch{console.warn('Demo activity storage full')}
}
function complaints(){
 return store.read('complaints')||[{id:101,uid:'sample',name:'Sara Ali',role:'vendor',i:0,title:'Incorrect opening hours',body:'Please confirm the closing time. The listing and the event notice show different times.',state:'Open',reply:''}]
}
