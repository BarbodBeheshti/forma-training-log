const namePrefix='forma-'+self.registration.scope+'-',version=namePrefix+'v4'
const files=['offline.html','manifest.webmanifest','icons.js','muscles.js','engine.js','config.js','sync.js','programme.js?v=4','report.js?v=4','forma.js?v=4','forma.css','plates.webp','favicon.svg','icon192.png','icon512.png','apple.png','display.woff','inter.woff','bold.woff'].map(f=>new URL(f,self.registration.scope).href)
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(files)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(x=>x.startsWith(namePrefix)&&x!==version).map(x=>caches.delete(x)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const req=e.request,u=new URL(req.url);if(req.method!=='GET'||u.origin!==self.location.origin)return
 if(req.mode==='navigate' && [self.registration.scope,self.registration.scope+'index.html'].includes(u.origin+u.pathname))e.respondWith(fetch(req).catch(()=>caches.match(files[0])))
 else if(files.includes(req.url))e.respondWith(caches.match(req).then(r=>r||fetch(req)))
})
