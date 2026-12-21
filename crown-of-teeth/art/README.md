# Crown of Teeth, field studies

The site serves only dist. These are Blender 4.3 working files, source notes and individual bake scripts. The browser uses the packed versions in dist/play. Keep the originals in dist/play/live intact when baking.

* Open species/herd.blend to inspect the 87 edited land meshes. These are body, skull and mandible studies, with some heads enlarged for inspection. The game places the eyes, feet, horns and plates and drives the poses. Run species/resculpt.py from dist/play to bake a new coast.bin.
* The source for the player shape and ambient visibility is survivor/Survivor.blend. Run survivor/sculpt.py from dist/play to regenerate the vertex data. The game assembles the rest from the existing skinned player and runtime clothing.
* Flight includes the longiceps Blender scene with poses and shape keys. The game's movement controller supplies flight and foot placement.
* implements/toolsmith.blend has the weapon and tool sets. The camp kit is in settlement/camp.blend and the two rock resolutions are in isle/coastline.blend.
* For the Rex, import dist/play/animals/Basalt.glb for the repaired version or dist/play/live/animals/Basalt.glb for V30. The construction scripts in basalt document the voxel union and weight transfer from the original authoring scene. They require the original body arrays and authoring scene. The game project contains tests/hip.mjs and tests/intersections.py for sampling live poses and checking with Blender's BVH.

Reference and production notes in each directory refer to the original working folders. They include tests and utilities used during development that are outside the web distribution. Appearance, reconstruction and animation remain subject to review.
