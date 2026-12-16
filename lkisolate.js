/*
 * lkisolate.js — registration half of the LithoKraft cross-origin
 * isolation shim. Written in-house for the lithokraft-net site
 * (Wet Wafer Works, 2026-12-16). Companion to lkcoi-sw.js; see that
 * file for the header policy and the reasoning behind it.
 *
 * What this does, in order:
 *   1. If the page is already cross-origin isolated (real server sent
 *      the headers, or the shim already did its work on a prior load),
 *      say so and stop.
 *   2. If service workers are unavailable (old browser, blocked, or a
 *      non-secure context), say so plainly: the threaded build cannot
 *      unlock here; the single-thread build is the path.
 *   3. Otherwise register lkcoi-sw.js from this script's own directory
 *      (the site root, so the worker's scope covers the whole site),
 *      and once the worker is active and controlling, reload exactly
 *      once so the document itself is re-fetched through the worker
 *      and arrives with isolation headers.
 *   4. If we already reloaded once and isolation still did not engage,
 *      do NOT loop. Say so plainly and stop.
 *
 * The verdict is published on window.__lkIsolation and, if the page has
 * an element with id "lk-mode", written into it as visible text so the
 * reader can see which mode the page is in without opening a console.
 */
(function () {
  'use strict';

  var verdict = {
    isolated: !!window.crossOriginIsolated,
    sharedArrayBuffer: typeof SharedArrayBuffer !== 'undefined',
    shim: 'not-run',
    detail: ''
  };
  window.__lkIsolation = verdict;

  function publish() {
    verdict.isolated = !!window.crossOriginIsolated;
    verdict.sharedArrayBuffer = typeof SharedArrayBuffer !== 'undefined';
    var text;
    if (verdict.isolated) {
      text = 'Mode: cross-origin isolated (threaded build unlocked).';
    } else if (verdict.shim === 'reloading') {
      text = 'Mode: isolation shim installed; reloading once to unlock the threaded build...';
    } else if (verdict.shim === 'failed') {
      text = 'Mode: not isolated. ' + verdict.detail + ' The single-thread build is the one that runs here.';
    } else if (verdict.shim === 'unavailable') {
      text = 'Mode: not isolated. ' + verdict.detail + ' The single-thread build is the one that runs here.';
    } else {
      text = 'Mode: checking isolation...';
    }
    var el = document.getElementById('lk-mode');
    if (el) el.textContent = text;
  }

  if (verdict.isolated) {
    verdict.shim = 'already-isolated';
    verdict.detail = 'The document arrived with isolation headers.';
    publish();
    return;
  }

  if (!('serviceWorker' in navigator)) {
    verdict.shim = 'unavailable';
    verdict.detail = 'This browser does not offer service workers.';
    publish();
    return;
  }

  var RELOAD_KEY = 'lkcoi-reloaded';
  var alreadyReloaded = false;
  try { alreadyReloaded = sessionStorage.getItem(RELOAD_KEY) === '1'; } catch (e) { /* private mode */ }

  var swUrl;
  if (document.currentScript && document.currentScript.src) {
    swUrl = new URL('lkcoi-sw.js', document.currentScript.src);
  } else {
    swUrl = new URL('/lkcoi-sw.js', location.origin);
  }

  function reloadOnce() {
    if (alreadyReloaded) {
      verdict.shim = 'failed';
      verdict.detail = 'The shim is active but isolation did not engage in this browser.';
      publish();
      return;
    }
    try { sessionStorage.setItem(RELOAD_KEY, '1'); } catch (e) { /* fall through */ }
    verdict.shim = 'reloading';
    publish();
    location.reload();
  }

  navigator.serviceWorker.register(swUrl).then(function (registration) {
    verdict.shim = 'registered';
    publish();
    if (navigator.serviceWorker.controller) {
      // A worker already controls this page but the document was not
      // isolated, which means this load predates control. Reload once
      // so the document itself comes through the worker.
      reloadOnce();
      return;
    }
    // First install: wait until the worker is active, then reload once.
    var worker = registration.installing || registration.waiting || registration.active;
    if (!worker) { reloadOnce(); return; }
    if (worker.state === 'activated') { reloadOnce(); return; }
    worker.addEventListener('statechange', function () {
      if (worker.state === 'activated') reloadOnce();
    });
    // Safety net: controllerchange is the ground truth that fetches
    // now pass through the worker.
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      reloadOnce();
    });
  }).catch(function (err) {
    verdict.shim = 'failed';
    verdict.detail = 'Service worker registration failed: ' + (err && err.message ? err.message : err);
    publish();
  });

  publish();
})();
