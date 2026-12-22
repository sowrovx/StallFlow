const actor=current()
if(!actor||access(actor.uid).suspended||actor.role==='organiser'&&!actor.verified){deny()}else{
const view=$('#view'),admin=actor.role==='admin'
const tabs=admin?{complaints:'Complaints',moderation:'Moderation',reports:'Reports',activity:'Activity',settings:'Settings'}:{complaints:'My complaints',new:'New complaint'}
const cases=complaints()
const nameOf=c=>catalog[c.i]?.name||'General support'
const when=t=>new Date(t).toLocaleString('en-GB')
const jump=hash=>{const a=document.createElement('a');a.href='#'+hash;view.append(a);a.click()}
const tag=text=>`<span class="tag ${['Resolved','Listed'].includes(text)?'Allocated':'Pending'}">${safe(text)}</span>`
let message=''
$('#back').href=homeFor(actor)
$('nav').innerHTML=Object.entries(tabs).map(([id,name])=>`<a href="#${id}">${name}</a>`).join('')
function persist(key,value){
 try{store.write(key, value);return true}
 catch{$('#notice').textContent='Session storage full. Changes were not saved.';window.scrollTo(0,0);return false}
}
function filterUI(placeholder,options,draw){
 view.insertAdjacentHTML('beforeend',`<div class="tools"><input type="search" placeholder="${placeholder}" aria-label="${placeholder}"><select aria-label="Filter"><option value="">${options[0]}</option>${options.slice(1).map(o=>'<option>'+o+'</option>').join('')}</select></div><div id="results"></div>`)
 function update(){
  const q=$('input').value.toLowerCase().trim()
  $('#results').innerHTML=draw(value=>value.toLowerCase().includes(q),$('select').value)||'<article>No matching records.</article>'
 }
 $('input').oninput=update;$('select').onchange=update;update()
}
function inbox(){
 filterUI('Search complaints',['All statuses','Open','In review','Resolved'],(hit,state)=>cases.filter(c=>(admin||actor.uid===c.uid)&&(!state||c.state===state)&&hit('C-'+c.id+' '+c.title+' '+nameOf(c)+' '+c.name)).map(c=>
 `<article><h3>${safe(c.title)}</h3><p>C-${c.id} · ${safe(nameOf(c))}</p><small>${safe(c.name)} · ${c.role}</small><div class="actions">${tag(c.state)}<a href="#case-${c.id}" class="pill dark">${admin?'Review':'Details'} →</a></div></article>`).join(''))
}
function submitCase(){
 view.insertAdjacentHTML('beforeend',`<form><h3>Report a problem</h3><label>Market<select id="market"><option value="-1">General support</option>${catalog.map((m,i)=>listed(m)||owns(i)||applications.some(a=>a.owner===actor.uid&&a.i===i)?`<option value="${i}">${safe(m.name)}</option>`:'').join('')}</select></label>
 <label>Subject<input id="title" maxlength="100" placeholder="What happened?" required></label>
 <label>Description<textarea maxlength="1200" required placeholder="Include the details we need to help."></textarea></label>
 <div class="actions"><button>Send complaint</button><a class="pill soft" href="#complaints">Cancel</a></div></form>`)
 $('form').oninput=e=>e.target.setCustomValidity('')
 $('form').onsubmit=e=>{
  e.preventDefault()
  for(const el of [$('#title'),$('textarea')])if(!el.value.trim()){el.setCustomValidity('Enter a value.');el.reportValidity();return}
  const c={id:101+cases.length,uid:actor.uid,name:actor.full,role:actor.role,i:Number($('#market').value),title:$('#title').value.trim(),body:$('textarea').value.trim(),state:'Open',reply:'',time:new Date().toISOString()}
  if(!persist('complaints',[c,...cases]))return
  cases.unshift(c);logEvent('Complaint submitted','C-'+c.id)
  message='Complaint C-'+c.id+' submitted.';jump('case-'+c.id)
 }
}
function details(c){
 view.insertAdjacentHTML('beforeend',`<article><h3>${safe(c.title)}</h3><small>C-${c.id} · ${safe(c.name)} · ${c.role}${c.time?' · '+when(c.time):''}</small>
 <p><strong>${safe(nameOf(c))}</strong></p><p>${safe(c.body)}</p>${tag(c.state)}
 ${c.reply?'<div class="reply"><p><strong>Admin response</strong></p><p>'+safe(c.reply)+'</p></div>':''}
 ${admin?`<label>Status<select><option>Open</option><option>In review</option><option>Resolved</option></select></label>
 <label>Reply to user<textarea maxlength="1200" placeholder="Write your response…"></textarea></label>
 <div class="actions"><button>Save update</button>${c.i>=0?`<a class="pill soft" href="#moderate-${c.i}">Moderate</a>`:''}</div>`:''}</article><a href="#complaints">← All complaints</a>`)
 if(!admin)return
 const input=$('textarea'),state=$('select')
 state.value=c.state;input.value=c.reply
 state.onchange=input.oninput=()=>input.setCustomValidity('')
 $('button').onclick=()=>{
  if(state.value==='Resolved'&&!input.value.trim()){input.setCustomValidity('Include a reply before resolving.');input.reportValidity();return}
  const patch={...c,state:state.value,reply:input.value.trim()}
  if(!persist('complaints',cases.map(x=>x===c?patch:x)))return
  Object.assign(c,patch);logEvent('Complaint updated','C-'+c.id+' · '+c.state)
  message='Update saved. The sender can see the status and reply.';render()
 }
}
function moderation(focus){
 const ids=catalog.map((m,i)=>i).sort((a,b)=>Number(b===focus)-Number(a===focus))
 for(const i of ids){
  const m=catalog[i],open=cases.filter(c=>c.i===i&&c.state!=='Resolved')
  view.insertAdjacentHTML('beforeend',`<article><h3>${safe(m.name)}</h3><small>${safe(m.place)}</small>
  <div class="line">${tag(m.hidden?'Hidden':!listed(m)?'Owner suspended':lifecycle(m)==='Completed'?'Completed':intakeState(m)!=='Open'?'Intake closed':'Listed')}<button data-i="${i}" class="soft">${m.hidden?'Restore':'Hide'} listing</button></div>
  ${m.reason?'<p>Reason · '+safe(m.reason)+'</p>':''}
  <p>${open.length} unresolved complaint${open.length===1?'':'s'}</p>
  ${open.map(c=>`<p><a href="#case-${c.id}">C-${c.id} · ${safe(c.title)} →</a></p>`).join('')}</article>`)
 }
 view.querySelectorAll('[data-i]').forEach(btn=>btn.onclick=()=>{
  const i=Number(btn.dataset.i),m=catalog[i]
  const form=document.createElement('form')
  form.innerHTML=`<h3>${m.hidden?'Restore listing?':'Hide listing?'}</h3><p>Existing applications and receipts will be preserved. Suspended organisers remain hidden.</p><label>Reason<textarea required maxlength="400"></textarea></label><div class="actions"><button>Confirm</button><button type="button" class="soft">Cancel</button></div>`
  btn.disabled=true;btn.closest('article').append(form);form.querySelector('textarea').focus()
  form.querySelector('[type=button]').onclick=()=>{form.remove();btn.disabled=false}
  form.oninput=e=>e.target.setCustomValidity('')
  form.onsubmit=e=>{
   e.preventDefault()
   const input=form.querySelector('textarea'),reason=input.value.trim()
   if(!reason){input.setCustomValidity('Enter a reason.');input.reportValidity();return}
   const patch={...m,hidden:!m.hidden,reason}
   if(!persist('catalog',catalog.map(x=>x===m?patch:x)))return
   Object.assign(m,patch)
   logEvent(m.hidden?'Listing hidden':'Listing restored',m.name+' · '+reason)
   message=m.name+(m.hidden?' hidden.':' restored.');render()
  }
 })
}
function activity(){
 filterUI('Search activity',['All roles','admin','organiser','vendor'],(hit,role)=>historyItems().filter(r=>(!role||role===r.role)&&hit([r.user,r.action,r.subject].join(' '))).map(r=>`<article><h3>${safe(r.action)}</h3><small>${safe(r.user)} · ${r.role} · ${when(r.time)}</small><p>${safe(r.subject)}</p></article>`).join(''))
}
function configure(){
 const labels={vendor:'Vendor registration',organiser:'Organiser registration',applications:'New stall applications'}
 view.insertAdjacentHTML('beforeend',`<form><h3>Platform access</h3>${Object.entries(labels).map(([k,t])=>`<label>${t}<select name="${k}"><option>Open</option><option>Paused</option></select></label>`).join('')}<p>Existing accounts and requests remain accessible.</p><button>Save settings</button></form>`)
 const form=$('form')
 for(const s of form.querySelectorAll('select'))s.value=settings()[s.name]||'Open'
 form.onsubmit=e=>{
  e.preventDefault()
  const values=Object.fromEntries(new FormData(form))
  if(!persist('settings',values))return
  logEvent('Settings updated',Object.keys(values).map(k=>labels[k]+' · '+values[k]).join(' / '))
  message='Platform settings saved.';render()
 }
}
const decimal=cents=>(cents/100).toFixed(2)
const money=(b,n=b.total)=>b.currency==='Free'?'Free':b.currency+(b.currency.length>1?' ':'')+decimal(n).replace(/\.00$/,'')
const status=a=>a.bill.total===0?'Free':a.paid?'Paid':'Unpaid'
const marketOptions=()=>'<option value="">All markets</option>'+catalog.map((m,i)=>`<option value="${i}">${safe(m.name)}</option>`).join('')
function exportCSV(rows){
 const cell=x=>{
  let value=String(x??'')
  if(/^\s*[=+@-]/.test(value))value="'"+value
  return '"'+value.replaceAll('"','""')+'"'
 }
 const data=[['Application','Market','Business','Status','Stall','Currency','Days','Total','Payment','Received','Outstanding','Method','Recorded UTC'],
 ...rows.map(a=>{const b=a.bill;return ['SF-'+a.id,b?.name||catalog[a.i].name,a.business,a.state,a.assigned,b?.currency,b?.days,b?decimal(b.total):'',b?status(a):'',b?decimal(a.paid?b.total:0):'',b?decimal(a.paid?0:b.total):'',a.payment?.method,a.payment?.time]})]
 const url=URL.createObjectURL(new Blob(['\uFEFF'+data.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
 const link=document.createElement('a')
 link.href=url;link.download='StallFlow_Global_Report.csv';logEvent('Report exported',rows.length+' applications');document.body.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(url),3000)
}
function report(){
 view.innerHTML=`<h1>Global reports</h1><p>Application outcomes and fees by currency.</p><select aria-label="Report market" id="scope">${marketOptions()}</select><div id="summary"></div>`
 function update(){
  const scope=$('#scope').value,rows=applications.filter(a=>(!scope||String(a.i)===scope))
  const counts=['Allocated','Pending','Rejected'].map(s=>rows.filter(a=>a.state===s).length)
  const totals=new Map()
  for(const a of rows){
   if(!a.bill||!a.bill.total)continue
   const {currency,total}=a.bill
   if(!totals.has(currency))totals.set(currency,[0,0])
   totals.get(currency)[a.paid?0:1]+=total
  }
  const colors=['#10654f','#ffce69','#c75143']
  $('#summary').innerHTML=`${metrics([['Markets',scope?1:catalog.length],['Requests',rows.length],['Allocated',counts[0]]])}
  <article><h3>Fees by currency</h3><table><thead><tr><th>Currency</th><th>Received</th><th>Outstanding</th></tr></thead><tbody>
  ${[...totals].map(([currency,[paid,unpaid]])=>`<tr><td>${currency}</td><td>${decimal(paid)}</td><td>${decimal(unpaid)}</td></tr>`).join('')||'<tr><td colspan="3">No chargeable stalls.</td></tr>'}</tbody></table></article>
  <article><h3>Application status</h3><div class="bar">${counts.map((n,i)=>`<div style="width:${100*n/(rows.length||1)}%;background:${colors[i]}"></div>`).join('')}</div>
  <div class="legend">${counts.map((n,i)=>`<span style="border-color:${colors[i]}">${n} ${['allocated','pending','rejected'][i]}</span>`).join('')}</div></article>
  <div class="actions"><button>Export CSV ↓</button><button class="cancel">Print report</button></div>`
  $('button').disabled=!rows.length
  $('button').onclick=()=>exportCSV(rows)
  $('.cancel').onclick=()=>window.print()
 }
 $('#scope').onchange=update
 update()
}
function render(){
 const hash=location.hash.slice(1),ticket=hash.match(/^case-(\d+)$/),focus=hash.match(/^moderate-(\d+)$/)
 const page=focus&&admin?'moderation':Object.hasOwn(tabs,hash)?hash:'complaints'
 const c=ticket&&cases.find(x=>x.id===Number(ticket[1])&&(admin||actor.uid===x.uid))
 const title=c?'Complaint details':({reports:'Global reports',moderation:'Market moderation',activity:'Activity log',settings:'System settings'})[page]||tabs[page]
 document.title='StallFlow | '+title
 window.scrollTo(0,0)
 document.querySelectorAll('nav a').forEach(a=>a.toggleAttribute('aria-current',a.hash==='#'+page))
 $('#notice').textContent=message;message=''
 view.innerHTML='<h1>'+title+'</h1>'
 if(c)return details(c)
 if(page==='complaints')return inbox()
 if(page==='new')return submitCase()
 if(!admin)return deny()
 if(page==='settings')configure()
 if(page==='activity')activity()
 if(page==='reports')report()
 if(page==='moderation')moderation(focus?Number(focus[1]):-1)
}
window.addEventListener('hashchange',render)
render()
}
