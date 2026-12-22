if(!permitted('vendor')){deny()}else{
const form = $('form'), art = $('.art')
let user = store.read('vendor') ||
 {full:'Sara Ali',phone:'+60 12 345 6789',business:'Sunrise Bakes',goods:'Bread and pastries',sample:true}
const track=$('#tracking')
let statusFilter='All'
const entries=applications.filter(a=>a.owner===ownerOf(user)).map(a=>{
 const m=listing(catalog[a.i])
 if(a.bill){m.name=safe(a.bill.name);m.date=a.bill.date}
 return {i:a.i,name:m.name,date:m.date,city:m.place.split(',')[0],state:a.state,a}
})
const next=entries.filter(e=>e.state==='Allocated'&&lifecycle(catalog[e.i])!=='Completed').sort((a,b)=>catalog[a.i].start.localeCompare(catalog[b.i].start))[0]
if(next){
 const hero=$('.hero>div'),m=catalog[next.i]
 hero.querySelector('b').textContent=lifecycle(m)==='Ongoing'?'CURRENT MARKET':'NEXT MARKET'
 hero.querySelector('a').textContent=m.name
 hero.querySelector('a').href='markets.html#market-'+next.i
 hero.querySelector('h2').nextSibling.textContent=listing(m).date+' · '+listing(m).time
 hero.lastChild.textContent=m.place
 $('.ticket strong').textContent=next.a.assigned
 $('.ticket em').textContent=!next.a.bill.total?'No fee':next.a.paid?'Payment received':'Payment pending'
}else $('.hero').hidden=true
document.querySelectorAll('.stats strong').forEach((n,j)=>n.textContent=entries.filter(e=>!j||e.state===['','Allocated','Pending'][j]).length)
$('#rows').innerHTML=entries.map(({i,name,date,city,state})=>
 `<div class="row"><img src="${poster(i)}" alt=""><strong><a href="#application-${i}">${name}</a></strong><time>${date}</time><div class="place">${city}</div><span class="tag ${state}">${state}</span></div>`).join('')||'No applications yet. <a href="markets.html">Explore markets →</a>'
function showTracking(match){
 const item=match&&entries.find(e=>e.i===Number(match[1]))
 const badge=state=>`<span class="tag ${state}">${state}</span>`
 const meta=e=>`${e.date} · ${e.city}`
 if(match){
  if(!item){track.innerHTML='<a href="#tracking">← My applications</a><p>Application not found.</p>';return}
  const {i,name,a,state}=item,allocated=state==='Allocated'
  track.innerHTML=`<a href="#tracking">← My applications</a>
   <h1 class="marketTitle">${name}</h1><p>SF-${a.id}　/　${meta(item)}</p>
   <div class="split"><div class="result">${badge(state)}
   <h2>${allocated?'Stall '+a.assigned:state==='Rejected'?'Not approved':'Awaiting review'}</h2>
   <p>${allocated?'Your stall is confirmed. '+(!a.bill.total?'No fee.':a.paid?'Payment received.':'Payment pending.'):state==='Rejected'?'Reason: '+safe(a.reason):'The organiser will review your request.'}</p>
   <a class="pill dark" href="markets.html#market-${i}">Market details →</a>
   ${allocated&&(a.paid||!a.bill.total)?`<a class="pill" href="payments.html#vendor-${a.id}">View receipt →</a>`:''}</div>
   <article><h3>Application details</h3><dl></dl></article></div>`
  for(const [key,value] of [['Market status',lifecycle(catalog[i])],['Business',a.business],['Goods',a.goods],['Preferred stall',a.stall],['Allocated stall',allocated?a.assigned:'Not assigned'],...(a.originalCode?[['Previous stall code',a.originalCode]]:[]),['Notes',a.notes?.trim()||'None']]){
   const label=document.createElement('dt'),val=document.createElement('dd')
   label.textContent=key
   val.textContent=value
   track.querySelector('dl').append(label,val)
  }
  return
 }
 const visible=entries.filter(e=>statusFilter==='All'||e.state===statusFilter)
 track.innerHTML='<h1>My applications</h1><p>Track your stall requests and allocations.</p><div class="tabs"></div><div aria-live="polite" id="results"></div>'
 for(const filter of ['All','Pending','Allocated','Rejected']){
  const b=document.createElement('button')
  b.textContent=filter+'  '+entries.filter(e=>filter==='All'||filter===e.state).length
  b.setAttribute('aria-pressed',String(statusFilter===filter))
  b.onclick=()=>{statusFilter=filter;showTracking(null);track.querySelector('[aria-pressed=true]').focus({preventScroll:true})}
  track.querySelector('.tabs').append(b)
 }
 $('#results').innerHTML=visible.map(e=>`<a class="entry" href="#application-${e.i}">
 <img alt="" src="${poster(e.i)}"><div><small>SF-${e.a.id}</small><h2>${e.name}</h2><small>${meta(e)}</small></div>
 ${badge(e.state)}<span class="dark pill">View details →</span></a>`).join('')||
 `<article><h3>${entries.length?'No '+statusFilter.toLowerCase()+' applications':'No applications yet'}</h3><a href="markets.html">Explore markets →</a></article>`
}

let saved=false
function render(){
 const match=location.hash.match(/^#application-([0-9]+)$/)
 const active=!!match||location.hash==='#tracking'
 track.hidden=!active
 document.body.classList.toggle('tracking',active)
 if(active){
  $('#dashboard').hidden=$('#profile').hidden=true
  $('#notice').textContent=''
  document.title=(match?'Application details':'My applications')+' | StallFlow'
  showTracking(match)
  window.scrollTo(0,0)
  return
 }
 const profile=location.hash==='#profile'
 document.title='StallFlow | '+(profile?'Vendor profile':'Dashboard')
 $('#profile').hidden=!profile
 $('#dashboard').hidden=profile
 document.querySelectorAll('nav a').forEach(a=>a.hash===(profile?'#profile':'#dashboard')?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'))
 $('#loginPhone').value=current().phone
 const names=user.full.split(/\s+/)
 $('#first').textContent=names[0]
 $('#person').textContent=user.full
 document.querySelectorAll('.business').forEach(n=>n.textContent=user.business)
 document.querySelectorAll('.avatar').forEach(n=>n.textContent=names.slice(0,2).map(x=>Array.from(x)[0]).join('').toUpperCase())
 for(const field of form.querySelectorAll('input')){
  if(!field.name)continue
  field.value=user[field.name]
  field.setCustomValidity('')
 }
 if(profile)$('aside').append(art)
 else $('.ticket').before(art)
 $('#notice').textContent=saved?'Profile changes saved for this session.':''
 saved=false
 window.scrollTo(0,0)
}
form.oninput=e=>e.target.setCustomValidity('')
form.onsubmit=e=>{
 e.preventDefault()
 const data=Object.fromEntries(new FormData(form))
 for(const key in data){
  data[key]=data[key].trim()
  if(!data[key])form.elements[key].setCustomValidity('Enter a value.')
 }
 if(!/^\+?\d{7,15}$/.test(data.phone.replace(/[ ()-]/g,'')))form.elements.phone.setCustomValidity('Enter a valid phone number with 7 to 15 digits.')
 if(!form.reportValidity())return
 user={...user,...data}
 store.write('vendor', user)
 saved=true
 location.hash='dashboard'
}
$('#logout').onclick=signOut
window.addEventListener('hashchange',render)
window.addEventListener('pageshow',e=>{if(e.persisted) location.reload()})
render()

}