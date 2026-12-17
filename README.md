# lithokraft-net

The LithoKraft web build as a static website: the LithoLattice engine and the
LithoKraft game compiled to WebAssembly with stock clang against the in-house
LithoRoot sysroot (LithoLibC / LithoThread / LithoAbi). No Emscripten is linked,
loaded, or shipped anywhere in this site; the browser host (`lkboot/`) is
hand-written JavaScript modules, ours.

Build identity carried by the shipped binary:

- Engine rolling counter: **0.0.0.0.0.0.1.22**
- Game: **Alpha 0.0.3.13** (build 6 of the repo's decimal game counter, as
  stamped in the shipped binary)

This is the demo build (`-DLITHOKRAFT_DEMO_WORLDS=ON`): AC Flat is the
default world the game boots into, and the only world the world picker
lists; saving other worlds still works as before.

## Layout

- `index.html` — thin landing shell; embeds the threaded game page and links
  the single-thread fallback. Carries the isolation shim registration and a
  visible mode line (`#lk-mode`) that states which mode the page is in.
- `lkcoi-sw.js` + `lkisolate.js` — the in-house cross-origin isolation shim
  (see Serving). `lkisolate.js` registers the worker, reloads the page once,
  and reports the verdict on `window.__lkIsolation` and in `#lk-mode`.
- `lkboot/` — the lkboot host modules (`lkboot.mjs`, `lkgl.mjs`, `lkhost.mjs`,
  `lkpack.mjs`, `lkpage.mjs`, `lkstore.mjs`, `lkthread.mjs`, `touch.js`),
  copied verbatim from the source tree's `wasm/lkboot/`.
- `lkboot/tests/kraft.html` — the threaded game page (engine in a worker,
  WebGL2 through a transferred OffscreenCanvas). Expects `LithoKraft.wasm` and
  `LithoKraft.lkp2` beside it. Its published copy carries the shim
  registration and the mode line.
- `lkboot/tests/kraft_single.html` — the single-thread fallback page
  (`LithoKraft-single.wasm`, unshared memory, no SharedArrayBuffer needed).
  Its published copy carries the shim registration and the mode line too.
- `lkboot/tests/LithoKraft.wasm`, `LithoKraft-single.wasm` — the game modules
  (DWARF/producers sections stripped for the web; code and import surface
  unchanged).
- `lkboot/tests/LithoKraft.lkp2` — the asset pack (LKP2, built by the source
  tree's `wasm/lkpack.py`): engine + game assets, models, scripts. Bit-for-bit
  identical to the 2026-12-15 pack (the cleanup changed code, not assets).

## Serving

The threaded page requires cross-origin isolation (SharedArrayBuffer). The
canonical serving headers are:

```
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

The source tree's `wasm/serve.py` sends them for local testing. GitHub Pages
cannot set them, so this site ships the isolation shim instead:
`lkcoi-sw.js` is a service worker that re-serves every same-origin response
with `Cross-Origin-Opener-Policy: same-origin`,
`Cross-Origin-Embedder-Policy: require-corp`, and
`Cross-Origin-Resource-Policy: same-origin` attached. `require-corp` is the
pairing the engine's own lkboot README prescribes, and this site loads no
cross-origin subresources, so the strict variant costs nothing; the relaxed
`credentialless` variant was deliberately not used. On a first visit the page
reloads once after the worker installs; after that,
`window.crossOriginIsolated` is true and the threaded build unlocks, in
browsers that support service workers and SharedArrayBuffer. Where the shim
cannot run, the pages say so plainly and the single-thread build is the one
that runs. The shim never caches and never rewrites bodies; redirects and
opaque responses pass through untouched.

## Squarespace

Squarespace pages cannot host these files directly; host this repository's
contents on a static host (e.g. GitHub Pages from this repo) and embed the
game page in a Squarespace page with a Code Block:

```html
<iframe src="https://<your-host>/lkboot/tests/kraft_single.html"
        width="960" height="540" style="border:0" title="LithoKraft"></iframe>
```

Use the single-thread page for the embed: a cross-origin iframe cannot be
cross-origin isolated with its embedder on Squarespace, so the threaded
page's SharedArrayBuffer path is unavailable there. Link out to the threaded
page on its own host for the full multithreaded build.

## Provenance

Rebuilt 2026-12-17 from `wetwaferworks/LithoKraft` at
`10b858f0843bac81f4b93b6b25c37fae62436fe0` (the R2 demo landing on main)
with the tree's own `cmake/lk-wasm32-toolchain.cmake` route (stock clang,
LLVM 20.1.8, LithoRoot sysroot; `wasm/publish_pack.py` for the stripped
modules and the LKP2 pack), configured with `-DLITHOKRAFT_DEMO_WORLDS=ON`.
The asset pack is bit-for-bit identical to the previous publish (the demo
change is code-only). Earlier: rebuilt 2026-12-16 from `e8a0274` (the
landed cleanup main); first published 2026-12-15 from `bad3957`. Nothing
was pushed back to the source repo by this publish.
