# Chesshire Society

A browser chess adventure through the secret lodge of the Chesshire Society. Explore chambers, solve puzzles, earn pieces, and face Meridian Morrow and the Hatter.

## Play

Play at **https://chesshiresociety.github.io/**. No download or account is needed. Turn on the computer on the title screen and enter **mate** to begin.

Hold WASD or the arrow keys, or click the floor to walk. Approach people, doors, and tables to interact. Your saves and settings stay in the browser you play in; they do not transfer between browsers, devices, or website addresses.

Campaign challenges include Alice, Fog of War, Atomic and three-dice chess. Completing the lodge unlocks custom games with local players or AI, two to four armies, custom piece fusions, board and piece colors, King of the Hill, and game reviews. Defeating Schrödinger unlocks The Void for that playthrough.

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
