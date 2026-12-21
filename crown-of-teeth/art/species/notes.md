# Mainland vertebrate study

The runtime loads 29 revised mainland species from animals/coast.bin. The existing Basalt model stays separate. Each candidate starts with the game's own skull, mandible and body. resculpt.py imports them into Blender, applies family and species morphs, paints the surfaces and writes the packed geometry back to the original runtime format. This preserves bind positions and gait weights without installing third-party plug-ins. The Blender file is an editable local grid of the bodies and enlarged skull studies. Eye geometry, limbs, horns and plates are built at runtime. It is not a rigged Blender archive of every animal.

## Reference decisions

* [Parasaurolophus holotype skulls](https://commons.wikimedia.org/wiki/File:Parasaurolophus_holotype_skulls.png) and [Farke et al.](https://doi.org/10.7717/peerj.182) show variation between individuals, ages and species. The study aims at a longer, straighter adult tube. The colors and display patterns are hypothetical.
* [Brachiosaurus side study](https://commons.wikimedia.org/wiki/File:Brachiosaurus_altithorax_side_profile.png) informed shoulder and chest fullness. The mountable long-neck roster includes Brachiosaurus, Apatosaurus, Diplodocus and Amargasaurus.
* [Deinonychus restoration](https://commons.wikimedia.org/wiki/File:Deinonychus_Restoration.png) inspired tail vanes and barred contour plumage. Extent of feather cover is an artistic reconstruction. [Fowler et al.](https://doi.org/10.1371/journal.pone.0028964) discuss the function of the inner toe. The game retains its raised claw.
* [Ceratopsian skin](https://commons.wikimedia.org/wiki/File:Ceratopsia_skin_integument.png) and [Triceratops](https://commons.wikimedia.org/wiki/File:Triceratops_horridus.png) informed relief variation and the revised horn arc. [Ankylosaurus](https://commons.wikimedia.org/wiki/File:Ankylosaurus_magniventris_reconstruction.png) guided the contrasting pale osteoderm edges and darker recesses.
* Further sources for each species are in the original palaeontology.md. No source artwork is redistributed or directly textured onto the models.

## Verification

Run the supplied project creatures.mjs harness against the candidate dist folder. It exercises 480 movement frames per land profile and slope sprint cases at 30, 60 and 120 Hz. All planted drift values were zero in the first test. Chrome with software WebGL compiled all five skin material variants. CPU inspection renders of the runtime models inform silhouette and seam checks. The simulated coat normal effects require WebGL and a physical GPU performance benchmark is still outstanding.

## Limits

The roster is based on the existing meshes. Thin tail feathers and the head to neck junction on the small theropods remain visible, especially against a plain backdrop. Some species still share the same underlying head topology. The morphs and reconstructed colors do not amount to a separate fossil scan or unique skeleton for each animal.
