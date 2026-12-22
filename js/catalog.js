const catalog=store.read('catalog')||[
 {name:'Riverside Night Market',place:'Kuala Lumpur, Malaysia',start:'2026-12-26',end:'2026-12-26',opens:'17:00',closes:'22:00',fee:'RM 80',left:12,goods:'Food, drinks and local crafts'},
 {name:'Street Food Festival',place:'London, UK',start:'2027-01-29',end:'2027-01-31',opens:'16:00',closes:'22:00',fee:'£45',left:8,goods:'Prepared food and drinks'},
 {name:'Weekend Makers Market',place:'Alor Setar, Kedah, Malaysia',start:'2027-02-25',end:'2027-02-27',opens:'15:00',closes:'21:00',fee:'RM 60',left:16,goods:'Handmade goods and artwork'}
]
// Compare wall-clock dates in the organiser's selected market time zone.
const clocks=new Map()
function localMinute(zone,now=new Date()){
 if(!clocks.has(zone))clocks.set(zone,new Intl.DateTimeFormat('en-GB',{
  timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'
 }))
 const p=Object.fromEntries(clocks.get(zone).formatToParts(now).map(({type,value})=>[type,value]))
 return p.year+'-'+p.month+'-'+p.day+'T'+p.hour+':'+p.minute
}
function marketEnd(m){return m.end+'T'+m.closes}
function lifecycle(m,now=new Date()){
 const t=localMinute(m.zone,now)
 if(t>=marketEnd(m))return 'Completed'
 return t<m.start+'T'+m.opens?'Upcoming':'Ongoing'
}
function intakeState(m){
 if(lifecycle(m)==='Completed')return 'Completed'
 if(m.deadline&&localMinute(m.zone)>=m.deadline)return 'Deadline passed'
 if(!listed(m))return 'Hidden'
 if(settings().applications==='Paused')return 'Paused'
 return m.closed?'Closed':'Open'
}
function discoverable(m){return listed(m)&&lifecycle(m)!=='Completed'}
function monthKeys(m){
 const keys=[]
 let [y,n]=m.start.split('-').map(Number)
 while(y<=9999){
  const key=String(y).padStart(4,'0')+'-'+String(n).padStart(2,'0')
  if(key>m.end.slice(0,7))break
  keys.push(key)
  if(++n>12){n=1;y++}
 }
 return keys
}
function monthLabel(key){
 return new Intl.DateTimeFormat('en-GB',{month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(key+'-01T12:00:00Z'))
}
const bookingFields=['name','place','start','end','opens','closes','zone','fee']
function hasBookings(i){return applications.some(a=>a.i===i)}
function stallCode(position){return String.fromCharCode(65+Math.floor(position/4))+'0'+(position%4+1)}

const safe=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const day=d=>new Date(d+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})
function listing(m){
 const date=m.start===m.end?day(m.start):(m.start.slice(0,7)===m.end.slice(0,7)?Number(m.start.slice(-2)):day(m.start))+' – '+day(m.end)
 return {...m,name:safe(m.name),place:safe(m.place),fee:safe(m.fee),goods:safe(m.goods),date,time:m.opens+' – '+m.closes}
}
const fallback='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 240"><rect width="360" height="240" fill="#ffde92"/><path d="M98 112h164v84H98z" fill="#171513"/><path d="M110 117h140v44H110z" fill="#fff4df"/><path d="M82 103l26-54h144l26 54z" fill="#f47b45"/><path d="M110 103l18-54h25l-8 54zm70 0V49h26l9 54zm68 0-18-54h22l26 54z" fill="#fff7ed"/><path d="M82 103h196" stroke="#171513" stroke-width="6"/><circle cx="180" cy="140" r="13" fill="#f47b45"/></svg>')
function poster(i){return catalog[i]?.cover||defaultPoster(i)}
function defaultPoster(i){return i<3?`assets/market-${i}.png`:fallback}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
const ownerOf=u=>u?.uid||'sample'
const applications=store.read('applications')||
 ['B02','A03','D01'].map((stall,i)=>({id:101+i,i,owner:'sample',full:'Sara Ali',business:'Sunrise Bakes',goods:'Bread and pastries',stall,state:i?'Pending':'Allocated',assigned:i?'':'A12',paid:!i}))
if(!store.has('applications')){
 applications[0].payment={method:'Cash',ref:'DEMO-101',time:'2026-12-20T08:00:00Z'}
 applications.push({id:104,i:1,owner:'cedar',full:'Jamie Lee',business:'Cedar Kitchen',goods:'Prepared food',stall:'B03',state:'Allocated',assigned:'B03',paid:false})
}
function snapshotFee(m){
 const days=1+Math.round((Date.parse(m.end)-Date.parse(m.start))/86400000)
 const parts=m.fee.match(/^([^0-9]+?)\s*([0-9.]+)$/)
 const currency=parts?parts[1].trim().toUpperCase():'Free'
 const daily=parts?Math.round(Number(parts[2])*100):0
 return {currency,days,daily,total:daily*days,name:m.name,date:listing(m).date}
}
// The old Riverside demo used A12 for the second cell. Retain its original receipt reference.
for(const a of applications){
 if(a.i===0&&a.assigned==='A12'){a.originalCode='A12';a.assigned=stallCode(1)}
 if(a.i===0&&a.stall==='A12')a.stall=stallCode(1)
}
for(const a of applications)if(a.state==='Allocated'&&!a.bill)a.bill=snapshotFee(catalog[a.i])
store.write('applications', applications)
const recordFor=(user,i)=>applications.find(a=>a.owner===ownerOf(user)&&a.i===i)
const saveApplications=()=>store.write('applications', applications)
catalog.forEach((m,i)=>{
 m.org??=i===2?'kedah':'organiser'
 m.zone??=i===1?'Europe/London':'Asia/Kuala_Lumpur'
 m.capacity??=16
 m.blocked??=[[6,8,15],[1,8,15,0,7,9,13]][i]||[]
})
function owns(i){const a=current();return !!a?.verified&&a.role==='organiser'&&catalog[i]?.org===a.uid}
function ownedOptions(){return catalog.map((m,i)=>owns(i)?`<option value="${i}">${safe(m.name)}</option>`:'').join('')}
function layout(i){
 const reserved=catalog[i].blocked
 const allocated=applications.filter(a=>a.i===i&&a.state==='Allocated').map(a=>a.assigned)
 return Array.from({length:catalog[i].capacity},(_,z)=>{
  const code=stallCode(z)
  return {code,allocated:allocated.includes(code),taken:reserved.includes(z)||allocated.includes(code)}
 })
}
const available=i=>layout(i).filter(x=>!x.taken).map(x=>x.code)
catalog.forEach((m,i)=>m.left=available(i).length)
