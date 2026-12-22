
const featured=document.querySelector('#markets .grid')
document.querySelector('#markets .row+p').textContent=catalog.filter(m=>intakeState(m)==='Open').length+' events open'
featured.innerHTML=catalog.map((r,i)=>{
 if(!discoverable(r))return '' 
 const m=listing(r)
 return `<section><a style="display:block;font:inherit" href="markets.html#market-${i}"><div class="pic"><img alt="" src="${poster(i)}"></div>${m.name}<p>${m.date}<br>${m.place}</p><p>${intakeState(m)!=='Open'?'Intake closed':'View details →'}</p></a></section>`
}).join('')||'<p>No upcoming markets.</p>'


if(current()){
 const link=document.querySelector('a[href="account.html#login"]')
 link.href=homeFor(current());link.textContent='Dashboard'
 const second=document.querySelector('a[href="account.html#register"]')
 second.href='account.html#logout';second.textContent='Log out'
}

