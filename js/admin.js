if(!permitted('admin')){deny()}else{
const work=$('#workspace'),dialog=$('dialog')
const people=[...demos.filter(a=>a.role!=='admin'),
 {uid:'cedar',role:'vendor',business:'Cedar Kitchen',full:'Jamie Lee',phone:'10000005'},
 {uid:'harbour',role:'organiser',business:'Harbour Events',full:'Avery Chen',phone:'10000006'},
 ...accounts()
].map(a=>store.read((a.role==='vendor'?'profile-':'org-')+a.uid)||a)
const vendors=people.filter(a=>a.role==='vendor'),orgs=people.filter(a=>a.role==='organiser')
const status=a=>access(a.uid).suspended?'Suspended':a.role==='vendor'?'Active':access(a.uid).decision||(a.verified?'Verified':'Pending')
const owner=m=>orgs.find(o=>o.uid===m.org)?.business||'Unknown'
const visibility=m=>m.hidden?'Hidden':access(m.org).suspended?'Owner suspended':lifecycle(m)==='Completed'?'Completed':intakeState(m)!=='Open'?'Intake closed':'Listed'
const tag=s=>`<span class="tag ${['Verified','Listed','Active'].includes(s)?'Allocated':s==='Pending'?'Pending':'negative'}">${s}</span>`
let query='',filter='',section='',notice=''
function change(title,text,fn,reason=false){
 $('#confirmTitle').textContent=title
 $('#explanation').textContent=text
 $('#why').hidden=!reason
 const input=$('textarea')
 input.value='';input.setCustomValidity('');input.oninput=()=>input.setCustomValidity('')
 $('#cancel').onclick=()=>dialog.close()
 $('#confirm').onclick=()=>{
  if(reason&&!input.value.trim()){input.setCustomValidity('Enter a reason.');input.reportValidity();return}
  if(!permitted('admin'))return deny()
  fn(input.value.trim());dialog.close();render()
 }
 dialog.showModal()
}
function update(a,patch){
 store.write('access-'+a.uid, {...access(a.uid),...patch})
 logEvent('Account updated',a.business+' · '+status(a))
 notice=a.business+' · '+status(a)
 filter=''
}
function overview(){
 const pending=orgs.filter(a=>status(a)==='Pending')
 work.innerHTML=`<h1>Admin dashboard</h1><div class="actions" style="margin:10px 0 24px"><span>Platform overview</span><a href="platform.html" class="pill dark">Platform →</a></div>
 <div class="banner"><div><b>ORGANISER VERIFICATION</b><h2>${pending.length?pending.length+' request'+(pending.length===1?'':'s')+' to review':'All requests reviewed'}</h2></div>
 <a class="pill dark" href="${pending.length?'#verify-'+pending[0].uid:'#organisers'}">${pending.length?'Review request':'View organisers'} →</a></div>
 <div class="numbers"><a href="#vendors">Vendors<strong>${vendors.length}</strong></a><a href="#organisers">Organisers<strong>${orgs.length}</strong></a><a href="#markets">Markets<strong>${catalog.length}</strong></a><div>Applications<strong>${applications.length}</strong></div></div>
 <article><h3>Market activity</h3>${catalog.map(m=>`<div class="activity"><a href="#markets">${safe(m.name)}</a><span>${visibility(m)==='Listed'?m.left+' left':visibility(m)}</span></div>`).join('')}</article>`
}
function verify(a){
 work.innerHTML=`<a href="#organisers">← Organisers</a><h1 style="margin-top:24px">Verification request</h1><p>Check the details before you decide.</p>
 <article class="details"><h2>${safe(a.business)}</h2><dl><dt>Contact</dt><dd>${safe(a.full)}</dd><dt>Phone number</dt><dd>${safe(a.phone)}</dd><dt>Account type</dt><dd>Organiser</dd><dt>Verification</dt><dd>${tag(status(a))}</dd></dl>
 ${status(a)==='Rejected'?'<p>'+safe(access(a.uid).reason)+'</p>':''}
 <div class="actions">${status(a)==='Pending'?'<button id="approve">Approve</button><button id="reject" class="negative">Reject</button>':''}<a class="pill subtle" href="#organisers">Back</a></div></article>`
 if($('#approve')){
 $('#approve').onclick=()=>change('Approve organiser?',a.business+' will be able to create and manage markets.',()=>update(a,{decision:'Verified',reason:''}))
 $('#reject').onclick=()=>change('Reject request?',a.business+' will remain unable to create markets.',reason=>update(a,{decision:'Rejected',reason}),true)
 }
}
function rows(){
 const markets=section==='markets'
 const source=markets?catalog:section==='vendors'?vendors:[...orgs].sort((a,b)=>Number(status(b)==='Pending')-Number(status(a)==='Pending'))
 $('#rows').innerHTML=source.map((a,i)=>{
  const label=markets?a.name:a.business,who=markets?owner(a):a.full,state=markets?visibility(a):status(a)
  if((filter&&filter!==state)||![label,who,markets?a.place:a.phone].join(' ').toLowerCase().includes(query.toLowerCase().trim()))return ''
  const initials=label.split(/\s+/).slice(0,2).map(t=>Array.from(t)[0]).join('').toUpperCase()
  return `<article class="person">${markets?`<img alt="" src="${poster(i)}">`:`<div class="initials">${safe(initials)}</div>`}
  <div><h2>${safe(label)}</h2><small>${safe(who)} · ${safe(markets?a.place:a.phone)}</small></div>${tag(state)}
  <div class="actions">${markets?'':state==='Pending'||state==='Rejected'?`<a class="pill dark" href="#verify-${a.uid}">${state==='Pending'?'Review':'Decision'} →</a>`:''}
  <button class="subtle" data-index="${i}">${markets?'Moderate':state==='Suspended'?'Activate':'Suspend'}</button></div></article>`
 }).join('')||'<article>No matching records. Try another search or status.</article>'
 $('#rows').onclick=e=>{
  if(!e.target.matches('button[data-index]'))return
  const a=source[e.target.dataset.index]
  if(markets){
   navigateTo('platform.html#moderate-'+catalog.indexOf(a))
  }else{
   const suspended=status(a)==='Suspended'
   change(suspended?'Activate account?':'Suspend account?',a.business+(suspended?' will regain access under its existing verification status.':' will lose login access.'+(a.role==='organiser'?' Public listings will also be hidden.':'')),()=>update(a,{suspended:!suspended}))
  }
 }
}
function render(){
 if(dialog.open)dialog.close()
 const id=location.hash.slice(1)
 const applicant=id.startsWith('verify-')&&orgs.find(a=>a.uid===id.slice(7))
 const next=applicant?'organisers':['vendors','organisers','markets'].includes(id)?id:'overview'
 if(next!==section){filter='';query=''}
 section=next
 document.querySelectorAll('nav a').forEach(n=>n.toggleAttribute('aria-current',n.hash==='#'+section))
 window.scrollTo(0,0)
 $('#notice').textContent=notice;notice=''
 if(applicant)return verify(applicant)
 if(section==='overview')return overview()
 const [title,copy,options]={
 vendors:['Vendors','Manage vendor access.',['Active','Suspended']],
 organisers:['Organisers','Review requests and manage access.',['Pending','Verified','Rejected','Suspended']],
 markets:['All markets','Manage listings across all organisers.',['Listed','Hidden','Owner suspended','Intake closed','Completed']]
 }[section]
 work.innerHTML=`<h1>${title}</h1><p>${copy}</p><div class="filters"><input type="search" aria-label="Search ${section}" placeholder="Search ${section}"><select aria-label="Status"><option value="">All statuses</option>${options.map(t=>'<option>'+t+'</option>').join('')}</select></div><div id="rows"></div>`
 $('input').value=query;$('select').value=filter
 $('input').oninput=e=>{query=e.target.value;rows()}
 $('select').onchange=e=>{filter=e.target.value;rows()}
 rows()
}
window.addEventListener('hashchange',render)
render()
}
