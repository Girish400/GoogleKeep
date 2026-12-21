// Precache only our versioned shell. Never cache Google traffic or note content.
const name='folio-shell-BUILD_ID'
const paths=['./','./manifest.webmanifest','./192.png','./512.png',/*assets*/].map(path=>new URL(path,self.registration.scope).href)
self.oninstall=e=>e.waitUntil(caches.open(name).then(cache=>cache.addAll(paths)))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('folio-shell-')&&k!==name).map(k=>caches.delete(k)))))
self.onfetch=e=>{
 if(e.request.method==='GET'&&paths.includes(e.request.url))e.respondWith(caches.open(name).then(async cache=>await cache.match(e.request)||fetch(e.request)))
}
