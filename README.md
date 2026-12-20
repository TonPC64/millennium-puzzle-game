# Millennium Assembly

[**Play the Sculta puzzle**](https://tonpc64.github.io/millennium-puzzle-game/) · [Original Three.js model](https://tonpc64.github.io/millennium-puzzle-game/?model=original) · [Edit in Sculta](#edit-the-model-in-sculta)

Assemble a gold pendant from 33 pieces across 12 stages. Rotate and flip each piece, then drag it into the outline. A correct drop locks the piece and advances to the next target.

[![The completed gold Millennium Puzzle in the 3D game, with all 33 pieces joined](docs/game.jpg)](https://tonpc64.github.io/millennium-puzzle-game/)

## Play locally

Install [Bun](https://bun.sh/) and run these commands from the repository root.

```sh
bun install --frozen-lockfile
bun start
```

Open [the game](http://127.0.0.1:4173/) to play with the Sculta model. Use [`?model=original`](http://127.0.0.1:4173/?model=original) for the original procedural model. Elysia serves the JSX view and Bun bundles Three.js and Preact locally. Both versions need WebGL 2.

## Controls

- Start with **31 Hanging loop**. Use **Show hint** to see the current target. Turn with **R** or flip with **F** as needed, then drag the piece to the white dot. When it snaps into place, it locks automatically and the next target appears.
- Press **A** or tap the step icon to place and lock one piece. **Show assembled** joins all 33 pieces. **Scatter pieces** resets the game.
- Drag empty space to orbit. Scroll or pinch to zoom. **Reset view** frames the current layout.

![The loose Sculta pieces with the tabs, rails and brackets visible](docs/loose.jpg)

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

## Reuse the parts

Choose **Show assembled**, wait for 33 joined, then choose **Download GLB**. The default game exports `millennium-puzzle-sculta.glb` with the Sculta shells and all the internal fittings. Exporting during play saves the current layout without placement guides. The [original assembled model](./millennium-puzzle-study.glb) is also available directly.

Import either game export into Blender or another glTF viewer and select a part by name. Each piece is an independent mesh with a local pivot at the center of its bounds. The gold finish uses vertex colors.

In Three.js, a loaded mesh carries its number as a string in `mesh.userData.pieceId` and its stage as a number in `mesh.userData.stage`. The GLB stores these fields in each node’s `extras` along with the loose and assembled transforms (`scatter` and `target`). Rotations use radians in YXZ order.

## Edit the model in Sculta

[Editable Sculta source](models/puzzle.sculta) · [Exploded GLB](models/exploded.glb) · [Sculta documentation](https://github.com/wrong-nebula/sculta)

![Exploded view of the Sculta shell model](docs/exploded.png)

Open `models/puzzle.sculta` in a text editor. The part names start with the game number, such as `p31_hanging_loop`. Set `spread = 0` to assemble the shell or increase it to separate the parts. Adjust `loop_radius` and `loop_wire` to change the hanging loop.

Run this command from the repository root to regenerate the model and preview. Use a different output path to keep the supplied files.

```sh
bunx sculta-3d@0.4.7 eval --strict --scene --out models/exploded.glb --render docs/exploded.png --view iso models/puzzle.sculta
```

Restart `bun start` after editing. At startup and during the Pages build, Bun sets `spread` to zero in memory and exports `sculta.glb`. Three.js loads the 33 named shells and adds the tabs, rails, brackets and other fittings in [src/puzzle.jsx](./src/puzzle.jsx). That file also defines the original model's shells and the placement guides for both versions. Check the guides after changing a silhouette.

All 33 Sculta parts pass individual watertightness checks. Use the Sculta source for solid editing. The game exports combine overlapping solids and some decorative surfaces have open edges.

## Test and publish

Run `bun test` to check the routes and browser bundle. Run `bun run build` to generate `dist/` from the Elysia routes. The [Pages workflow](.github/workflows/pages.yml) runs those checks on pushes to `main` and publishes the static files under `/millennium-puzzle-game/`.

## Reference and limits

The walkthrough and the two loose-part photos (`image0.jpg` and `image2.jpg`) guided the silhouettes, seams, relief and exposed fittings. Hidden dimensions, internal contacts and some assignments of joints to pieces are estimates. The game snaps parts to preset positions. The meshes combine overlapping solids and have no verified mechanical clearances or collision-free insertion paths. They are intended for visual use in the game.

I used the public preview of [YuGiOh millennium puzzle by AT_48](https://sketchfab.com/3d-models/yugioh-millennium-puzzle-0f535a9ed357429d9a3058473553439f) as a reference for the overall shape and loop placement. Sketchfab lists that model under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). No Sketchfab mesh, texture or preview image is included.

## License

The original code and project contributions are available under the [MIT License](LICENSE). Third-party [libraries](THIRD-PARTY.txt), reference material, trademarks and underlying franchise designs remain subject to their respective owners’ rights.

[Sculta](https://github.com/wrong-nebula/sculta) is a GPL-3.0-or-later build dependency. The browser receives the generated GLB. The Sculta engine runs in Bun.
