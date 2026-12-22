const vendorMode=current()?.role==='vendor'
const dash=document.querySelector('header .pill')
dash.href=homeFor(current())
if(!current())dash.textContent='Log in →'
const markets=catalog.map(listing)
const input=$('input'),city=$('#city'),month=$('#month')
city.length=month.length=1
for(const place of new Set(catalog.filter(discoverable).map(m=>m.place.split(',')[0])))city.add(new Option(place,place))
for(const key of [...new Set(catalog.filter(discoverable).flatMap(monthKeys))].sort())month.add(new Option(monthLabel(key),key))
const image=i=>`<img alt="" src="${poster(i)}">`
function filter(){
 let count=0
 $('#cards').innerHTML=markets.map((m,i)=>{
  if(!discoverable(catalog[i])||(city.value&&catalog[i].place.split(',')[0]!==city.value)||
    (month.value&&(month.value<m.start.slice(0,7)||month.value>m.end.slice(0,7)))||
    ![catalog[i].name,catalog[i].place,catalog[i].goods].join(' ').toLowerCase().includes(input.value.trim().toLowerCase()))return ''
  count++
  return `<a class="card" href="#market-${i}">${image(i)}
   <div class="copy"><time>${m.date}</time><h3>${m.name}</h3><p>${m.place}</p></div>
   <div class="foot"><div>${intakeState(m)!=='Open'?'Intake closed':m.left+' stalls left'}<small>${m.fee} / day</small></div><span class="pill">View details →</span></div></a>`
 }).join('') || '<article id="none"><h3>No matching markets</h3><p>Try another city or month.</p><button>Clear filters</button></article>'
 $('output').textContent=count+(count===1?' market':' markets')
 if($('#none'))$('button').onclick=()=>{input.value=city.value=month.value='';filter();input.focus()}
}
for(const el of [city,month,input])el.oninput=filter
function render(){
 filter()
 const path=location.hash.match(/^#(select|apply)-([0-9]+)$/)
 if(path&&listed(markets[Number(path[2])]))return flow(path[1],Number(path[2]))
 let match=location.hash.match(/^#market-([0-9]+)$/)
 if(match&&!listed(markets[Number(match[1])]))match=null
 $('#browse').hidden=!!match
 $('#detail').hidden=!match
 document.title='Explore markets | StallFlow'
 if(match){
  const i=Number(match[1]),m=markets[i]
  const state=intakeState(m)
  const account=store.read('vendor', {"sample":true})
  const sample=vendorMode&&recordFor(account,i)
  document.title=m.name+' | StallFlow'
  $('#detail').innerHTML=`<a href="#all">← All markets</a><div class="layout">${image(i)}
   <div><time>${m.date}</time><h1>${m.name}</h1><p>${m.place} · ${lifecycle(m)}<br>${m.zone}</p>
   <div class="rates"><div class="line">Market hours<strong>${m.time}</strong></div>
   <div class="line">Available stalls<strong>${m.left}</strong></div>
   <div class="line">Daily stall fee<strong>${m.fee}</strong></div>
   <p>Apply before ${(m.deadline||marketEnd(m)).replace('T',' ')} local time</p>
   ${state!=='Open'?'<p>Applications closed · '+state+'</p>':''}
   ${!vendorMode&&state!=='Open'?'':!vendorMode?(current()?'Vendor account required to apply.':'<a class="pill black" href="account.html#login">Log in to apply →</a>'):sample?`<a class="pill black" href="vendor.html#application-${i}">View my application →</a>`:state!=='Open'?'':!m.left?'No stalls available':`<a class="pill black" href="#select-${i}">Choose a stall →</a>`}</div></div>
   <article><h3>Vendor information</h3>${m.goods}<p>3 × 3 m stall · Setup one hour before opening</p></article></div>`
 }
 window.scrollTo(0,0)
}
const drafts={}
function flow(step,i){
 if(!vendorMode){deny();return}
 const m=markets[i],user=store.read('vendor', {"sample":true})
 const area=$('#detail')
 $('#browse').hidden=true
 area.hidden=false
 window.scrollTo(0,0)
 if(recordFor(user,i)){
  area.innerHTML=`<article><h3>${m.name}</h3><p>${'Application recorded · '+recordFor(user,i).state}</p><a class="pill black" href="vendor.html#application-${i}">View my application →</a></article>`
  return
 }
 if(!m.left){area.innerHTML='<article>No stalls available. <a href="#all">All markets →</a></article>';return}
 if(intakeState(m)!=="Open"){area.innerHTML='<article>Applications closed. <a href="#all">All markets →</a></article>';return}
 const d=drafts[i]??={stall:available(i).includes('B02')?'B02':available(i)[0],business:user.business||'Sunrise Bakes',goods:user.goods||'Bread and pastries',notes:''}
 const apply=step==='apply'
 document.title=(apply?'Stall application':'Choose a stall')+' | StallFlow'
 area.innerHTML=`<a href="#${apply?'select':'market'}-${i}">← ${apply?'Change stall':'Market details'}</a>
 <h1 style="font:600 clamp(28px,4vw,44px) Poppins,Arial,sans-serif;margin-top:24px">${apply?'Stall application':'Choose a stall'}</h1>
 <p>${m.name}　/　${m.date}</p>
 <div class="layout"><article id="task"></article>
 <div class="rates"><b>PREFERRED STALL</b><strong id="choice" aria-live="polite" style="display:block;font-size:42px">${d.stall}</strong>
 3 × 3 m　/　${m.fee} per day<p>The organiser confirms your final stall.</p>
 ${apply?'<button form="request">Submit demo application →</button>':`<a class="pill black" href="#apply-${i}">Continue to application →</a>`}</div></div>`
 if(!apply){
  const cells=layout(i)
  $('#task').innerHTML='<h3>Market layout</h3><div class="keys"><span>Available</span><span>Selected</span><span>Taken</span></div><div id="map"></div><div class="gate">↑　Main entrance</div>'
  for(let z=0;z<cells.length;z++){
   const btn=document.createElement('button')
   btn.textContent=cells[z].code
   btn.disabled=cells[z].taken
   btn.setAttribute('aria-pressed',String(btn.textContent===d.stall))
   btn.onclick=()=>{
    $('#map [aria-pressed=true]').setAttribute('aria-pressed','false')
    btn.setAttribute('aria-pressed','true')
    $('#choice').textContent=d.stall=btn.textContent
   }
   $('#map').append(btn)
  }
 }else{
  $('#task').innerHTML='<h3>Business details</h3><form id="request"><label>Business name<input name="business" required maxlength="80"></label><label>Type of goods<input name="goods" required maxlength="100"></label><label>Notes for organiser (optional)<textarea name="notes" maxlength="500" placeholder="Add a note"></textarea></label><p>Demo only. No application will be sent.</p></form>'
  const form=$('#request')
  for(const el of form.elements){
   if(!el.name)continue
   el.value=d[el.name]
   el.oninput=()=>{d[el.name]=el.value;el.setCustomValidity(el.required&&!el.value.trim()?'Enter a value.':'')}
  }
  form.onsubmit=e=>{
   e.preventDefault()
   if(intakeState(m)!=='Open')return flow('apply',i)
   if(!recordFor(user,i)&&available(i).includes(d.stall)){
    applications.push({...d,id:101+applications.length,i,full:user.full||'Sara Ali',owner:ownerOf(user),state:'Pending'})
    saveApplications()
    logEvent('Application submitted',catalog[i].name)
   }
   flow('done',i)
  }
 }
}

filter()
render()
window.addEventListener('hashchange',render)
