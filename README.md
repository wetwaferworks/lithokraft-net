# lithokraft-net

The LithoKraft web build as a static website: the LithoLattice engine and the
LithoKraft game compiled to WebAssembly with stock clang against the in-house
LithoRoot sysroot (LithoLibC / LithoThread / LithoAbi). No Emscripten is linked,
loaded, or shipped anywhere in this site; the browser host (`lkboot/`) is
hand-written JavaScript modules, ours.

Build identity carried by the shipped binary:

- Engine rolling counter: **0.0.0.0.0.0.1.22**
- Game: **Alpha 0.0.3.13** (build 3 of the repo's decimal game counter)

## Layout

- `index.html` — thin landing shell; embeds the threaded game page and links
  the single-thread fallback.
- `lkboot/` — the lkboot host modules (`lkboot.mjs`, `lkgl.mjs`, `lkhost.mjs`,
  `lkpack.mjs`, `lkpage.mjs`, `lkstore.mjs`, `lkthread.mjs`, `touch.js`),
  copied verbatim from the source tree's `wasm/lkboot/`.
- `lkboot/tests/kraft.html` — the threaded game page (engine in a worker,
  WebGL2 through a transferred OffscreenCanvas). Expects `LithoKraft.wasm` and
  `LithoKraft.lkp2` beside it.
- `lkboot/tests/kraft_single.html` — the single-thread fallback page
  (`LithoKraft-single.wasm`, unshared memory, no SharedArrayBuffer needed).
- `lkboot/tests/LithoKraft.wasm`, `LithoKraft-single.wasm` — the game modules
  (DWARF/producers sections stripped for the web; code and import surface
  unchanged).
- `lkboot/tests/LithoKraft.lkp2` — the asset pack (LKP2, built by the source
  tree's `wasm/lkpack.py`): engine + game assets, models, scripts.

## Serving

The threaded page requires cross-origin isolation (SharedArrayBuffer):
serve with

```
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

The source tree's `wasm/serve.py` does this for local testing. On GitHub
Pages (which cannot set those headers), the single-thread page is the
working entry point.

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

Built 2026-12-15 from `wetwaferworks/LithoKraft` at
`bad39572ca97a9b7a244e362982066b963f4e04f` with the tree's own
`cmake/lk-wasm32-toolchain.cmake` route (`LK_WEB` CMake build, LLVM 20.1.8).
Source-side changes made for this build live in the build crew's scratch
tree and are staged for review; nothing was pushed back to the source repo.
