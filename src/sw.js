/* keeps the app on the phone, and receives photos from the Share menu */
const V='/*VERSION*/',SHELL='emulsion-shell-'+V,PARTS='emulsion-parts',KEEP=new Set(/*PARTS*/);
const FILES=['./','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(SHELL).then(c=>c.addAll(FILES.map(u=>new Request(u,{cache:'reload'}))))));
self.addEventListener('message',e=>{if(e.data==='go')self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('emulsion-shell-')&&k!==SHELL)await caches.delete(k);const c=await caches.open(PARTS);for(const r of await c.keys()){const u=new URL(r.url);if(!KEEP.has(u.pathname.split('/').pop()+u.search))await c.delete(r)}await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(u.origin!==location.origin)return;
 if(r.method==='POST'&&u.pathname.endsWith('/share')){e.respondWith((async()=>{const f=(await r.formData()).getAll('photos').filter(x=>x&&x.size),c=await caches.open('emulsion-shared');let i=0;for(const x of f)await c.put(`./shared-${Date.now()}-${i++}`,new Response(x,{headers:{'content-type':x.type||'application/octet-stream','x-name':encodeURIComponent(x.name||'Shared.jpg')}}));return Response.redirect('./?shared=1',303)})());return}
 if(r.method!=='GET')return;
 if(r.mode==='navigate'){e.respondWith(caches.match('./',{cacheName:SHELL}).then(m=>m||fetch(r)));return}
 if(u.pathname.includes('/assets/')){e.respondWith((async()=>{const c=await caches.open(PARTS),m=await c.match(r);if(m)return m;const n=await fetch(r);if(n.ok)e.waitUntil(c.put(r,n.clone()).catch(()=>{}));return n})());return}
 e.respondWith(caches.match(r,{cacheName:SHELL}).then(m=>m||fetch(r)))});
