function storageError(){if(!$('#notice'))document.body.insertAdjacentHTML('afterbegin','<p id="notice" role="alert">Browser storage unavailable or full. Changes may only last for this session.</p>')}
function write(key,value){
 try{const tx=db.transaction('data','readwrite');tx.onabort=storageError;tx.objectStore('data').put(value,key)}catch{storageError()}
}

let installPrompt
window.addEventListener('beforeinstallprompt',ev=>{ev.preventDefault();installPrompt=ev})
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>notice('Offline caching unavailable.'))
window.addEventListener('hashchange',readLink)
function zoom(ev){
 if(!ev.target.matches('main img'))return
 ev.preventDefault();ev.stopPropagation()
 popup('Illustration',`<div class="zoom">${picture(ev.target.src)}</div>`,true)
 $('.zoom img').onclick=()=>$('.zoom').classList.toggle('actual')
}
document.addEventListener('click',zoom,true)
document.addEventListener('keydown',ev=>{if(ev.key==='Enter')zoom(ev)},true)
async function start(){
 try{
  const existing=await indexedDB.databases?.()
  const legacy=existing?.find(entry=>entry.name==='cyberani-library')
  const req=indexedDB.open(legacy?.name??'exam-library',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('data')
  req.onerror=()=>{storageError();load({})}
  req.onsuccess=()=>{
   db=req.result
   const data={},cur=db.transaction('data').objectStore('data').openCursor()
   cur.onerror=()=>{storageError();load({})}
   cur.onsuccess=()=>{const c=cur.result;if(c){data[c.key]=c.value;c.continue()}else load(data)}
  }
 }catch{storageError();load({})}
}
$('#home').innerHTML=icon('library')+'<span>Exam Library</span>'
on('#home',()=>{if(!active){query=folder='';favoritesOnly=false}home()})
document.addEventListener('click',ev=>{
 const menu=$('#menu')
 if(menu&&(!menu.contains(ev.target)||ev.target.closest('.flyout button')))menu.open=false
},true)
document.addEventListener('keydown',ev=>{
 if(ev.key==='Escape'&&$('#menu')?.open){
  $('#menu').open=false
  ev.stopImmediatePropagation()
  $('#menu summary').focus()
 }
},true)
function mast(title,items,extra=''){
 $('#mastTitle').textContent=title
 $('#mastTitle').title=title
 $('#actions').innerHTML=extra+'<details id="menu"><summary aria-label="Menu"><svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg><span>Menu</span></summary><div class="flyout">'+items+'</div></details>'
}
start()


