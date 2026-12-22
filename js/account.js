const normalize=s=>s.replace(/[ ()+-]/g,'')
async function verifier(value,salt){
 const encoder=new TextEncoder()
 const key=await crypto.subtle.importKey('raw',encoder.encode(value),'PBKDF2',false,['deriveBits'])
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:encoder.encode(salt),iterations:600000},key,256)
 return Array.from(new Uint8Array(bits)).join('-')
}
function show(){
 let page=location.hash.slice(1)||'login'
 if(page==='logout'){signOut();page='login'}
 const actor=current(),area=$('section')
 const org=page==='organiser',reg=org||page==='vendor',reset=page==='forgot',choose=page==='register'
 const panel=page==='pending'&&actor?.role==='organiser'&&!actor.verified
 window.scrollTo(0,0)
 $('h2').innerHTML=org||page==='pending'?'Bring your market<br>to life.':'Back to the<br>market.'
 $('aside p').textContent='One account. Your own dashboard.'
 const title=panel?'Organiser dashboard':choose?'Choose your role':reset?'Forgot password?':org?'Organiser registration':reg?'Vendor registration':'Welcome back'
 document.title='StallFlow | '+title
 area.innerHTML=(panel?'':`<nav><a href="#login" ${!reg&&!choose?'aria-current="page"':''}>Log in</a><a href="#register" ${reg||choose?'aria-current="page"':''}>Register</a></nav>`)+`<h1>${title}</h1>`
 if(panel){
  const review=access(actor.uid)
  area.insertAdjacentHTML('beforeend','<p id="identity"></p><div class="status"><h3></h3><div id="info"></div></div><a class="switch" href="#logout">Log out</a>')
  $('.status h3').textContent=review.decision==='Rejected'?'Verification rejected':'Verification pending'
  $('#info').textContent=review.decision==='Rejected'?review.reason:'Market tools unlock after approval.'
  $('#identity').textContent=actor.business||actor.full
  return
 }
 if(choose){
  area.insertAdjacentHTML('beforeend','<p>How will you use StallFlow?</p><a class="choice" href="#vendor"><strong>Vendor →</strong>Find a market and apply for a stall.</a><a class="choice" href="#organiser"><strong>Organiser →</strong>Create markets and manage stalls.</a><a class="switch" href="#login">Already registered? Log in</a>')
  return
 }
 if(reg&&settings()[page]==='Paused'){
  area.insertAdjacentHTML('beforeend','<p>Registration for this role is temporarily paused.</p><a class="switch" href="#login">Back to login</a>');return
 }
 const items=[['full','Full name','Your full name'],['business',org?'Organisation name':'Business name',org?'Your organisation':'Your stall or business'],['phone','Phone number','+60 12 345 6789','tel'],['pass','Password',reg?'At least 8 characters':'Enter your password','password'],['repeat','Confirm password','Repeat your password','password']]
 const fields=(reg?items:reset?items.slice(2,3):items.slice(2,4)).map(([id,label,hint,type='text'])=>`<label for="${id}">${label}</label><div class="field"><input id="${id}" type="${type}" class="${type==='password'?'secret':''}" required maxlength="${type==='password'?128:80}" placeholder="${hint}">${type==='password'?'<button type="button" class="toggle">Show</button>':''}</div>`).join('')
 area.insertAdjacentHTML('beforeend',`<p>${reset?'Enter your registered phone number.':org?'Create and manage your own markets.':reg?'Apply for stalls and track your requests.':'Log in to access your dashboard.'}</p>
 <form autocomplete="off">${fields}
 ${reg||reset?'':'<a href="#forgot" class="forgot">Forgot password?</a>'}
 <button class="primary">${reset?'Preview reset request':reg?'Create '+page+' account':'Log in'} →</button>
 <output role="status"></output></form>
 ${reg||reset?'<a class="switch" href="#'+(reset?'login':'register')+'">← '+(reset?'Back to login':'Change role')+'</a>':
 '<div class="demo-box"><h3>Try a demo account</h3><div class="demos">'+demos.map((a,i)=>'<button data-demo="'+i+'">'+a.name+'</button>').join('')+'</div></div>'}
 <small>Session demo · Use fictitious details only.</small>`)
 document.querySelectorAll('[data-demo]').forEach(b=>b.onclick=()=>enter(demos[b.dataset.demo]))
 document.querySelectorAll('.toggle').forEach(b=>{
  const x=b.previousElementSibling
  b.setAttribute('aria-label','Show '+x.labels[0].textContent);b.setAttribute('aria-pressed','false')
  b.onclick=()=>{b.setAttribute('aria-pressed',String(x.type==='password'));x.type=x.type==='password'?'text':'password';b.textContent=x.type==='password'?'Show':'Hide'}
 })
 const form=$('form'),phone=$('#phone'),out=$('output')
 form.oninput=e=>{out.textContent='';for(const x of form.querySelectorAll('input'))x.setCustomValidity('')}
 form.onsubmit=async e=>{
  e.preventDefault()
  for(const x of form.querySelectorAll('input'))if(!x.value.trim())x.setCustomValidity('Enter a value.')
  const number=normalize(phone.value)
  if(!/^\+?[0-9 ()-]+$/.test(phone.value.trim())||!/^\d{7,15}$/.test(number))phone.setCustomValidity('Enter a phone number with 7 to 15 digits.')
  if(reg&&$('#pass').value.length<8)$('#pass').setCustomValidity('Use at least 8 characters.')
  if(reg&&$('#repeat').value!==$('#pass').value)$('#repeat').setCustomValidity('Passwords do not match.')
  if(!form.reportValidity())return
  if(reset){out.textContent='Demo request complete. No SMS was sent and your password has not changed.';return}
  const list=accounts(),found=list.find(a=>a.phone===number)
  if(reg&&(found||demos.some(a=>a.phone===number)||['10000005','10000006'].includes(number))){out.textContent='This number is already registered or reserved. Try logging in.';return}
  const pw=$('#pass').value
  const submit=$('.primary')
  const previous=submit.textContent
  submit.disabled=true
  submit.setAttribute('aria-busy','true')
  submit.textContent=reg?'Creating account…':'Signing in…'
  try{
   if(reg){
    const record={role:page,full:$('#full').value.trim(),business:$('#business').value.trim(),goods:'',phone:number,verified:false,sample:false,uid:crypto.randomUUID()}
    const check=await verifier(pw,record.uid)
    if(!form.isConnected)return
    store.write('accounts', [...list,{...record,check}])
    logEvent('Account registered','',record)
    enter(record)
   }else if(found&&await verifier(pw,found.uid)===found.check){
    if(form.isConnected){const {check,...record}=found;enter(record)}
   }else out.textContent='Phone number or password did not match. For a sample login, choose a demo account below.'
  }catch(err){out.textContent='Use a current browser on localhost or HTTPS for this session demo.'}
  finally{submit.disabled=false;submit.removeAttribute('aria-busy');submit.textContent=previous}
 }
}
window.addEventListener('hashchange',show)
window.addEventListener('pageshow',e=>{if(e.persisted)show()})
show()
