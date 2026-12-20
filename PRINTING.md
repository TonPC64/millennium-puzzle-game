# Printing Millennium Assembly

Import the binary STL files in millimeters at 100% scale. The nominal rim is 100 mm square. With beveled edges the overall size is about 99.64 × 99.64 × 90.31 mm including the loop.

- **display.stl** is a single solid for display. Try placing a plain triangular face on the bed. Preview the supports under the loop and overhangs in your slicer.
- **parts/** contains 33 experimental pieces in their assembled coordinates. Load them together to inspect the joints. For printing, split them into separate objects, arrange them on the bed, and orient each to protect the tabs and raised details. Avoid trapping supports inside the slots.
- Try the hanging loop (#31), saddle (#15) and elbow (#21) first. For the eye detail, test #33 with the hook (#11) and spiral (#29). Check your printer's dimensional accuracy before printing the entire set.

The generator cuts sockets with a nominal 0.28 mm allowance per axis and checks for at least 0.20 mm between seated pieces. It removes loose remnants of trimmed fittings. These checks apply only in the final position. The dimensions are estimates and the parts have not been physically printed or tested. Insertion, locking and movement may need further CAD work. Keep the loop for display only.

Run `bun run print` in the [project](https://github.com/TonPC64/millennium-puzzle-game) to rebuild the ZIP from the Three.js geometry.
