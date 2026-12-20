# Millennium Assembly

- Use Bun with the committed `bun.lock`. Run `bun install --frozen-lockfile`, then `bun start` and open http://127.0.0.1:4173/. Restart after editing the browser modules.
- Define the game view in `src/GameView.jsx`. Keep routes and public files in `src/app.jsx`. Use relative asset URLs so the game works under the GitHub Pages project path.
- Keep reference videos and private photos local. Serve only explicit public assets. Check the staged files and the contents of `dist/` before publishing.
- The homepage loads the 33 shells from `models/puzzle.sculta`. Restart Bun after editing it, run the strict export command in the README, and check all 33 named parts. Keep placement guides aligned with edited profiles.
- `src/puzzle.jsx` builds the shared fittings and the original shells. Check both `/` and `/?model=original` after shared changes. Preserve piece IDs, the 12-stage order, and automatic locking on a valid drop. Refresh `millennium-puzzle-study.glb` from the assembled original game when its geometry changes.
- Run `bun test` and `bun run build` before pushing. For interaction changes, check a rejected drop, a successful drag that advances to the next piece, step, assemble, scatter, and the phone layout.
- A push to `main` deploys the generated `dist/` through GitHub Actions. Keep build output and dependencies out of Git.
