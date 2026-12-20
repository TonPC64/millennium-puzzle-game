# Millennium Assembly

- Use Bun with the committed `bun.lock`. Run `bun install --frozen-lockfile`, then `bun start` and open http://127.0.0.1:4173/. Restart after editing the browser modules.
- Define the game view in `src/GameView.jsx`. Keep routes and public files in `src/app.jsx`. Use relative asset URLs so the game works under the GitHub Pages project path.
- Keep reference videos and private photos local. Serve only explicit public assets. Check the staged files and the contents of `dist/` before publishing.
- The default Three.js geometry, shared fittings and guides live in `src/model.js`. Keep the two raised lines continuous across #33 and #11/#29. Refresh `millennium-puzzle-study.glb` from the assembled default game and run `bun run print` to rebuild the STL kit after geometry changes. Keep `PRINTING.md` in sync with the copy in the ZIP.
- Check both `/` and `/?model=sculta`. After editing `models/puzzle.sculta`, restart Bun, run the strict export command in the README and check all 33 named parts and their guides.
- Keep staged movements in `src/motion.js` and gameplay in `src/puzzle.jsx`. Preserve piece IDs, the 12-stage order and automatic locking on a valid drop.
- Run `bun test` and `bun run build` before pushing. For interaction changes, check a rejected drop, a successful drag that advances to the next piece, step, assemble, scatter, and the phone layout.
- A push to `main` deploys the generated `dist/` through GitHub Actions. Keep build output and dependencies out of Git.
