
const cacheName='exam-library-v3.2.0'
const shell=['./','index.html','assets/css/styles.css','assets/css/study.css','assets/images/books.svg','manifest.webmanifest','assets/images/icon-192.png','assets/images/icon-512.png','assets/vendor/fflate.js','assets/vendor/fzstd.js','assets/vendor/sql.js','assets/js/samples.js','assets/js/model.js','assets/js/library.js','assets/js/editor.js','assets/js/session.js','assets/js/reports.js','assets/js/app.js','assets/js/import.js','exams/manifest.json']
self.addEventListener('install',ev=>ev.waitUntil(caches.open(cacheName).then(c=>c.addAll(shell)).then(()=>self.skipWaiting())))
self.addEventListener('activate',ev=>ev.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('exam-library-')&&key!==cacheName)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',ev=>{
 const url=new URL(ev.request.url)
 if(ev.request.method!=='GET'||!url.href.startsWith(self.registration.scope))return
 ev.respondWith((async()=>{
  const cache=await caches.open(cacheName)
  const hit=await cache.match(ev.request,{ignoreSearch:true})
  if(hit&&!url.pathname.endsWith('/manifest.json'))return hit
  try{
   const res=await fetch(ev.request)
   if(res.ok&&url.pathname.endsWith('/manifest.json'))await cache.put(ev.request,res.clone())
   return res
  }catch{return hit||Response.error()}
 })())
})










