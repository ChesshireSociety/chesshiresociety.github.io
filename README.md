# Chesshire Society

A browser chess adventure.

## Play

Play at **https://chesshiresociety.github.io/**. No download or account is needed. 

Hold WASD or the arrow keys, or click the floor to walk. 

## Run locally

Serve `dist` with any static HTTP server. With Python installed:

```sh
python -m http.server 4173 --directory dist
```

Then open http://localhost:4173 . Opening index.html directly from disk is unsupported because the game loads modules, workers and WebAssembly.

## Publish

In repository Settings → Pages, select **GitHub Actions** as the source. Pushing to `main` publishes `dist` using the included workflow.

## Credits and permissions

See [THIRD_PARTY.md](THIRD_PARTY.md). No blanket open-source license is assigned to the game or its music and artwork. Existing third-party licenses remain in effect.
