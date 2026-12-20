# Millennium Assembly

The 3D game uses 33 movable parts in the 12 stages shown in the [Ultimagear walkthrough](https://www.youtube.com/watch?v=fEbRiasRbik&t=23s). The piece list at 0:23 supplies the numbers. The game uses descriptive names for the parts. This version replaces the earlier 34-piece estimate.

## Play locally

Run `python3 -m http.server 4173 --bind 127.0.0.1` from this folder and open [the game](http://127.0.0.1:4173/). The page loads Three.js 0.165.0 from jsDelivr and needs internet access. The [earlier 2D prototype](http://127.0.0.1:4173/?flat=1) is separate.

- Start with **31 Hanging loop**. Use **Show hint** to see the current target. Turn with **R** or flip with **F** as needed, then drag the piece to the white dot. When it snaps into place, it locks automatically and the next target appears.
- Press **A** or tap the step icon to place and lock one piece. **Show assembled** joins all 33 pieces. **Scatter pieces** resets the game.
- Drag empty space to orbit. Scroll or pinch to zoom. **Reset view** frames the current layout.

## Assembly order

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

[game3d.html](./game3d.html) generates the geometry directly. Changes to the GLB alone do not change the game. After editing the geometry, use **Show assembled**, wait for 33 joined, and choose **Download GLB** to refresh the assembled file. Exporting during play saves the current layout without the placement guides.

## Reference and limits

The walkthrough and the two loose-part photos (`image0.jpg` and `image2.jpg`) guided the silhouettes, seams, relief and exposed fittings. Hidden dimensions, internal contacts and some assignments of joints to pieces are estimates. The game snaps parts to preset positions. The meshes combine overlapping solids and have no verified mechanical clearances or collision-free insertion paths. They are intended for visual use in the game.

I used the public preview of [YuGiOh millennium puzzle by AT_48](https://sketchfab.com/3d-models/yugioh-millennium-puzzle-0f535a9ed357429d9a3058473553439f) as a reference for the overall shape and loop placement. Sketchfab lists that model under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). All game geometry is generated procedurally in game3d.html. No Sketchfab mesh, texture or preview image is included.
