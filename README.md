# Millennium Assembly

[**Play the Three.js puzzle**](https://tonpc64.github.io/millennium-puzzle-game/) · [Sculta version](https://tonpc64.github.io/millennium-puzzle-game/?model=sculta) · [Download STL kit](https://tonpc64.github.io/millennium-puzzle-game/millennium-print.zip) · [Edit in Sculta](#edit-the-model-in-sculta)

Assemble a gold pendant from 33 pieces across 12 stages. Rotate and flip each piece, then drag it into the outline. A correct drop locks the piece and advances to the next target.

[![The completed gold Millennium Puzzle in the 3D game, with all 33 pieces joined](docs/game.jpg)](https://tonpc64.github.io/millennium-puzzle-game/)

## Play locally

Install [Bun](https://bun.sh/) and run these commands from the repository root.

```sh
bun install --frozen-lockfile
bun start
```

Open [the game](http://127.0.0.1:4173/) for the smoother Three.js model. Open [the Sculta version](http://127.0.0.1:4173/?model=sculta) to preview edits to the Sculta shells. Elysia serves the JSX view and Bun bundles Three.js and Preact locally. Both versions need WebGL 2.

## Controls

- Start with **31 Hanging loop**. Use **Show hint** to see the current target. Turn with **R** or flip with **F** as needed, then drag the piece to the white dot. When it snaps into place, it locks automatically and the next target appears.
- Press **A** or tap the step icon to place and lock one piece. **Show assembled** joins all 33 pieces. **Scatter pieces** resets the game.
- Drag empty space to orbit. Scroll or pinch to zoom. **Reset view** frames the current layout.

![The loose pieces with the tabs, rails and brackets visible](docs/loose.jpg)

## Assembly order

The numbers follow the [piece list at 0:23 in the Ultimagear walkthrough](https://www.youtube.com/watch?v=fEbRiasRbik&t=23s). The names describe the parts as they appear in the game.

| Stage | Parts in order |
| --- | --- |
| 1 | 31 Hanging loop → 15 Loop saddle → 21 Front elbow |
| 2 | 10 Right wing → 22 Right corner |
| 3 | 23 Top key → 1 Front latch |
| 4 | 28 Window bracket → 13 Window key → 30 Left wing |
| 5 | 19 Left rail → 3 Rear angle → 32 Long elbow → 12 Rear shoulder → 25 Rear elbow |
| 6 | 20 Rear rail → 2 Sliding rail → 17 Slide stop |
| 7 | 4 Left triangle → 27 Triangle key → 18 Quarter-turn pin |
| 8 | 5 Left wedge |
| 9 | 24 Center bolt → 9 Rear triangle → 6 Rear tongue → 8 Rear hook rail |
| 10 | 26 Right tongue → 16 Right bevel → 7 Right triangle |
| 11 | 14 Pyramid tip → 29 Spiral plate → 11 Hook plate |
| 12 | 33 Eye plate |

Some groups come together before they slide into the body. Watch the quarter turn of #18, the half turn of #24, the sliding rail #2 and the latch formed by #1 and #23. These animations illustrate the assembly sequence.

### Eye detail

The two raised lines on #33 continue onto the hook (#11, left) and spiral (#29, right). Each line follows one curve split at the diagonal joint, so the plates can separate.

![Front view of the raised eye lines crossing both diagonal seams](docs/eye.jpg)

## 3D printing

[Download the STL kit](https://tonpc64.github.io/millennium-puzzle-game/millennium-print.zip) · [Printing guide](PRINTING.md)

The ZIP includes a single display model and 33 experimental parts in millimeters. Run `bun run print` to rebuild it from the Three.js model. The generator cuts sockets and checks the gaps between seated parts. The smallest measured gap is 0.259 mm. The parts have yet to be physically tested for insertion, movement or locking. Use the loop for display only.

## Reuse the parts

Choose **Show assembled**, wait for 33 joined, then choose **Download GLB**. The default game exports [millennium-puzzle-study.glb](./millennium-puzzle-study.glb). The Sculta version exports `millennium-puzzle-sculta.glb`. Both include the fittings. Exporting during play saves the current layout without placement guides.

Import either game export into Blender or another glTF viewer and select a part by name. Each piece is an independent mesh with a local pivot at the center of its bounds. The gold finish uses vertex colors.

In Three.js, a loaded mesh carries its number as a string in `mesh.userData.pieceId` and its stage as a number in `mesh.userData.stage`. The GLB stores these fields in each node’s `extras` along with the loose and assembled transforms (`scatter` and `target`). The root scales model units to meters. Local positions and metadata use model units (7.7 units per 100 mm). Rotations use radians in YXZ order.

## Edit the model in Sculta

[Editable Sculta source](models/puzzle.sculta) · [Exploded GLB](models/exploded.glb) · [Sculta documentation](https://github.com/wrong-nebula/sculta)

![Exploded view of the Sculta shell model](docs/exploded.png)

Open `models/puzzle.sculta` in a text editor. The part names start with the game number, such as `p31_hanging_loop`. Set `spread = 0` to assemble the shell or increase it to separate the parts. Adjust `loop_radius` and `loop_wire` to change the hanging loop.

Run this command from the repository root to regenerate the model and preview. Use a different output path to keep the supplied files.

```sh
bunx sculta-3d@0.4.7 eval --strict --scene --out models/exploded.glb --render docs/exploded.png --view iso models/puzzle.sculta
```

Restart `bun start` after editing. At startup and during the Pages build, Bun sets `spread` to zero in memory and exports `sculta.glb`. This shell file uses model units. In Sculta mode, Three.js loads the 33 named shells and adds the shared fittings. [src/model.js](src/model.js) defines the default shells, fittings and placement guides. Check the guides after changing a silhouette. [src/motion.js](src/motion.js) defines assembly movements and [src/puzzle.jsx](src/puzzle.jsx) handles gameplay.

All 33 Sculta parts pass individual watertightness checks. Use the Sculta source for solid editing. The game GLBs combine overlapping solids. Use the STL kit for printing.

## Test and publish

Run `bun test` to check the routes, browser bundle, stage movements, model dimensions and eye seams on the GLB and STL parts. Run `bun run build` to generate `dist/` from the Elysia routes. The [Pages workflow](.github/workflows/pages.yml) runs those checks on pushes to `main` and publishes the static files under `/millennium-puzzle-game/`.

## Reference and limits

[Bandai’s product page](https://bandai-hobby.net/site/ultimagear/millenniumpuzzle/) describes a roughly 10 cm puzzle. The model assumes a 100 mm square rim and a 71.3 mm height from tip to rim. With bevels and the loop the display model measures about 99.64 × 99.64 × 90.31 mm.

The [piece sheet](https://bandai-hobby.net/site/ultimagear/millenniumpuzzle/pdf/piece.pdf), [assembly guide](https://bandai-hobby.net/site/ultimagear/millenniumpuzzle/pdf/answer.pdf), walkthrough and reference photos guided the silhouettes, seams, relief and exposed fittings. Hidden dimensions and internal contacts are estimates. The game snaps parts to preset positions and does not simulate collisions during insertion.

I used the public preview of [YuGiOh millennium puzzle by AT_48](https://sketchfab.com/3d-models/yugioh-millennium-puzzle-0f535a9ed357429d9a3058473553439f) as a reference for the overall shape and loop placement. Sketchfab lists that model under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). No Sketchfab mesh, texture or preview image is included.

## License

The original code and project contributions are available under the [MIT License](LICENSE). Third-party [libraries](THIRD-PARTY.txt), reference material, trademarks and underlying franchise designs remain subject to their respective owners’ rights.

[Sculta](https://github.com/wrong-nebula/sculta) is a GPL-3.0-or-later build dependency. The browser receives the generated GLB. The Sculta engine runs in Bun.
