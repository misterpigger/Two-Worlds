# Settlement study
The design follows the sources collected in the project's FIELDWORK.md. English Heritage's Stonehenge Neolithic Houses informed the woven hurdles. Nipa thatch in Bahay Kubo construction suggested split leaf bundles with hanging tips. The stacked fuel and air gaps follow NPS campfire guidance. These are construction cues for a fictional settlement. Material comes from the game's existing CC0 Poly Haven timber and thatch maps identified in CREDITS.md.

To repeat the Blender bake from work/foundry run `blender -t 2 -b --factory-startup --python-exit-code 1 --python settlement/camp.py`. This exports settlement/camp.blend and dist/camp-forms.bin. The generated kit is 1,140,289 bytes. Close view of a six-piece bay totals 65,518 triangles plus the hinged leaf. Beyond 18 metres the load remains 3,692 triangles plus the leaf. The larger near-field mesh needs hardware testing in dense settlements.
 
Test geometry, snapping, occupancy, collision, hinged door and lid, save/load, collapse and all four shelter, fire and fence variants with `node --experimental-loader ./settlement/three.mjs ./settlement/camp.mjs`.
