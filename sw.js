const V='ds-5',KEEP=[V,'ds-media','ds-stt'];
const STT_RUNTIME='https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js';
self.addEventListener('install',e=>{self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>!KEEP.includes(x)).map(x=>caches.delete(x)))).then(()=>clients.claim())));
/* these two headers allow several threads, which makes the speech check fast */
const own=r=>{if(!r.body||r.status!==200)return r;const h=new Headers(r.headers);h.set('Cross-Origin-Opener-Policy','same-origin');h.set('Cross-Origin-Embedder-Policy','require-corp');h.set('Cross-Origin-Resource-Policy','same-origin');return new Response(r.body,{status:200,headers:h})};
const kept=async(name,p)=>{const c=await caches.open(name),h=await c.match(p);if(h)return h;const r=await fetch(p);if(r.status===200)await c.put(p,r.clone()).catch(()=>{});return r};
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;
 if(u.href===STT_RUNTIME&&e.request.mode==='cors'){e.respondWith(kept('ds-stt',STT_RUNTIME));return}
 if(u.origin!==location.origin)return;
 if(/\/(a|img|fonts)\//.test(u.pathname)){e.respondWith(caches.open('ds-media').then(async c=>{const h=await c.match(u.pathname);if(h)return h;const r=await fetch(u.pathname);if(r.status===200)c.put(u.pathname,r.clone());return r}));return}
 if(/\/stt\/.+\.(onnx|wasm|mjs|json|min\.js)$/.test(u.pathname)){e.respondWith(kept('ds-stt',u.pathname).then(own));return}
 e.respondWith(caches.open(V).then(async c=>{try{const r=await fetch(e.request,{cache:'no-cache'});if(r.ok)c.put(e.request,r.clone());return own(r)}catch(x){const h=(await c.match(e.request,{ignoreSearch:true}))||(await c.match('./'));return h?own(h):Response.error()}}))});
