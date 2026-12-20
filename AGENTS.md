# Millennium Assembly

- Use Bun with the committed `bun.lock`. Run `bun install --frozen-lockfile`, then `bun start` and open http://127.0.0.1:4173/. Restart after editing the browser modules.
- Define the pages in `src/GameView.jsx` and `src/FlatView.jsx`. Keep routes and public files in `src/app.jsx`. Use relative asset URLs so the game works under the GitHub Pages project path.
- Keep reference videos and private photos local. Serve only explicit public assets. Check the staged files and the contents of `dist/` before publishing.
- The 3D game builds its 33 parts in `src/puzzle.jsx`. Preserve piece IDs, the 12-stage order, and automatic locking on a valid drop. For geometry changes, refresh the assembled GLB using the README instructions.
- `models/puzzle.sculta` is a separate editable shell study. After editing it, run the strict export command in the README and check that all 33 named parts remain.
- Run `bun test` and `bun run build` before pushing. For interaction changes, check a rejected drop, a successful drag that advances to the next piece, step, assemble, scatter, and the phone layout. Check the 2D tray and reference toggle at `/?flat=1`.
- A push to `main` deploys the generated `dist/` through GitHub Actions. Keep build output and dependencies out of Git.
