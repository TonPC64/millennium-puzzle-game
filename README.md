# Millennium Assembly

[**Play the 3D puzzle**](https://tonpc64.github.io/millennium-puzzle-game/) · [2D prototype](https://tonpc64.github.io/millennium-puzzle-game/flat.html) · [Editable Sculta model](#edit-the-model-in-sculta)

Assemble a gold pendant from 33 pieces across 12 stages. Rotate and flip each piece, then drag it into the outline. A correct drop locks the piece and advances to the next target.

[![The completed gold Millennium Puzzle in the 3D game, with all 33 pieces joined](docs/game.jpg)](https://tonpc64.github.io/millennium-puzzle-game/)

## Play locally

Install [Bun](https://bun.sh/) and run these commands from the repository root.

```sh
bun install --frozen-lockfile
bun start
```

Open [the 3D game](http://127.0.0.1:4173/) or [the 2D prototype](http://127.0.0.1:4173/?flat=1). Elysia serves the JSX views and Bun bundles Three.js and Preact locally. The 3D game needs WebGL 2.

## Controls

- Start with **31 Hanging loop**. Use **Show hint** to see the current target. Turn with **R** or flip with **F** as needed, then drag the piece to the white dot. When it snaps into place, it locks automatically and the next target appears.
- Press **A** or tap the step icon to place and lock one piece. **Show assembled** joins all 33 pieces. **Scatter pieces** resets the game.
- Drag empty space to orbit. Scroll or pinch to zoom. **Reset view** frames the current layout.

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

[The assembled GLB](./millennium-puzzle-study.glb) contains one independently movable mesh per piece. Import it into Blender or another glTF viewer and select a part by name. Each mesh has a local pivot at the center of its bounds. The gold finish uses vertex colors.

In Three.js, a loaded mesh carries its number as a string in `mesh.userData.pieceId` and its stage as a number in `mesh.userData.stage`. The GLB stores these fields in each node’s `extras` along with the loose and assembled transforms (`scatter` and `target`). Rotations use radians in YXZ order.

[src/puzzle.jsx](./src/puzzle.jsx) generates the geometry directly. Changes to the GLB alone do not change the game. After editing the geometry, use **Show assembled**, wait for 33 joined, and choose **Download GLB** to refresh the assembled file. Exporting during play saves the current layout without the placement guides.

## Edit the model in Sculta

[Editable Sculta source](models/puzzle.sculta) · [Exploded GLB](models/exploded.glb) · [Sculta documentation](https://github.com/wrong-nebula/sculta)

![Exploded view of the Sculta shell model](docs/exploded.png)

Open `models/puzzle.sculta` in a text editor. The part names start with the game number, such as `p31_hanging_loop`. Set `spread = 0` to assemble the shell or increase it to separate the parts. Adjust `loop_radius` and `loop_wire` to change the hanging loop.

Run this command from the repository root to regenerate the model and preview. Use a different output path to keep the supplied files.

```sh
bunx sculta-3d@0.4.7 eval --strict --scene --out models/exploded.glb --render docs/exploded.png --view iso models/puzzle.sculta
```

The Sculta model follows the game's outer profiles and simplifies the internal fittings, bevels and relief. All 33 parts pass Sculta's individual watertightness checks. The game GLB has open edges on some decorative surfaces, so use the Sculta source for solid editing. Changes to this alternate model stay separate from the game.

## Test and publish

Run `bun test` to check the routes and browser bundles. Run `bun run build` to generate `dist/` from the Elysia routes. The [Pages workflow](.github/workflows/pages.yml) runs those checks on pushes to `main` and publishes the static files under `/millennium-puzzle-game/`.

## Reference and limits

The walkthrough and the two loose-part photos (`image0.jpg` and `image2.jpg`) guided the silhouettes, seams, relief and exposed fittings. Hidden dimensions, internal contacts and some assignments of joints to pieces are estimates. The game snaps parts to preset positions. The meshes combine overlapping solids and have no verified mechanical clearances or collision-free insertion paths. They are intended for visual use in the game.

I used the public preview of [YuGiOh millennium puzzle by AT_48](https://sketchfab.com/3d-models/yugioh-millennium-puzzle-0f535a9ed357429d9a3058473553439f) as a reference for the overall shape and loop placement. Sketchfab lists that model under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). All game geometry is generated procedurally in `src/puzzle.jsx`. No Sketchfab mesh, texture or preview image is included.

## License

The original code and project contributions are available under the [MIT License](LICENSE). Third-party [libraries](THIRD-PARTY.txt), reference material, trademarks and underlying franchise designs remain subject to their respective owners’ rights.
