/*
 * lkcoi-sw.js — LithoKraft cross-origin isolation shim (service worker).
 *
 * Written in-house for the lithokraft-net site (Wet Wafer Works, 2026-12-16).
 * It implements the well-known service-worker isolation technique from
 * scratch: GitHub Pages (and plain static hosts generally) cannot send
 * Cross-Origin-Opener-Policy / Cross-Origin-Embedder-Policy headers, so
 * this worker re-serves every same-origin response with those headers
 * attached. Once the page is controlled by this worker and reloaded,
 * window.crossOriginIsolated becomes true and SharedArrayBuffer (needed
 * by the threaded LithoKraft build) unlocks.
 *
 * Header choice: COOP "same-origin" + COEP "require-corp". require-corp
 * is the pairing the engine's own lkboot README prescribes for serving
 * this build, and this site loads no cross-origin subresources at all
 * (every script, module, wasm and pack file is same-origin), so the
 * strict variant costs nothing here. "credentialless" would only relax
 * rules for cross-origin embeds we do not have, and it changes fetch
 * credential semantics; we deliberately do not use it.
 *
 * Cross-Origin-Resource-Policy: same-origin is stamped as well so the
 * policy set is complete and explicit for any future embedder.
 *
 * The worker never caches, never rewrites bodies, and passes redirects
 * and opaque responses through untouched. If anything about the fetch
 * fails, the network error stands as-is: the shim must never be the
 * reason the game does not load.
 */

self.addEventListener('install', (event) => {
  // Take over as soon as we are installed; there is no old version whose
  // sessions need protecting on a static game site.
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;

  // Only GET is re-served. The site is read-only; anything else (there
  // should not be any) goes straight to the network untouched.
  if (request.method !== 'GET') return;

  // Chrome throws in respondWith for only-if-cached requests that are
  // not same-origin; let those go to the network as well.
  if (request.cache === 'only-if-cached' && request.mode !== 'same-origin') return;

  event.respondWith(
    fetch(request).then((response) => {
      // Opaque (status 0) and redirect responses cannot be safely
      // re-wrapped with a streamed body; pass them through. A redirect
      // target is fetched again through this worker, so the document
      // that finally lands still gets its headers.
      if (response.status === 0 || (response.status >= 300 && response.status < 400)) {
        return response;
      }
      const headers = new Headers(response.headers);
      headers.set('Cross-Origin-Opener-Policy', 'same-origin');
      headers.set('Cross-Origin-Embedder-Policy', 'require-corp');
      headers.set('Cross-Origin-Resource-Policy', 'same-origin');
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: headers,
      });
    })
  );
});
