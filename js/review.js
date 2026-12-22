if(!permitted('review')){deny()}else{
const view=$('#view')
let search='',market='',statusChoice='',message=''
function list(){
 const results=applications.filter(a=>owns(a.i)&&(!market||market===String(a.i))&&(!statusChoice||statusChoice===a.state)&&
  ('SF-'+a.id+' '+a.business+' '+a.full).toLowerCase().includes(search.trim().toLowerCase()))
 results.sort((a,b)=>Number(b.state==='Pending')-Number(a.state==='Pending'))
 $('#queue').innerHTML=results.map(a=>{
  const m=listing(catalog[a.i])
  return `<a class="entry" href="#review-${a.id}"><img alt="" src="${poster(a.i)}"><div><small>SF-${a.id}　/　${safe(a.business)}</small>
  <h2>${m.name}</h2><small>${m.date}</small></div>
  <div class="pref">${a.assigned?'Stall '+a.assigned:'Prefers '+a.stall}</div><span class="tag ${a.state}">${a.state}</span>
  <span class="pill dark">${a.state==='Pending'?'Review':'View details'} →</span></a>`
 }).join('')||'<article>No matching applications. Try another filter.</article>'
}
function render(){
 window.scrollTo(0,0)
 $('#notice').textContent=message
 message=''
 const match=location.hash.match(/^#(review|assign|reject)-(\d+)$/)
 const a=match&&applications.find(x=>owns(x.i)&&x.id===Number(match[2]))
 if(!a){
  view.innerHTML=`<h1>Application review</h1><p>Review vendor requests and assign stalls.</p>
  <div class="tools"><input type="search" placeholder="Search by vendor or ID" aria-label="Search by vendor or ID">
  <select id="market" aria-label="Market"><option value="">All markets</option>${ownedOptions()}</select>
  <select id="state" aria-label="Status"><option value="">All statuses</option><option>Pending</option><option>Allocated</option><option>Rejected</option></select></div><div id="queue" aria-live="polite"></div>`
  $('input').value=search;$('#market').value=market;$('#state').value=statusChoice
  $('input').oninput=e=>{search=e.target.value;list()}
  $('#market').onchange=e=>{market=e.target.value;list()}
  $('#state').onchange=e=>{statusChoice=e.target.value;list()}
  list()
  return
 }
 const pending=a.state==='Pending',m=listing(catalog[a.i])
 const completed=lifecycle(m)==='Completed'
 const step=pending&&!(completed&&match[1]==='assign')?match[1]:'review'
 const title={review:'Review application',assign:'Assign a stall',reject:'Reject application'}[step]
 view.innerHTML=`<a href="${step==='review'?'#all':'#review-'+a.id}">← ${step==='review'?'Applications':'Review details'}</a>
 <h1>${title}</h1><p>SF-${a.id}　/　${m.name}</p><div class="split">
 <div class="summary"><b>PREFERRED STALL　/　${a.stall}</b><h2>${safe(a.business)}</h2><p>${safe(a.full)} · ${safe(a.goods)}</p><p>${m.date} · ${m.place}</p></div>
 <article id="panel"></article></div>`
 const box=$('#panel')
 function decide(state,assigned='',reason=''){
  if(assigned&&lifecycle(m)==='Completed')return render()
  if(a.state!=='Pending'||(assigned&&!available(a.i).includes(assigned)))return render()
  Object.assign(a,{state,assigned,reason})
  if(assigned)a.bill=snapshotFee(catalog[a.i])
  saveApplications()
  logEvent('Application '+state.toLowerCase(),'SF-'+a.id)
  catalog[a.i].left=available(a.i).length
  message='SF-'+a.id+(assigned?' · Stall '+assigned+' allocated.':' · Application rejected.')
  statusChoice=''
  const back=document.createElement('a')
  back.href='#review-'+a.id
  box.append(back);back.click()
 }
 if(step==='review'){
  box.innerHTML=`<h3>Application details</h3><dl><dt>Status</dt><dd><span class="tag ${a.state}">${a.state}</span></dd>
  <dt>Vendor notes</dt><dd>${safe(a.notes||'None')}</dd>
  <dt>Available stalls</dt><dd>${m.left} of ${m.capacity}</dd><dt>Daily fee</dt><dd>${a.bill? (a.bill.currency==='Free'?'Free':a.bill.currency+' '+a.bill.daily/100):m.fee}</dd>
  ${a.assigned?'<dt>Allocated stall</dt><dd>'+a.assigned+'</dd>':''}${a.reason?'<dt>Reason</dt><dd>'+safe(a.reason)+'</dd>':''}</dl>
  ${pending?`<div class="actions">${completed?'Market completed':m.left?`<a class="dark pill" href="#assign-${a.id}">Assign a stall →</a>`:'No stalls available'}<a class="pill danger" href="#reject-${a.id}">Reject</a></div>`:''}`
 }else if(step==='assign'){
  let selected=available(a.i).includes(a.stall)?a.stall:''
  box.innerHTML=`<h3>Market layout</h3><div class="legend"><span>Available</span><span>Selected</span><span>Taken</span></div>
  ${selected?'':'<p>Preferred stall taken. Choose another available stall.</p>'}
  <div class="map"></div><p>↑　Main entrance</p><button id="confirm"></button>`
  function sync(){
   $('#confirm').disabled=!selected
   $('#confirm').textContent=selected?'Confirm allocation · '+selected:'Select an available stall'
   for(const el of box.querySelectorAll('.map button'))el.setAttribute('aria-pressed',String(el.textContent===selected))
  }
  for(const {code,taken} of layout(a.i)){
   const b=document.createElement('button')
   b.textContent=code;b.disabled=taken
   b.onclick=()=>{selected=code;sync()}
   $('.map').append(b)
  }
  sync()
  $('#confirm').onclick=()=>{if(selected)decide('Allocated',selected)}
 }else{
  box.innerHTML=`<h3>Reason for rejection</h3><p>The vendor will see this message.</p>
  <textarea required aria-label="Reason for rejection" maxlength="500" placeholder="Explain the decision…"></textarea>
  <div class="actions"><button class="danger">Reject application</button><a class="pill" href="#review-${a.id}">Cancel</a></div>`
  $('textarea').oninput=e=>e.target.setCustomValidity('')
  $('button').onclick=()=>{
   const t=$('textarea')
   if(!t.value.trim())t.setCustomValidity('Enter a reason.')
   if(t.reportValidity())decide('Rejected','',t.value.trim())
  }
 }
}
window.addEventListener('hashchange',render)
render()

}