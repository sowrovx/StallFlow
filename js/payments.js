if(!permitted('payments')){deny()}else{
const view=$('#view')
const allocated=applications.filter(a=>a.bill&&(owns(a.i)||(current().role==="vendor"&&current().uid===a.owner)))
const decimal=cents=>(cents/100).toFixed(2)
const money=(b,n=b.total)=>b.currency==='Free'?'Free':b.currency+(b.currency.length>1?' ':'')+decimal(n).replace(/\.00$/,'')
const status=a=>a.bill.total===0?'Free':a.paid?'Paid':'Unpaid'
const marketOptions=()=>'<option value="">All markets</option>'+ownedOptions()
let market='',filter='',notice=''
function drawList(){
 const rows=allocated.filter(a=>(!filter||filter===status(a))&&(!market||market===String(a.i))).sort((a,b)=>Number(status(b)==='Unpaid')-Number(status(a)==='Unpaid'))
 $('#rows').innerHTML=rows.map(a=>{
  const due=status(a)==='Unpaid'
  return `<a class="entry" href="#${due?'record':'receipt'}-${a.id}"><img alt="" src="${poster(a.i)}"><div><small>SF-${a.id}　/　${a.assigned}</small>
  <h2>${safe(a.bill.name)}</h2><small>${safe(a.business)}</small></div>
  <div class="price">${money(a.bill)}</div><span class="tag ${due?'Pending':'Allocated'}">${status(a)}</span>
  <span class="pill dark">${due?'Record payment':'View receipt'} →</span></a>`
 }).join('')||'<article>No matching payments.</article>'
}
function payments(){
 view.innerHTML=`<h1>Payment management</h1><p>Track payments for allocated stalls.</p>
 ${metrics([['Allocated',allocated.length],['Paid',allocated.filter(a=>status(a)==='Paid').length],['Unpaid',allocated.filter(a=>status(a)==='Unpaid').length]])}
 <div class="tools"><select id="filter" aria-label="Payment status"><option value="">All payments</option><option>Paid</option><option>Unpaid</option><option>Free</option></select><select id="market" aria-label="Market">${marketOptions()}</select></div><div id="rows"></div>`
 $('#filter').value=filter;$('#market').value=market
 $('#filter').onchange=e=>{filter=e.target.value;drawList()}
 $('#market').onchange=e=>{market=e.target.value;drawList()}
 drawList()
}
function payment(a,vendor){
 const due=status(a)==='Unpaid',b=a.bill,p=a.payment
 if(vendor&&(a.owner!==ownerOf(store.read('vendor'))||due)){
  view.innerHTML='<p>Receipt unavailable.</p><a href="vendor.html#tracking">My applications</a>';return
 }
 const fields=[['Business',safe(a.business)],['Stall',a.assigned],['Application','SF-'+a.id],['Market dates',safe(b.date)]]
 if(a.originalCode)fields.push(['Previous stall code',a.originalCode])
 if(due)fields.push(['Method','<select id="method" aria-label="Method"><option>Cash</option><option>Bank transfer</option><option>Card</option></select>'],['Reference','<input maxlength="60" id="ref" placeholder="Optional" aria-label="Reference">'])
 else if(p)fields.push(['Method',safe(p.method)],['Reference',safe(p.ref||'None')],['Recorded',safe(new Date(p.time).toLocaleString('en-GB'))])
 view.innerHTML=`<h1>${due?'Record payment':'Payment receipt'}</h1>
 <p>${due?'Demo only. Record a full payment already received. No money will be moved.':'StallFlow · Demo receipt / SF-'+a.id}</p>
 <div class="split"><div class="amount"><b>${due?'AMOUNT DUE':b.total?'PAID':'NO FEE'}</b><h2>${money(b)}</h2>
 ${money(b,b.daily)} × ${b.days} day${b.days===1?'':'s'}</div>
 <article><h2>${safe(b.name)}</h2><dl>${fields.map(([l,v])=>`<dt>${l}</dt><dd>${v}</dd>`).join('')}</dl>
 <div class="actions"><button>${due?'Confirm payment':'Print receipt'}</button>
 <a class="pill" href="${vendor?'vendor.html#application-'+a.i:'#payments'}">${due?'Cancel':'Back'}</a></div></article></div>`
 $('button').onclick=()=>{
  if(!due)return window.print()
  if(a.paid)return
  a.payment={method:$('#method').value,ref:$('#ref').value.trim(),time:new Date().toISOString()}
  a.paid=true
  saveApplications()
  logEvent('Payment recorded','SF-'+a.id)
  filter=''
  notice='Payment recorded for SF-'+a.id+'.'
  const link=document.createElement('a');link.href='#receipt-'+a.id;view.append(link);link.click()
 }
}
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
 link.href=url;link.download='StallFlow_Report.csv';document.body.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(url),3000)
}
function report(){
 view.innerHTML=`<h1>Market reports</h1><p>Application outcomes and fees by currency.</p><select aria-label="Report market" id="scope">${marketOptions()}</select><div id="summary"></div>`
 function update(){
  const scope=$('#scope').value,rows=applications.filter(a=>owns(a.i)&&(!scope||String(a.i)===scope))
  const counts=['Allocated','Pending','Rejected'].map(s=>rows.filter(a=>a.state===s).length)
  const totals=new Map()
  for(const a of rows){
   if(!a.bill||!a.bill.total)continue
   const {currency,total}=a.bill
   if(!totals.has(currency))totals.set(currency,[0,0])
   totals.get(currency)[a.paid?0:1]+=total
  }
  const colors=['#10654f','#ffce69','#c75143']
  $('#summary').innerHTML=`${metrics([['Requests',rows.length],['Allocated',counts[0]],['Pending',counts[1]]])}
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
 if(!permitted('payments'))return deny()
 window.scrollTo(0,0)
 const match=location.hash.match(/^#(record|receipt|vendor)-(\d+)$/)
 const item=match&&allocated.find(a=>a.id===Number(match[2]))
 const reports=location.hash==='#reports'
 $('nav').hidden=$('header .top>a:last-child').hidden=match?.[1]==='vendor'
 document.querySelectorAll('nav a').forEach((el,i)=>el.toggleAttribute('aria-current',!!i===reports))
 $('#notice').textContent=notice;notice=''
 document.title='StallFlow | '+(reports?'Reports':'Payments')
 if(!item&&current().role==="vendor")return deny()
 if(item)payment(item,match[1]==='vendor')
 else if(reports)report()
 else payments()
}
window.addEventListener('hashchange',render)
render()

}