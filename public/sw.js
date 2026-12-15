// Service worker mínimo: deixa o app instalável e mostra uma página amigável sem internet.
// Os dados da agenda sempre vêm da rede (nada de horário desatualizado em cache).
const CACHE = "quadra-v2";
const OFFLINE = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add(OFFLINE)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((chaves) => Promise.all(chaves.filter((c) => c !== CACHE).map((c) => caches.delete(c))))
      .then(() => self.clients.claim()),
  );
});

const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));

// Ao voltar do segundo plano o celular costuma derrubar a primeira conexão (conexão velha,
// rede ainda acordando). Antes de dizer "sem internet", tenta mais duas vezes.
async function abrir(request) {
  const pausas = [700, 1500];
  for (let i = 0; ; i++) {
    try {
      return await fetch(request);
    } catch (erro) {
      if (i >= pausas.length) throw erro;
      await esperar(pausas[i]);
    }
  }
}

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate" || event.request.method !== "GET") return;
  event.respondWith(abrir(event.request).catch(() => caches.match(OFFLINE)));
});
