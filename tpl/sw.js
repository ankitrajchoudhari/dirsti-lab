const V='__VER__',C='drishti-'+V
const PRE=['/','/app.js?v='+V,'/boot.js?v='+V,'/sans.woff2','/serif.woff2','/hi.woff2','/coffee.png','/astronaut.png','/ai.js']
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(PRE)).then(()=>self.skipWaiting()))})
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('drishti-')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))})
const timeout=(p,ms)=>Promise.race([p,new Promise((_,j)=>setTimeout(()=>j(Error('timeout')),ms))])
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url)
 if(r.method!=='GET'||u.origin!==location.origin)return
 if(r.mode==='navigate'){
  e.respondWith(timeout(fetch(r),5000).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put('/',cp))}return res}).catch(()=>caches.match('/')))
  return
 }
 e.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(res=>{
  if(res.ok&&/(\/wasm\/|model\.tflite|\.woff2$|\.png$|\.js$)/.test(u.pathname)){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}
  return res})))
})
