document.body.dataset.page = document.currentScript.dataset.page;
(() => {
 const menu=document.querySelector('#mainMenu'), toggle=document.querySelector('.menu-toggle')
 if(menu && toggle){
  function expand(open){
   menu.toggleAttribute('data-open',open)
   toggle.setAttribute('aria-expanded',String(open))
  }
  toggle.onclick=()=>expand(!menu.hasAttribute('data-open'))
  document.addEventListener('click',e=>{if(!toggle.contains(e.target))expand(false)})
  document.addEventListener('keydown',e=>{
   if(e.key==='Escape' && menu.hasAttribute('data-open')){expand(false);toggle.focus()}
  })
  document.addEventListener('focusin',e=>{if(!menu.contains(e.target)&&e.target!==toggle)expand(false)})
 }
 function heading(){
  const h=[...document.querySelectorAll('h1,main')].find(el=>el.tagName==='H1'&&el.offsetWidth)||document.querySelector('main')
  if(h){h.tabIndex=-1;h.focus({preventScroll:true})}
  return h
 }
 const skip=document.createElement('a')
 skip.className='skip-link'
 skip.href='#content'
 skip.textContent='Skip to content'
 skip.onclick=e=>{e.preventDefault();e.stopPropagation();heading()?.scrollIntoView({block:'start'})}
 document.body.prepend(skip)
 const errors=new Map()
 let serial=0
 function clear(field){
  const error=errors.get(field)
  if(!error)return
  error.remove()
  errors.delete(field)
  field.removeAttribute('aria-invalid')
  const ids=field.getAttribute('aria-describedby')?.split(' ').filter(id=>id!==error.id).join(' ')
  if(ids)field.setAttribute('aria-describedby',ids)
  else field.removeAttribute('aria-describedby')
 }
 document.addEventListener('invalid',e=>{
  const field=e.target
  if(!field.validationMessage)return
  clear(field)
  const error=document.createElement('span')
  error.className='field-error'
  error.id='validation-'+ ++serial
  error.textContent=field.validationMessage
  const box=field.closest('.field')||field.closest('label')||field
  box.after(error)
  field.setAttribute('aria-invalid','true')
  field.setAttribute('aria-describedby',((field.getAttribute('aria-describedby')||'')+' '+error.id).trim())
  errors.set(field,error)
 },true)
 for(const type of ['input','change'])document.addEventListener(type,e=>clear(e.target),true)
 function update(){
  for(const [field,error] of errors)if(!field.isConnected||!error.isConnected)clear(field)
  document.querySelectorAll('a[aria-current=""]').forEach(a=>a.setAttribute('aria-current','page'))
  document.querySelectorAll('a').forEach(a=>{if(a.textContent.trim().startsWith('←'))a.classList.add('back-link')})
  document.querySelectorAll('#notice,output[role=status]').forEach(el=>{
   const msg=el.textContent
   el.dataset.kind=/did not match|already registered|suspended|storage full|use a current|locked|failed|invalid|cannot|unable|expired|please |required|not available|could not/i.test(msg)?'error':/demo request|no changes/i.test(msg)?'info':'success'
  })
 }
 update()
 new MutationObserver(update).observe(document.body,{childList:true,subtree:true,characterData:true})
 window.addEventListener('hashchange',()=>{
  for(const field of errors.keys())clear(field)
  if(document.body.dataset.page!=='index')requestAnimationFrame(()=>{heading();window.scrollTo(0,0)})
 })
})()
