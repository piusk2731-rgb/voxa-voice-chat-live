const CACHE_NAME = 'sarachat-v1'
const CORE_ASSETS = ['/voxa-voice-chat-live/','/voxa-voice-chat-live/manifest.webmanifest','/voxa-voice-chat-live/icon.svg','/voxa-voice-chat-live/room.jpg','/voxa-voice-chat-live/avatar-1.svg','/voxa-voice-chat-live/avatar-2.svg','/voxa-voice-chat-live/avatar-3.svg','/voxa-voice-chat-live/avatar-4.svg','/voxa-voice-chat-live/avatar-5.svg']

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)))
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))))
  self.clients.claim()
})

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return
  event.respondWith(
    fetch(event.request).then((response) => {
      const copy = response.clone()
      caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy))
      return response
    }).catch(() => caches.match(event.request))
  )
})
