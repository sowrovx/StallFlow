if(!permitted('organiser')){deny()}else{
const screenNode=$('#screen')
let query='',statusChoice='',message=''
function save(){
 try{store.write('catalog', catalog);return true}
 catch{$('#notice').textContent='Session storage full. Use a smaller cover or reset the cover.';window.scrollTo(0,0);return false}
}
function profileView(){
 const u=current()
 screenNode.innerHTML=`<div class="head"><h1>Organiser profile</h1></div><form><h3>${safe(u.business)}</h3><span class="tag Allocated">Verified organiser</span>
 <div class="fields"><label>Full name<input name="full" maxlength="70" required></label><label>Organisation name<input name="business" maxlength="80" required></label>
 <label>Login phone<input name="phone" readonly></label><label>Base city<input name="city" maxlength="70" required></label></div>
 <p>These details are stored for this demo account.</p><button>Save changes</button><a href="#overview" class="pill cancel">Cancel</a></form>`
 const f=$('form')
 for(const key of ['full','business','phone','city'])f.elements[key].value=u[key]||''
 f.oninput=e=>e.target.setCustomValidity('')
 f.onsubmit=e=>{
  e.preventDefault()
  const record={...u}
  for(const key of ['full','business','city']){
   const field=f.elements[key]
   if(!field.value.trim()){field.setCustomValidity('Enter a value.');field.reportValidity();return}
   record[key]=field.value.trim()
  }
  store.write('org-'+u.uid, record)
  store.write('active', record)
  message='Organiser profile updated.'
  $('nav a').click()
 }
}
function stallView(i){
 const m=catalog[i],cells=layout(i)
 const blocked=new Set(m.blocked)
 screenNode.innerHTML=`<h1>Stall layout</h1><p>${safe(m.name)}</p>
 <article><h3 id="count" aria-live="polite"></h3><p>Select a stall to block or reopen it. Allocated stalls are locked.</p>
 <div id="cells"></div><p>↑　Main entrance</p>
 <button id="commit">Save layout</button><a href="#manage" class="pill cancel">Cancel</a></article>`
 function update(){
  const n=cells.filter(c=>c.allocated).length
  $('#count').textContent=(cells.length-n-blocked.size)+' available · '+blocked.size+' blocked · '+n+' allocated'
  cells.forEach(({code,allocated},z)=>{
   const tile=$('#cells').children[z]
   tile.disabled=allocated
   tile.setAttribute('aria-pressed',String(blocked.has(z)))
   tile.innerHTML=code+'<small>'+(allocated?'Allocated':blocked.has(z)?'Blocked':'Open')+'</small>'
  })
 }
 cells.forEach((cell,z)=>{
  const b=document.createElement('button')
  b.onclick=()=>{if(cell.allocated)return;blocked.has(z)?blocked.delete(z):blocked.add(z);update()}
  $('#cells').append(b)
 })
 update()
 $('#commit').onclick=()=>{
  const old=m.blocked
  m.blocked=[...blocked]
  if(!save()){m.blocked=old;return}
  m.left=available(i).length
  logEvent('Layout saved',m.name)
  message='Layout saved. '+m.left+' stalls available.'
  $('#toManage').click()
 }
}
function coverEditor(form,m,i){
 const preview=$('#coverPreview'),input=$('#upload'),submit=form.querySelector('button:not([type=button])')
 let value=m.cover||'',version=0
 preview.src=poster(i)
 input.onchange=async()=>{
  const file=input.files[0]
  if(!file)return
  const id=++version
  input.setCustomValidity('')
  submit.disabled=true
  try{
   if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8000000)throw Error()
   const img=await createImageBitmap(file)
   const scale=Math.min(1,960/Math.max(img.width,img.height))
   const c=document.createElement('canvas')
   c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale))
   c.getContext('2d').drawImage(img,0,0,c.width,c.height)
   img.close()
   if(id===version)preview.src=value=c.toDataURL('image/jpeg',.8)
  }catch{
   if(id===version){input.setCustomValidity('Choose a readable JPG, PNG or WebP under 8 MB.');input.reportValidity()}
  }finally{if(id===version)submit.disabled=false}
 }
 $('#resetCover').onclick=()=>{version++;submit.disabled=false;input.value='';input.setCustomValidity('');value='';preview.src=defaultPoster(i)}
 return ()=>value
}

function draw(){
 const manage=location.hash==='#manage'
 let rows=catalog.map((raw,i)=>{
  if(!owns(i))return ''
  const m=listing(raw),state=intakeState(m)
  if(manage&&(!(raw.name+' '+raw.place).toLowerCase().includes(query.trim().toLowerCase())||statusChoice&&statusChoice!==state))return ''
  return `<article class="market"><img alt="" src="${poster(i)}"><div><h2>${m.name}</h2><small>${m.date} · ${m.place}</small></div>
  <div class="capacity">${m.left} of ${m.capacity} stalls left<meter min="0" max="${m.capacity}" value="${m.left}" aria-label="Available stalls"></meter></div>
  <div class="controls"><span class="tag ${state!=='Open'?'Pending':'Allocated'}">${m.hidden?'Hidden by admin':state}</span><a href="#edit-${i}" class="pill" style="background:#f8f7f4">Edit</a><a href="#layout-${i}" class="pill" style="background:#f8f7f4">Layout</a><button data-id="${i}" ${state==='Completed'||state==='Deadline passed'?'disabled':''}>${state==='Completed'||state==='Deadline passed'?'Intake ended':m.closed?'Reopen':'Close intake'}</button></div>${m.hidden&&m.reason?`<p>Admin notice · ${safe(m.reason)}</p>`:''}</article>`
 })
 $('#list').innerHTML=rows.join('')||'<article>No matching markets. Try another name or status.</article>'
}
function formView(i){
 const existing=catalog[i],m=existing||{capacity:16,blocked:[],org:current().uid}
 const locked=!!existing&&hasBookings(i)
 const zones=[...new Set([m.zone||Intl.DateTimeFormat().resolvedOptions().timeZone,'UTC','Asia/Kuala_Lumpur','Europe/London',...(Intl.supportedValuesOf?.('timeZone')||[])])]
 const fields=[['name','Market name','text','Enter market name'],['place','Location','text','City, country'],['start','Start date','date'],['end','End date','date'],['opens','Opens','time'],['closes','Closes','time'],['fee','Daily fee','text','e.g. RM 80'],['goods','Accepted goods','text','e.g. Handmade crafts']]
 screenNode.innerHTML=`<div class="head"><h1>${existing?'Edit':'Create'} market</h1></div><form><h3>Market information</h3><div class="coverBlock"><img id="coverPreview" alt="Market cover"><label>Market cover<input type="file" id="upload" accept="image/png,image/jpeg,image/webp"></label><button id="resetCover" type="button">Reset cover</button></div>
 <div class="fields">${fields.map(([id,title,type,hint])=>`<label>${title}<input name="${id}" required maxlength="90" type="${type}" placeholder="${hint||''}"></label>`).join('')}
 <label>Market time zone<select name="zone">${zones.map(z=>`<option>${z}</option>`).join('')}</select></label>
 <label>Application deadline (optional)<input type="datetime-local" name="deadline"></label>
 <label>Applications<select name="intake"><option>Open</option><option>Closed</option></select></label><label>Stall quantity<input type="number" name="capacity" min="1" max="104" value="${m.capacity}" required></label></div>
 <p>${locked?'Booking details are locked because this market has applications. Create another market for a different date or fee. ':''}If blank, the deadline is the final closing time. Hours are local and must end on the same day. Choose 1–104 stalls, arranged in rows of four. Use Layout to block or reopen stalls.</p>
 <button>${existing?'Save changes':'Create market'}</button><a href="#manage" class="pill cancel">Cancel</a></form>`
 const form=$('form'),f=form.elements,cover=coverEditor(form,m,i)
 for(const [key] of fields)f[key].value=m[key]||''
 f.namedItem('deadline').value=m.deadline||''
 if(locked)for(const key of bookingFields)f.namedItem(key).disabled=true
 f.intake.value=m.closed?'Closed':'Open'
 form.oninput=()=>{for(const el of form.querySelectorAll('input:not([type=file])'))el.setCustomValidity('')}
 form.onsubmit=e=>{
  e.preventDefault()
  const capacity=Number(f.capacity.value)
  if(existing&&layout(i).slice(capacity).some(c=>c.allocated||applications.some(a=>a.i===i&&a.state==='Pending'&&a.stall===c.code)))f.capacity.setCustomValidity('Keep stalls with allocations or pending requests.')
  const data={...m,zone:f.zone.value,deadline:f.deadline.value,capacity,cover:cover(),blocked:m.blocked.filter(z=>z<capacity),closed:f.intake.value==='Closed'}
  for(const [key] of fields){
   data[key]=f[key].value.trim()
   if(!data[key])f[key].setCustomValidity('Enter a value.')
  }
  if(locked&&bookingFields.some(key=>data[key]!==m[key])){
   $('#notice').textContent='Market details are locked for existing applications.';window.scrollTo(0,0);return
  }
  if(data.start.length!==10||data.end.length!==10||Number(data.start.slice(0,4))<1000)f.start.setCustomValidity('Use a four-digit year.')
  else if(lifecycle(data)==='Completed'&&!locked)f.end.setCustomValidity('Choose a closing time in the future.')
  if(data.deadline&&data.deadline>marketEnd(data))f.deadline.setCustomValidity('Deadline must not be later than market closing.')
  if(data.end<data.start)f.end.setCustomValidity('End date must be on or after the start date.')
  if(data.closes<=data.opens)f.closes.setCustomValidity('Closing time must be after opening time.')
  if(!/^(free|[A-Za-z£$€¥₹]{1,4}\s*\d+(\.\d{1,2})?)$/i.test(data.fee))f.fee.setCustomValidity('Enter a currency and amount, e.g. RM 80, or Free.')
  if(!Number.isSafeInteger(snapshotFee(data).total))f.fee.setCustomValidity('Enter a smaller daily fee.')
  if(!form.reportValidity())return
  catalog[i]=data
  if(!save()){if(existing)catalog[i]=existing;else catalog.pop();return}
  data.left=available(i).length
  query=statusChoice=''
  logEvent(existing?'Market updated':'Market created',data.name)
  message=data.name+(existing?' updated.':' created.')
  $('#toManage').click()
 }
}
function render(){
 const routeName=location.hash,manage=routeName==='#manage',edit=routeName.match(/^#edit-(\d+)$/),create=routeName==='#create'
 $('#notice').textContent=message
 message=''
 window.scrollTo(0,0)
 document.querySelectorAll('nav a[href^="#"]').forEach((a,z)=>a.toggleAttribute('aria-current',a.hash===(routeName==='#profile'?'#profile':create||edit||manage||routeName.startsWith('#layout-')?'#manage':'#overview')))
 if(routeName==='#profile')return profileView()
 const map=routeName.match(/^#layout-([0-9]+)$/)
 if((edit||map)&&!owns(Number((edit||map)[1]))){screenNode.innerHTML='<article>Market unavailable. <a href="#manage">My markets →</a></article>';return}
 if(map)return stallView(Number(map[1]))
 if(create||edit&&catalog[edit[1]])return formView(create?catalog.length:Number(edit[1]))
 const mine=catalog.filter((m,i)=>owns(i)),open=mine.filter(m=>intakeState(m)==='Open')
 screenNode.innerHTML=`<div class="head"><div><h1>${manage?'My markets':'Organiser dashboard'}</h1><span style="color:#10654f">${safe(current().business)} · Verified</span></div><div class="controls"><a class="pill dark" href="#create">+ Create market</a><a class="pill" style="background:white" href="review.html">Applications →</a></div></div>
 ${manage?'<div class="tools"><input aria-label="Search markets" type="search" placeholder="Search markets"><select aria-label="Filter by status"><option value="">All statuses</option><option>Open</option><option>Closed</option><option>Completed</option><option>Deadline passed</option><option>Hidden</option><option>Paused</option></select></div>':
 `<div class="stats"><div>Markets<strong>${mine.length}</strong></div><div>Open<strong>${open.length}</strong></div><div>Stalls left<strong>${open.reduce((n,m)=>n+m.left,0)}</strong></div></div>
 <div class="section"><h3>Market overview</h3><a href="#manage">Manage →</a></div>`}
 <div id="list"></div>`
 if(manage){
  $('input').value=query
  $('select').value=statusChoice
  $('input').oninput=e=>{query=e.target.value;draw()}
  $('select').onchange=e=>{statusChoice=e.target.value;draw()}
 }
 $('#list').onclick=e=>{
  if(!e.target.matches('button'))return
  const i=e.target.dataset.id,m=catalog[i]
  if(!owns(i)||lifecycle(m)==='Completed')return
  m.closed=!m.closed
  if(!save()){m.closed=!m.closed;return}
  logEvent(m.closed?'Intake closed':'Intake reopened',m.name)
  $('#notice').textContent=m.name+(m.closed?' closed to new applications. Existing requests are unchanged.':' reopened for applications.')
  draw()
 }
 draw()
}
$('nav a[href="#manage"]').id='toManage'
window.addEventListener('hashchange',render)
render()

}