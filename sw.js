const V='ds-3';
self.addEventListener('install',e=>{self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!=='ds-media').map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 if(/\/(a|img|fonts)\//.test(u.pathname)){e.respondWith(caches.open('ds-media').then(async c=>{const h=await c.match(u.pathname);if(h)return h;const r=await fetch(u.pathname);if(r.status===200)c.put(u.pathname,r.clone());return r}));return}
 e.respondWith(caches.open(V).then(async c=>{try{const r=await fetch(e.request,{cache:'no-cache'});if(r.ok)c.put(e.request,r.clone());return r}catch(x){return(await c.match(e.request,{ignoreSearch:true}))||(await c.match('./'))||Response.error()}}))});
