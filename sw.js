const C="changuito-19";
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(["./","precios.js","rapido.js","promos.js","img.js","nube.js"])));self.skipWaiting()});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("changuito-")&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET"||new URL(r.url).origin!==location.origin)return;
 const red=fetch(r,{cache:"no-cache"}).then(x=>{const y=x.clone();if(x.ok)e.waitUntil(caches.open(C).then(c=>c.put(r,y)));return x});
 const guardado=()=>caches.open(C).then(c=>c.match(r,{ignoreSearch:true}));e.waitUntil(red.catch(()=>{}));
 e.respondWith(Promise.race([red,new Promise(ok=>setTimeout(ok,r.mode==="navigate"?2500:900))]).then(x=>x||guardado().then(g=>g||red)).catch(()=>guardado()))});